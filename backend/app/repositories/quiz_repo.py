import json
from typing import Dict, List, Optional
from sqlalchemy.orm import Session, joinedload

from app.models.question import Question
from app.models.quiz import Quiz
from app.models.user_answer import UserAnswer


class QuizRepository:
    def create_quiz_with_questions(
        self,
        db: Session,
        user_id: int,
        subject: str,
        difficulty: str,
        questions_data: List[dict],
    ) -> Quiz:
        quiz = Quiz(
            user_id=user_id,
            subject=subject,
            difficulty=difficulty,
            total_questions=len(questions_data),
            status="in_progress",
        )
        db.add(quiz)
        db.flush()

        for idx, item in enumerate(questions_data, start=1):
            question = Question(
                quiz_id=quiz.id,
                question_order=idx,
                question_text=item["question_text"],
                options_json=json.dumps(item["options"]),
                correct_answer=item["correct_answer"],
                topic=item["topic"],
                explanation=item["explanation"],
            )
            db.add(question)

        db.commit()
        db.refresh(quiz)
        return self.get_by_id_for_user(db, quiz.id, user_id)

    def get_by_id_for_user(self, db: Session, quiz_id: int, user_id: int) -> Optional[Quiz]:
        return (
            db.query(Quiz)
            .options(joinedload(Quiz.questions), joinedload(Quiz.result), joinedload(Quiz.recommendation))
            .filter(Quiz.id == quiz_id, Quiz.user_id == user_id)
            .first()
        )

    def list_by_user(self, db: Session, user_id: int) -> List[Quiz]:
        return (
            db.query(Quiz)
            .options(joinedload(Quiz.result))
            .filter(Quiz.user_id == user_id)
            .order_by(Quiz.created_at.desc(), Quiz.id.desc())
            .all()
        )

    def get_question_for_quiz(self, db: Session, quiz_id: int, question_id: int) -> Optional[Question]:
        return (
            db.query(Question)
            .filter(Question.id == question_id, Question.quiz_id == quiz_id)
            .first()
        )

    def get_user_answers_map(self, db: Session, quiz_id: int, user_id: int) -> Dict[int, UserAnswer]:
        rows = (
            db.query(UserAnswer)
            .filter(UserAnswer.quiz_id == quiz_id, UserAnswer.user_id == user_id)
            .all()
        )
        return {row.question_id: row for row in rows}

    def upsert_user_answer(
        self,
        db: Session,
        user_id: int,
        quiz_id: int,
        question_id: int,
        selected_answer: str,
        is_correct: bool,
        is_checked: bool,
    ) -> UserAnswer:
        existing = (
            db.query(UserAnswer)
            .filter(UserAnswer.user_id == user_id, UserAnswer.question_id == question_id)
            .first()
        )
        if existing:
            if not existing.is_checked:
                existing.selected_answer = selected_answer
                existing.is_correct = is_correct
                existing.is_checked = is_checked
            db.flush()
            return existing

        answer = UserAnswer(
            user_id=user_id,
            quiz_id=quiz_id,
            question_id=question_id,
            selected_answer=selected_answer,
            is_correct=is_correct,
            is_checked=is_checked,
        )
        db.add(answer)
        db.flush()
        return answer
