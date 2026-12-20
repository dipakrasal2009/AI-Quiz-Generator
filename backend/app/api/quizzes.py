from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.quiz import (
    CheckAnswerRequest,
    CheckAnswerResponse,
    QuizDetailResponse,
    QuizGenerateRequest,
    QuizResultResponse,
    QuizSubmitRequest,
    QuizSummaryResponse,
)
from app.services.quiz_service import QuizService

router = APIRouter(prefix="/quizzes", tags=["Quizzes"])
quiz_service = QuizService()


@router.post("/generate", response_model=QuizDetailResponse, status_code=status.HTTP_201_CREATED)
def generate_quiz(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.generate_quiz(db, current_user, payload)


@router.get("", response_model=List[QuizSummaryResponse])
def list_quizzes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.list_quizzes(db, current_user)


@router.get("/{quiz_id}", response_model=QuizDetailResponse)
def get_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.get_quiz(db, current_user, quiz_id)


@router.post("/{quiz_id}/check-answer", response_model=CheckAnswerResponse)
def check_answer(
    quiz_id: int,
    payload: CheckAnswerRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.check_answer(db, current_user, quiz_id, payload)


@router.post("/{quiz_id}/submit", response_model=QuizResultResponse)
def submit_quiz(
    quiz_id: int,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.submit_quiz(db, current_user, quiz_id, payload)


@router.get("/{quiz_id}/results", response_model=QuizResultResponse)
def get_quiz_results(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.get_quiz_results(db, current_user, quiz_id)


@router.post("/{quiz_id}/recommendations/regenerate", response_model=QuizResultResponse)
def regenerate_recommendations(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return quiz_service.regenerate_recommendation(db, current_user, quiz_id)
