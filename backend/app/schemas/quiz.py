from datetime import datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


ALLOWED_QUESTION_COUNTS = (5, 10, 15, 20, 25)


class QuizGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    num_questions: int = Field(..., description="Number of questions: 5, 10, 15, 20, or 25")
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"

    @field_validator("subject")
    @classmethod
    def clean_subject(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Subject must be at least 2 characters.")
        return cleaned

    @field_validator("num_questions")
    @classmethod
    def validate_count(cls, value: int) -> int:
        if value not in ALLOWED_QUESTION_COUNTS:
            raise ValueError("Number of questions must be one of 5, 10, 15, 20, or 25.")
        return value

    @field_validator("difficulty", mode="before")
    @classmethod
    def normalize_difficulty(cls, value: str) -> str:
        if isinstance(value, str):
            normalized = value.strip().capitalize()
            if normalized in ("Easy", "Medium", "Hard"):
                return normalized
        raise ValueError("Difficulty must be Easy, Medium, or Hard.")


class AIQuestionSchema(BaseModel):
    question_text: str = Field(..., min_length=8)
    options: List[str] = Field(..., min_length=4, max_length=4)
    correct_answer: str = Field(..., min_length=1)
    topic: str = Field(..., min_length=2, max_length=120)
    explanation: str = Field(..., min_length=8)

    @field_validator("options")
    @classmethod
    def validate_unique_options(cls, opts: List[str]) -> List[str]:
        cleaned = [str(o).strip() for o in opts if str(o).strip()]
        if len(cleaned) != 4:
            raise ValueError("Each question must have exactly 4 non-empty options.")
        if len(set(o.lower() for o in cleaned)) != 4:
            raise ValueError("Question options must be distinct.")
        return cleaned

    @field_validator("correct_answer")
    @classmethod
    def validate_correct_answer_in_options(cls, value: str, info) -> str:
        cleaned = value.strip()
        options = info.data.get("options") or []
        if cleaned in options:
            return cleaned
        # Fallback match ignoring case/whitespace
        for opt in options:
            if opt.lower() == cleaned.lower():
                return opt
        raise ValueError("Correct answer must match one of the four options.")


class AIQuizResponseSchema(BaseModel):
    questions: List[AIQuestionSchema]


class CheckAnswerRequest(BaseModel):
    question_id: int
    selected_answer: str = Field(..., min_length=1, max_length=500)


class CheckAnswerResponse(BaseModel):
    question_id: int
    selected_answer: str
    is_correct: bool
    correct_answer: str
    explanation: str
    locked: bool = True


class QuizSubmitRequest(BaseModel):
    answers: Dict[int, str] = Field(default_factory=dict)


class QuestionPublicResponse(BaseModel):
    id: int
    question_order: int
    question_text: str
    options: List[str]
    topic: str
    checked: bool = False
    selected_answer: Optional[str] = None
    is_correct: Optional[bool] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None


class QuizDetailResponse(BaseModel):
    id: int
    subject: str
    difficulty: str
    total_questions: int
    status: str
    created_at: datetime
    questions: List[QuestionPublicResponse]


class QuizSummaryResponse(BaseModel):
    id: int
    subject: str
    difficulty: str
    total_questions: int
    status: str
    created_at: datetime
    score: Optional[int] = None
    percentage: Optional[float] = None
    correct_answers: Optional[int] = None


class TopicPerformanceItem(BaseModel):
    topic: str
    total: int
    correct: int
    incorrect: int
    unanswered: int
    percentage: float
    is_weak: bool


class AnswerReviewItem(BaseModel):
    question_id: int
    question_order: int
    question_text: str
    options: List[str]
    topic: str
    selected_answer: Optional[str] = None
    correct_answer: str
    is_correct: bool
    explanation: str


class RecommendationSummary(BaseModel):
    id: Optional[int] = None
    weak_topics: List[TopicPerformanceItem] = Field(default_factory=list)
    summary: str = ""
    action_items: List[dict] = Field(default_factory=list)
    ai_generated: bool = True
    error_message: Optional[str] = None
    created_at: Optional[datetime] = None


class QuizResultResponse(BaseModel):
    quiz_id: int
    subject: str
    difficulty: str
    status: str
    total_questions: int
    correct_answers: int
    incorrect_answers: int
    unanswered_questions: int
    score: int
    percentage: float
    completed_at: datetime
    topic_performance: List[TopicPerformanceItem]
    weak_topics: List[TopicPerformanceItem]
    answer_review: List[AnswerReviewItem]
    recommendation: Optional[RecommendationSummary] = None
