from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class HistoryItemResponse(BaseModel):
    quiz_id: int
    subject: str
    difficulty: str
    total_questions: int
    correct_answers: int
    incorrect_answers: int
    unanswered_questions: int
    score: int
    percentage: float
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None


class HistoryListResponse(BaseModel):
    items: List[HistoryItemResponse]
    total: int
