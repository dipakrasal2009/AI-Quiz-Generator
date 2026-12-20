from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.recommendation import RecommendationDetailResponse, RecommendationListResponse
from app.services.recommendation_service import RecommendationService

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])
rec_service = RecommendationService()


@router.get("", response_model=RecommendationListResponse)
def list_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return rec_service.list_recommendations(db, current_user)


@router.get("/{quiz_id}", response_model=RecommendationDetailResponse)
def get_recommendation_for_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return rec_service.get_for_quiz(db, current_user, quiz_id)
