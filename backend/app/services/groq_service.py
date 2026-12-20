import json
import logging
from typing import Any, Dict, List

from groq import (
    APIConnectionError,
    APIError,
    APITimeoutError,
    AuthenticationError,
    Groq,
    RateLimitError,
)
from pydantic import ValidationError

from app.core.config import get_settings
from app.core.exceptions import AIConfigurationError, AIRateLimitError, AIServiceError
from app.schemas.quiz import AIQuestionSchema
from app.utils.json_utils import extract_json_payload

logger = logging.getLogger(__name__)


class GroqService:
    def _get_client(self) -> Groq:
        settings = get_settings()
        if not settings.is_groq_configured:
            raise AIConfigurationError(
                "Groq API key is missing or not configured. Add GROQ_API_KEY in backend/.env to enable AI quiz generation."
            )
        return Groq(
            api_key=settings.GROQ_API_KEY.strip(),
            timeout=float(settings.GROQ_TIMEOUT_SECONDS),
        )

    def _call_chat_json(self, system_prompt: str, user_prompt: str, temperature: float = 0.4) -> Dict[str, Any]:
        settings = get_settings()
        client = self._get_client()

        try:
            completion = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=temperature,
                response_format={"type": "json_object"},
            )
        except RateLimitError as exc:
            logger.warning("Groq rate limit encountered.")
            raise AIRateLimitError(
                "Groq API rate limit reached. Please wait a moment and try again."
            ) from exc
        except APITimeoutError as exc:
            logger.warning("Groq API request timed out.")
            raise AIServiceError(
                "Groq AI timed out while generating content. Please try again or reduce the question count.",
                status_code=504,
            ) from exc
        except AuthenticationError as exc:
            logger.error("Groq API authentication failed.")
            raise AIServiceError(
                "Groq API authentication failed. Please verify GROQ_API_KEY in backend/.env.",
                status_code=502,
            ) from exc
        except APIConnectionError as exc:
            logger.warning("Groq API connection error.")
            raise AIServiceError(
                "Unable to reach Groq AI servers. Check your internet connection and try again.",
                status_code=503,
            ) from exc
        except APIError as exc:
            logger.error("Groq API returned an error: %s", exc.__class__.__name__)
            raise AIServiceError(
                f"Groq AI service returned an error: {getattr(exc, 'message', 'Unknown API error')}",
                status_code=502,
            ) from exc

        content = completion.choices[0].message.content if completion.choices else ""
        parsed = extract_json_payload(content)
        if not isinstance(parsed, dict):
            raise ValueError("AI response root JSON must be an object.")
        return parsed

    def generate_quiz_questions(self, subject: str, num_questions: int, difficulty: str) -> List[dict]:
        settings = get_settings()
        max_attempts = max(1, settings.GROQ_MAX_RETRIES + 1)

        system_prompt = (
            "You are an expert academic assessment architect and subject-matter professor. "
            "Generate accurate, unambiguous, high-quality multiple-choice questions strictly in valid JSON."
        )

        collected: List[dict] = []
        seen_questions: set[str] = set()
        last_error: str = "Invalid response structure from AI."

        for attempt in range(max_attempts):
            remaining = num_questions - len(collected)
            avoid_clause = ""
            if collected:
                existing_titles = "; ".join(q["question_text"][:80] for q in collected[:10])
                avoid_clause = f" Do NOT repeat or paraphrase any of these already-generated questions: [{existing_titles}]."

            user_prompt = (
                f"Generate exactly {remaining} unique multiple-choice questions on the subject '{subject}' "
                f"at '{difficulty}' difficulty level.{avoid_clause}\n\n"
                "Cover diverse subtopics/concepts within the subject so weak areas can be accurately diagnosed.\n"
                "Return ONLY a JSON object with this exact schema:\n"
                "{\n"
                '  "questions": [\n'
                "    {\n"
                '      "question_text": "Clear, grammatically correct question text?",\n'
                '      "options": ["Option A", "Option B", "Option C", "Option D"],\n'
                '      "correct_answer": "Exact text matching one of the 4 options",\n'
                '      "topic": "Concise concept/subtopic tag (e.g. Loops, Normalization, Polymorphism)",\n'
                '      "explanation": "Clear 1-3 sentence explanation of why the correct answer is right."\n'
                "    }\n"
                "  ]\n"
                "}\n\n"
                "Strict rules:\n"
                f"1. Provide exactly {remaining} questions in the 'questions' array.\n"
                "2. Every question MUST have exactly 4 distinct options.\n"
                "3. 'correct_answer' MUST match one of the 4 strings in 'options' character-for-character.\n"
                "4. No duplicate questions, no 'All of the above' / 'None of the above' unless mathematically necessary, and no option labels like 'A) ' prefixed unless part of the text.\n"
                "5. All facts, code snippets, and explanations must be technically accurate."
            )

            try:
                payload = self._call_chat_json(system_prompt, user_prompt, temperature=0.45)
                raw_questions = payload.get("questions")
                if not isinstance(raw_questions, list):
                    raise ValueError("'questions' must be a JSON array.")

                for raw_q in raw_questions:
                    try:
                        validated = AIQuestionSchema.model_validate(raw_q)
                    except ValidationError:
                        continue
                    norm_text = " ".join(validated.question_text.lower().split())
                    if norm_text in seen_questions:
                        continue
                    seen_questions.add(norm_text)
                    collected.append(validated.model_dump())
                    if len(collected) >= num_questions:
                        return collected[:num_questions]

                last_error = f"AI returned {len(collected)}/{num_questions} valid unique questions."
            except (AIConfigurationError, AIRateLimitError):
                raise
            except AIServiceError as exc:
                if exc.status_code in (502, 503, 504) and attempt == max_attempts - 1:
                    raise
                last_error = exc.message
            except (ValueError, json.JSONDecodeError) as exc:
                last_error = f"Malformed AI JSON output: {exc}"

            logger.info("Retrying quiz generation (attempt %s/%s): %s", attempt + 1, max_attempts, last_error)

        raise AIServiceError(
            f"Could not generate {num_questions} valid questions after {max_attempts} attempts. {last_error}",
            status_code=502,
        )

    def generate_recommendations(
        self,
        subject: str,
        difficulty: str,
        percentage: float,
        topic_performance: List[dict],
        weak_topics: List[dict],
        incorrect_items: List[dict],
    ) -> Dict[str, Any]:
        system_prompt = (
            "You are a personalized AI learning coach and curriculum specialist. "
            "Analyze actual quiz performance data and mistakes to produce practical, specific study recommendations in JSON."
        )

        prompt_context = {
            "subject": subject,
            "difficulty": difficulty,
            "overall_percentage": percentage,
            "topic_performance": topic_performance,
            "weak_topics": weak_topics,
            "mistakes": incorrect_items[:12],
        }

        user_prompt = (
            "Based on the student's actual quiz performance below, create personalized improvement recommendations.\n\n"
            f"Performance Data:\n{json.dumps(prompt_context, indent=2)}\n\n"
            "Return ONLY a JSON object with this exact structure:\n"
            "{\n"
            '  "summary": "Concise 2-3 sentence diagnostic overview referencing their actual score and weak/strong areas.",\n'
            '  "action_items": [\n'
            "    {\n"
            '      "weak_area": "Topic name",\n'
            '      "current_accuracy": 40.0,\n'
            '      "recommendations": [\n'
            '        "Specific, actionable study step 1",\n'
            '        "Specific practice exercise or concept review 2",\n'
            '        "Targeted next quiz suggestion 3"\n'
            "      ],\n"
            '      "practice_tip": "One concrete tip directly addressing the concepts missed in this topic."\n'
            "    }\n"
            "  ]\n"
            "}\n\n"
            "Rules:\n"
            "1. Focus 'action_items' on the identified weak_topics (or if the student scored 100% with no weak topics, provide 1-2 advanced mastery next steps for the subject).\n"
            "2. Keep recommendations practical, specific to the actual mistakes, and free of generic filler.\n"
            "3. Ensure 'current_accuracy' is a number matching the topic's percentage."
        )

        payload = self._call_chat_json(system_prompt, user_prompt, temperature=0.35)
        summary = str(payload.get("summary") or "").strip()
        raw_items = payload.get("action_items")
        if not summary or not isinstance(raw_items, list):
            raise AIServiceError("AI returned an incomplete recommendation structure.", status_code=502)

        cleaned_items: List[dict] = []
        for item in raw_items:
            if not isinstance(item, dict):
                continue
            weak_area = str(item.get("weak_area") or "").strip()
            recs = [str(r).strip() for r in (item.get("recommendations") or []) if str(r).strip()]
            if not weak_area or not recs:
                continue
            try:
                acc = float(item.get("current_accuracy", 0.0))
            except (TypeError, ValueError):
                acc = 0.0
            cleaned_items.append(
                {
                    "weak_area": weak_area,
                    "current_accuracy": round(acc, 1),
                    "recommendations": recs[:5],
                    "practice_tip": str(item.get("practice_tip") or "").strip(),
                }
            )

        if not cleaned_items:
            raise AIServiceError("AI returned empty recommendation action items.", status_code=502)

        return {
            "summary": summary,
            "action_items": cleaned_items,
            "ai_generated": True,
            "error_message": None,
        }
