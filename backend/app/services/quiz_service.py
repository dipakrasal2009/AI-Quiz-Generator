import json
from typing import Dict, List
from sqlalchemy.orm import Session

from app.core.exceptions import AIConfigurationError, AIRateLimitError, AIServiceError, AppException
from app.models.quiz import Quiz
from app.models.user import User
from app.repositories.quiz_repo import QuizRepository
from app.repositories.recommendation_repo import RecommendationRepository
from app.repositories.result_repo import ResultRepository
from app.schemas.quiz import (
    AnswerReviewItem,
    CheckAnswerRequest,
    CheckAnswerResponse,
    QuestionPublicResponse,
    QuizDetailResponse,
    QuizGenerateRequest,
    QuizResultResponse,
    QuizSubmitRequest,
    QuizSummaryResponse,
    RecommendationSummary,
    TopicPerformanceItem,
)
from app.services.groq_service import GroqService

WEAK_TOPIC_THRESHOLD = 70.0


class QuizService:
    def __init__(self) -> None:
        self.quiz_repo = QuizRepository()
        self.result_repo = ResultRepository()
        self.rec_repo = RecommendationRepository()
        self.groq_service = GroqService()

    def generate_quiz(self, db: Session, user: User, payload: QuizGenerateRequest) -> QuizDetailResponse:
        generated_questions = self.groq_service.generate_quiz_questions(
            subject=payload.subject,
            num_questions=payload.num_questions,
            difficulty=payload.difficulty,
        )
        quiz = self.quiz_repo.create_quiz_with_questions(
            db=db,
            user_id=user.id,
            subject=payload.subject,
            difficulty=payload.difficulty,
            questions_data=generated_questions,
        )
        return self._build_quiz_detail(db, quiz, user.id)

    def list_quizzes(self, db: Session, user: User) -> List[QuizSummaryResponse]:
        quizzes = self.quiz_repo.list_by_user(db, user.id)
        summaries: List[QuizSummaryResponse] = []
        for q in quizzes:
            summaries.append(
                QuizSummaryResponse(
                    id=q.id,
                    subject=q.subject,
                    difficulty=q.difficulty,
                    total_questions=q.total_questions,
                    status=q.status,
                    created_at=q.created_at,
                    score=q.result.score if q.result else None,
                    percentage=q.result.percentage if q.result else None,
                    correct_answers=q.result.correct_answers if q.result else None,
                )
            )
        return summaries

    def get_quiz(self, db: Session, user: User, quiz_id: int) -> QuizDetailResponse:
        quiz = self.quiz_repo.get_by_id_for_user(db, quiz_id, user.id)
        if not quiz:
            raise AppException("Quiz not found.", status_code=404, code="QUIZ_NOT_FOUND")
        return self._build_quiz_detail(db, quiz, user.id)

    def check_answer(
        self,
        db: Session,
        user: User,
        quiz_id: int,
        payload: CheckAnswerRequest,
    ) -> CheckAnswerResponse:
        quiz = self.quiz_repo.get_by_id_for_user(db, quiz_id, user.id)
        if not quiz:
            raise AppException("Quiz not found.", status_code=404, code="QUIZ_NOT_FOUND")
        if quiz.status == "completed":
            raise AppException("This quiz has already been submitted.", status_code=400, code="QUIZ_ALREADY_SUBMITTED")

        question = self.quiz_repo.get_question_for_quiz(db, quiz.id, payload.question_id)
        if not question:
            raise AppException("Question not found in this quiz.", status_code=404, code="QUESTION_NOT_FOUND")

        options = json.loads(question.options_json)
        if payload.selected_answer not in options:
            raise AppException("Selected answer is not a valid option for this question.", status_code=422, code="INVALID_OPTION")

        answers_map = self.quiz_repo.get_user_answers_map(db, quiz.id, user.id)
        existing = answers_map.get(question.id)
        if existing and existing.is_checked:
            return CheckAnswerResponse(
                question_id=question.id,
                selected_answer=existing.selected_answer,
                is_correct=existing.is_correct,
                correct_answer=question.correct_answer,
                explanation=question.explanation,
                locked=True,
            )

        is_correct = payload.selected_answer == question.correct_answer
        self.quiz_repo.upsert_user_answer(
            db=db,
            user_id=user.id,
            quiz_id=quiz.id,
            question_id=question.id,
            selected_answer=payload.selected_answer,
            is_correct=is_correct,
            is_checked=True,
        )
        db.commit()

        return CheckAnswerResponse(
            question_id=question.id,
            selected_answer=payload.selected_answer,
            is_correct=is_correct,
            correct_answer=question.correct_answer,
            explanation=question.explanation,
            locked=True,
        )

    def submit_quiz(
        self,
        db: Session,
        user: User,
        quiz_id: int,
        payload: QuizSubmitRequest,
    ) -> QuizResultResponse:
        quiz = self.quiz_repo.get_by_id_for_user(db, quiz_id, user.id)
        if not quiz:
            raise AppException("Quiz not found.", status_code=404, code="QUIZ_NOT_FOUND")

        if quiz.status == "completed" and quiz.result:
            return self.get_quiz_results(db, user, quiz_id)

        existing_answers = self.quiz_repo.get_user_answers_map(db, quiz.id, user.id)

        for question in quiz.questions:
            existing = existing_answers.get(question.id)
            if existing and existing.is_checked:
                # Authoritatively preserve locked checked answers
                continue

            submitted_opt = payload.answers.get(question.id)
            if submitted_opt is not None:
                submitted_opt = submitted_opt.strip()
                options = json.loads(question.options_json)
                if submitted_opt and submitted_opt not in options:
                    raise AppException(
                        f"Invalid option submitted for question {question.question_order}.",
                        status_code=422,
                        code="INVALID_OPTION",
                    )
                if submitted_opt:
                    is_correct = submitted_opt == question.correct_answer
                    self.quiz_repo.upsert_user_answer(
                        db=db,
                        user_id=user.id,
                        quiz_id=quiz.id,
                        question_id=question.id,
                        selected_answer=submitted_opt,
                        is_correct=is_correct,
                        is_checked=True,
                    )

        db.flush()
        final_answers = self.quiz_repo.get_user_answers_map(db, quiz.id, user.id)

        total_questions = len(quiz.questions)
        correct_count = 0
        incorrect_count = 0
        unanswered_count = 0

        topic_stats: Dict[str, dict] = {}
        incorrect_items_for_ai: List[dict] = []

        for question in quiz.questions:
            ans = final_answers.get(question.id)
            topic = question.topic or "General"
            if topic not in topic_stats:
                topic_stats[topic] = {
                    "topic": topic,
                    "total": 0,
                    "correct": 0,
                    "incorrect": 0,
                    "unanswered": 0,
                }
            topic_stats[topic]["total"] += 1

            if ans is None:
                unanswered_count += 1
                topic_stats[topic]["unanswered"] += 1
                incorrect_items_for_ai.append(
                    {
                        "topic": topic,
                        "question": question.question_text,
                        "selected_answer": "Unanswered",
                        "correct_answer": question.correct_answer,
                    }
                )
            elif ans.is_correct:
                correct_count += 1
                topic_stats[topic]["correct"] += 1
            else:
                incorrect_count += 1
                topic_stats[topic]["incorrect"] += 1
                incorrect_items_for_ai.append(
                    {
                        "topic": topic,
                        "question": question.question_text,
                        "selected_answer": ans.selected_answer,
                        "correct_answer": question.correct_answer,
                    }
                )

        score = correct_count
        percentage = round((correct_count / total_questions) * 100.0, 2) if total_questions > 0 else 0.0

        self.result_repo.create_result(
            db=db,
            user_id=user.id,
            quiz_id=quiz.id,
            total_questions=total_questions,
            correct_answers=correct_count,
            incorrect_answers=incorrect_count,
            unanswered_questions=unanswered_count,
            score=score,
            percentage=percentage,
        )
        quiz.status = "completed"
        db.commit()

        topic_performance, weak_topics = self._compute_topic_breakdown(topic_stats)
        self._generate_and_save_recommendation(
            db=db,
            user_id=user.id,
            quiz=quiz,
            percentage=percentage,
            topic_performance=topic_performance,
            weak_topics=weak_topics,
            incorrect_items=incorrect_items_for_ai,
        )

        return self.get_quiz_results(db, user, quiz.id)

    def get_quiz_results(self, db: Session, user: User, quiz_id: int) -> QuizResultResponse:
        quiz = self.quiz_repo.get_by_id_for_user(db, quiz_id, user.id)
        if not quiz:
            raise AppException("Quiz not found.", status_code=404, code="QUIZ_NOT_FOUND")
        if quiz.status != "completed" or not quiz.result:
            raise AppException("Quiz has not been submitted yet.", status_code=400, code="QUIZ_NOT_COMPLETED")

        answers_map = self.quiz_repo.get_user_answers_map(db, quiz.id, user.id)
        topic_stats: Dict[str, dict] = {}
        answer_review: List[AnswerReviewItem] = []

        for question in quiz.questions:
            options = json.loads(question.options_json)
            ans = answers_map.get(question.id)
            topic = question.topic or "General"
            if topic not in topic_stats:
                topic_stats[topic] = {
                    "topic": topic,
                    "total": 0,
                    "correct": 0,
                    "incorrect": 0,
                    "unanswered": 0,
                }
            topic_stats[topic]["total"] += 1

            if ans is None:
                topic_stats[topic]["unanswered"] += 1
            elif ans.is_correct:
                topic_stats[topic]["correct"] += 1
            else:
                topic_stats[topic]["incorrect"] += 1

            answer_review.append(
                AnswerReviewItem(
                    question_id=question.id,
                    question_order=question.question_order,
                    question_text=question.question_text,
                    options=options,
                    topic=topic,
                    selected_answer=ans.selected_answer if ans else None,
                    correct_answer=question.correct_answer,
                    is_correct=bool(ans and ans.is_correct),
                    explanation=question.explanation,
                )
            )

        topic_performance, weak_topics = self._compute_topic_breakdown(topic_stats)
        rec_summary = self._parse_recommendation(quiz.recommendation, weak_topics)

        return QuizResultResponse(
            quiz_id=quiz.id,
            subject=quiz.subject,
            difficulty=quiz.difficulty,
            status=quiz.status,
            total_questions=quiz.result.total_questions,
            correct_answers=quiz.result.correct_answers,
            incorrect_answers=quiz.result.incorrect_answers,
            unanswered_questions=quiz.result.unanswered_questions,
            score=quiz.result.score,
            percentage=quiz.result.percentage,
            completed_at=quiz.result.completed_at,
            topic_performance=topic_performance,
            weak_topics=weak_topics,
            answer_review=answer_review,
            recommendation=rec_summary,
        )

    def regenerate_recommendation(self, db: Session, user: User, quiz_id: int) -> QuizResultResponse:
        results = self.get_quiz_results(db, user, quiz_id)
        quiz = self.quiz_repo.get_by_id_for_user(db, quiz_id, user.id)
        incorrect_items = [
            {
                "topic": item.topic,
                "question": item.question_text,
                "selected_answer": item.selected_answer or "Unanswered",
                "correct_answer": item.correct_answer,
            }
            for item in results.answer_review
            if not item.is_correct
        ]
        self._generate_and_save_recommendation(
            db=db,
            user_id=user.id,
            quiz=quiz,
            percentage=results.percentage,
            topic_performance=results.topic_performance,
            weak_topics=results.weak_topics,
            incorrect_items=incorrect_items,
            raise_on_ai_error=True,
        )
        return self.get_quiz_results(db, user, quiz_id)

    def _generate_and_save_recommendation(
        self,
        db: Session,
        user_id: int,
        quiz: Quiz,
        percentage: float,
        topic_performance: List[TopicPerformanceItem],
        weak_topics: List[TopicPerformanceItem],
        incorrect_items: List[dict],
        raise_on_ai_error: bool = False,
    ) -> None:
        topic_perf_dicts = [t.model_dump() for t in topic_performance]
        weak_dicts = [t.model_dump() for t in weak_topics]

        try:
            ai_payload = self.groq_service.generate_recommendations(
                subject=quiz.subject,
                difficulty=quiz.difficulty,
                percentage=percentage,
                topic_performance=topic_perf_dicts,
                weak_topics=weak_dicts,
                incorrect_items=incorrect_items,
            )
        except (AIConfigurationError, AIRateLimitError, AIServiceError) as exc:
            if raise_on_ai_error:
                raise
            ai_payload = {
                "summary": "",
                "action_items": [],
                "ai_generated": False,
                "error_message": exc.message,
            }

        self.rec_repo.save_for_quiz(
            db=db,
            user_id=user_id,
            quiz_id=quiz.id,
            weak_topics_data=weak_dicts,
            recommendation_payload=ai_payload,
        )

    def _compute_topic_breakdown(
        self, topic_stats: Dict[str, dict]
    ) -> tuple[List[TopicPerformanceItem], List[TopicPerformanceItem]]:
        items: List[TopicPerformanceItem] = []
        for data in topic_stats.values():
            total = data["total"]
            correct = data["correct"]
            pct = round((correct / total) * 100.0, 1) if total > 0 else 0.0
            is_weak = pct < WEAK_TOPIC_THRESHOLD
            items.append(
                TopicPerformanceItem(
                    topic=data["topic"],
                    total=total,
                    correct=correct,
                    incorrect=data["incorrect"],
                    unanswered=data["unanswered"],
                    percentage=pct,
                    is_weak=is_weak,
                )
            )
        items.sort(key=lambda x: (x.percentage, -x.total))
        weak = [item for item in items if item.is_weak]
        return items, weak

    def _parse_recommendation(
        self, rec_row, fallback_weak: List[TopicPerformanceItem]
    ) -> RecommendationSummary | None:
        if not rec_row:
            return None
        try:
            weak_raw = json.loads(rec_row.weak_topics_json)
            weak_topics = [TopicPerformanceItem.model_validate(item) for item in weak_raw]
        except Exception:
            weak_topics = fallback_weak

        try:
            rec_data = json.loads(rec_row.recommendation_text)
        except Exception:
            rec_data = {"summary": rec_row.recommendation_text, "action_items": [], "ai_generated": True}

        return RecommendationSummary(
            id=rec_row.id,
            weak_topics=weak_topics,
            summary=rec_data.get("summary", ""),
            action_items=rec_data.get("action_items", []),
            ai_generated=rec_data.get("ai_generated", True),
            error_message=rec_data.get("error_message"),
            created_at=rec_row.created_at,
        )

    def _build_quiz_detail(self, db: Session, quiz: Quiz, user_id: int) -> QuizDetailResponse:
        answers_map = self.quiz_repo.get_user_answers_map(db, quiz.id, user_id)
        is_completed = quiz.status == "completed"
        questions_out: List[QuestionPublicResponse] = []

        for q in quiz.questions:
            options = json.loads(q.options_json)
            ans = answers_map.get(q.id)
            checked = bool(ans and ans.is_checked)
            reveal = checked or is_completed

            questions_out.append(
                QuestionPublicResponse(
                    id=q.id,
                    question_order=q.question_order,
                    question_text=q.question_text,
                    options=options,
                    topic=q.topic,
                    checked=checked,
                    selected_answer=ans.selected_answer if ans else None,
                    is_correct=ans.is_correct if ans else None,
                    correct_answer=q.correct_answer if reveal else None,
                    explanation=q.explanation if reveal else None,
                )
            )

        return QuizDetailResponse(
            id=quiz.id,
            subject=quiz.subject,
            difficulty=quiz.difficulty,
            total_questions=quiz.total_questions,
            status=quiz.status,
            created_at=quiz.created_at,
            questions=questions_out,
        )
