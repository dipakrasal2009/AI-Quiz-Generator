from typing import List, Optional
from sqlalchemy.orm import Session, joinedload

from app.models.quiz import Quiz
from app.models.quiz_result import QuizResult


class ResultRepository:
    def get_by_quiz_for_user(self, db: Session, quiz_id: int, user_id: int) -> Optional[QuizResult]:
        return (
            db.query(QuizResult)
            .filter(QuizResult.quiz_id == quiz_id, QuizResult.user_id == user_id)
            .first()
        )

    def create_result(
        self,
        db: Session,
        user_id: int,
        quiz_id: int,
        total_questions: int,
        correct_answers: int,
        incorrect_answers: int,
        unanswered_questions: int,
        score: int,
        percentage: float,
    ) -> QuizResult:
        result = QuizResult(
            user_id=user_id,
            quiz_id=quiz_id,
            total_questions=total_questions,
            correct_answers=correct_answers,
            incorrect_answers=incorrect_answers,
            unanswered_questions=unanswered_questions,
            score=score,
            percentage=percentage,
        )
        db.add(result)
        db.flush()
        return result

    def list_completed_by_user(self, db: Session, user_id: int) -> List[QuizResult]:
        return (
            db.query(QuizResult)
            .options(joinedload(QuizResult.quiz))
            .filter(QuizResult.user_id == user_id)
            .order_by(QuizResult.completed_at.desc(), QuizResult.id.desc())
            .all()
        )

    def list_recent_quizzes_with_results(self, db: Session, user_id: int, limit: int = 8) -> List[Quiz]:
        return (
            db.query(Quiz)
            .options(joinedload(Quiz.result))
            .filter(Quiz.user_id == user_id)
            .order_by(Quiz.created_at.desc(), Quiz.id.desc())
            .limit(limit)
            .all()
        )
