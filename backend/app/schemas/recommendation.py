from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from app.schemas.quiz import TopicPerformanceItem


class RecommendationActionItem(BaseModel):
    weak_area: str
    current_accuracy: float
    recommendations: List[str]
    practice_tip: str = ""


class RecommendationDetailResponse(BaseModel):
    id: int
    quiz_id: int
    subject: str
    difficulty: str
    percentage: float
    weak_topics: List[TopicPerformanceItem]
    summary: str
    action_items: List[RecommendationActionItem]
    ai_generated: bool = True
    error_message: Optional[str] = None
    created_at: datetime


class RecommendationListResponse(BaseModel):
    items: List[RecommendationDetailResponse]
    total: int
