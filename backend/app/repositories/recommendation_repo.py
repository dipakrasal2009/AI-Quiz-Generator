import json
from typing import List, Optional
from sqlalchemy.orm import Session, joinedload

from app.models.recommendation import Recommendation


class RecommendationRepository:
    def get_by_quiz_for_user(self, db: Session, quiz_id: int, user_id: int) -> Optional[Recommendation]:
        return (
            db.query(Recommendation)
            .options(joinedload(Recommendation.quiz))
            .filter(Recommendation.quiz_id == quiz_id, Recommendation.user_id == user_id)
            .first()
        )

    def list_by_user(self, db: Session, user_id: int) -> List[Recommendation]:
        return (
            db.query(Recommendation)
            .options(joinedload(Recommendation.quiz))
            .filter(Recommendation.user_id == user_id)
            .order_by(Recommendation.created_at.desc(), Recommendation.id.desc())
            .all()
        )

    def save_for_quiz(
        self,
        db: Session,
        user_id: int,
        quiz_id: int,
        weak_topics_data: list,
        recommendation_payload: dict,
    ) -> Recommendation:
        existing = self.get_by_quiz_for_user(db, quiz_id, user_id)
        serialized_topics = json.dumps(weak_topics_data)
        serialized_rec = json.dumps(recommendation_payload)

        if existing:
            existing.weak_topics_json = serialized_topics
            existing.recommendation_text = serialized_rec
            db.commit()
            db.refresh(existing)
            return existing

        rec = Recommendation(
            user_id=user_id,
            quiz_id=quiz_id,
            weak_topics_json=serialized_topics,
            recommendation_text=serialized_rec,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec
