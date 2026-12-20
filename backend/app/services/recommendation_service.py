import json
from typing import List
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.models.recommendation import Recommendation
from app.models.user import User
from app.repositories.recommendation_repo import RecommendationRepository
from app.schemas.quiz import TopicPerformanceItem
from app.schemas.recommendation import (
    RecommendationActionItem,
    RecommendationDetailResponse,
    RecommendationListResponse,
)


class RecommendationService:
    def __init__(self) -> None:
        self.rec_repo = RecommendationRepository()

    def list_recommendations(self, db: Session, user: User) -> RecommendationListResponse:
        rows = self.rec_repo.list_by_user(db, user.id)
        items = [self._to_response(row) for row in rows if row.quiz and row.quiz.result]
        return RecommendationListResponse(items=items, total=len(items))

    def get_for_quiz(self, db: Session, user: User, quiz_id: int) -> RecommendationDetailResponse:
        row = self.rec_repo.get_by_quiz_for_user(db, quiz_id, user.id)
        if not row or not row.quiz or not row.quiz.result:
            raise AppException("Recommendations not found for this quiz.", status_code=404, code="RECOMMENDATION_NOT_FOUND")
        return self._to_response(row)

    def _to_response(self, row: Recommendation) -> RecommendationDetailResponse:
        try:
            weak_raw = json.loads(row.weak_topics_json)
            weak_topics: List[TopicPerformanceItem] = [TopicPerformanceItem.model_validate(item) for item in weak_raw]
        except Exception:
            weak_topics = []

        try:
            rec_data = json.loads(row.recommendation_text)
        except Exception:
            rec_data = {"summary": row.recommendation_text, "action_items": [], "ai_generated": True}

        action_items: List[RecommendationActionItem] = []
        for item in rec_data.get("action_items", []):
            try:
                action_items.append(RecommendationActionItem.model_validate(item))
            except Exception:
                continue

        return RecommendationDetailResponse(
            id=row.id,
            quiz_id=row.quiz_id,
            subject=row.quiz.subject,
            difficulty=row.quiz.difficulty,
            percentage=row.quiz.result.percentage,
            weak_topics=weak_topics,
            summary=rec_data.get("summary", ""),
            action_items=action_items,
            ai_generated=rec_data.get("ai_generated", True),
            error_message=rec_data.get("error_message"),
            created_at=row.created_at,
        )
