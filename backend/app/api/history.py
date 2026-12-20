from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.history import HistoryListResponse
from app.schemas.quiz import QuizResultResponse
from app.services.dashboard_service import DashboardService
from app.services.quiz_service import QuizService

router = APIRouter(prefix="/history", tags=["History"])
dashboard_service = DashboardService()
quiz_service = QuizService()


@router.get("", response_model=HistoryListResponse)
def get_history(
    search: Optional[str] = Query(default=None),
    performance: Optional[str] = Query(default=None, pattern="^(high|medium|low)$"),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return dashboard_service.get_history(
        db=db,
        user=current_user,
        search=search,
        performance=performance,
        date_from=date_from,
        date_to=date_to,
    )


@router.get("/{quiz_id}", response_model=QuizResultResponse)
def get_history_detail(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.get_quiz_results(db, current_user, quiz_id)
