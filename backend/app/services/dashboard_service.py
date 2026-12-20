from collections import defaultdict
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.user import User
from app.repositories.result_repo import ResultRepository
from app.schemas.dashboard import (
    DashboardPerformanceResponse,
    DashboardSummaryResponse,
    RecentQuizItem,
    ScoreHistoryItem,
    SubjectPerformanceItem,
)
from app.schemas.history import HistoryItemResponse, HistoryListResponse


class DashboardService:
    def __init__(self) -> None:
        self.result_repo = ResultRepository()

    def get_summary(self, db: Session, user: User) -> DashboardSummaryResponse:
        settings = get_settings()
        results = self.result_repo.list_completed_by_user(db, user.id)

        total_quizzes = len(results)
        if total_quizzes == 0:
            return DashboardSummaryResponse(
                total_quizzes_attempted=0,
                average_score=0.0,
                highest_score=0.0,
                total_questions_answered=0,
                total_correct_answers=0,
                total_incorrect_answers=0,
                groq_configured=settings.is_groq_configured,
            )

        avg_pct = round(sum(r.percentage for r in results) / total_quizzes, 1)
        max_pct = round(max(r.percentage for r in results), 1)
        total_answered = sum(r.correct_answers + r.incorrect_answers for r in results)
        total_correct = sum(r.correct_answers for r in results)
        total_incorrect = sum(r.incorrect_answers for r in results)

        return DashboardSummaryResponse(
            total_quizzes_attempted=total_quizzes,
            average_score=avg_pct,
            highest_score=max_pct,
            total_questions_answered=total_answered,
            total_correct_answers=total_correct,
            total_incorrect_answers=total_incorrect,
            groq_configured=settings.is_groq_configured,
        )

    def get_performance(self, db: Session, user: User) -> DashboardPerformanceResponse:
        results = self.result_repo.list_completed_by_user(db, user.id)

        subject_buckets = defaultdict(list)
        for r in results:
            subj = r.quiz.subject if r.quiz else "Unknown"
            subject_buckets[subj].append(r)

        subject_performance: List[SubjectPerformanceItem] = []
        for subject, items in subject_buckets.items():
            count = len(items)
            avg_pct = round(sum(i.percentage for i in items) / count, 1)
            best_pct = round(max(i.percentage for i in items), 1)
            total_q = sum(i.total_questions for i in items)
            correct_q = sum(i.correct_answers for i in items)
            subject_performance.append(
                SubjectPerformanceItem(
                    subject=subject,
                    quizzes_count=count,
                    average_percentage=avg_pct,
                    best_percentage=best_pct,
                    total_questions=total_q,
                    correct_answers=correct_q,
                )
            )
        subject_performance.sort(key=lambda x: x.average_percentage, reverse=True)

        score_history = [
            ScoreHistoryItem(
                quiz_id=r.quiz_id,
                subject=r.quiz.subject if r.quiz else "Quiz",
                difficulty=r.quiz.difficulty if r.quiz else "Medium",
                percentage=r.percentage,
                score=r.score,
                total_questions=r.total_questions,
                completed_at=r.completed_at,
            )
            for r in reversed(results[:15])
        ]

        total_correct = sum(r.correct_answers for r in results)
        total_incorrect = sum(r.incorrect_answers for r in results)
        total_unanswered = sum(r.unanswered_questions for r in results)

        return DashboardPerformanceResponse(
            subject_performance=subject_performance,
            score_history=score_history,
            accuracy_breakdown={
                "correct": total_correct,
                "incorrect": total_incorrect,
                "unanswered": total_unanswered,
            },
        )

    def get_recent_quizzes(self, db: Session, user: User) -> List[RecentQuizItem]:
        quizzes = self.result_repo.list_recent_quizzes_with_results(db, user.id, limit=8)
        items: List[RecentQuizItem] = []
        for q in quizzes:
            items.append(
                RecentQuizItem(
                    quiz_id=q.id,
                    subject=q.subject,
                    difficulty=q.difficulty,
                    total_questions=q.total_questions,
                    score=q.result.score if q.result else None,
                    percentage=q.result.percentage if q.result else None,
                    status=q.status,
                    date=q.created_at,
                    completed_at=q.result.completed_at if q.result else None,
                )
            )
        return items

    def get_history(
        self,
        db: Session,
        user: User,
        search: Optional[str] = None,
        performance: Optional[str] = None,
        date_from: Optional[str] = None,
        date_to: Optional[str] = None,
    ) -> HistoryListResponse:
        results = self.result_repo.list_completed_by_user(db, user.id)
        filtered: List[HistoryItemResponse] = []

        parsed_from = self._parse_date(date_from)
        parsed_to = self._parse_date(date_to)
        search_lower = search.strip().lower() if search else ""

        for r in results:
            quiz = r.quiz
            if not quiz:
                continue

            if search_lower and search_lower not in quiz.subject.lower():
                continue

            if performance == "high" and r.percentage < 80.0:
                continue
            elif performance == "medium" and not (50.0 <= r.percentage < 80.0):
                continue
            elif performance == "low" and r.percentage >= 50.0:
                continue

            completed_date = r.completed_at.date()
            if parsed_from and completed_date < parsed_from:
                continue
            if parsed_to and completed_date > parsed_to:
                continue

            filtered.append(
                HistoryItemResponse(
                    quiz_id=quiz.id,
                    subject=quiz.subject,
                    difficulty=quiz.difficulty,
                    total_questions=r.total_questions,
                    correct_answers=r.correct_answers,
                    incorrect_answers=r.incorrect_answers,
                    unanswered_questions=r.unanswered_questions,
                    score=r.score,
                    percentage=r.percentage,
                    status=quiz.status,
                    created_at=quiz.created_at,
                    completed_at=r.completed_at,
                )
            )

        return HistoryListResponse(items=filtered, total=len(filtered))

    def _parse_date(self, date_str: Optional[str]):
        if not date_str:
            return None
        try:
            return datetime.strptime(date_str.strip(), "%Y-%m-%d").date()
        except ValueError:
            return None
