from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class DashboardSummaryResponse(BaseModel):
    total_quizzes_attempted: int
    average_score: float
    highest_score: float
    total_questions_answered: int
    total_correct_answers: int
    total_incorrect_answers: int
    groq_configured: bool


class SubjectPerformanceItem(BaseModel):
    subject: str
    quizzes_count: int
    average_percentage: float
    best_percentage: float
    total_questions: int
    correct_answers: int


class ScoreHistoryItem(BaseModel):
    quiz_id: int
    subject: str
    difficulty: str
    percentage: float
    score: int
    total_questions: int
    completed_at: datetime


class DashboardPerformanceResponse(BaseModel):
    subject_performance: List[SubjectPerformanceItem]
    score_history: List[ScoreHistoryItem]
    accuracy_breakdown: dict


class RecentQuizItem(BaseModel):
    quiz_id: int
    subject: str
    difficulty: str
    total_questions: int
    score: Optional[int] = None
    percentage: Optional[float] = None
    status: str
    date: datetime
    completed_at: Optional[datetime] = None
