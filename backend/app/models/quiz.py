from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import relationship

from app.database.session import Base


class Quiz(Base):
    __tablename__ = "quizzes"
    __table_args__ = (
        Index("ix_quizzes_user_created", "user_id", "created_at"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    subject = Column(String(150), nullable=False, index=True)
    difficulty = Column(String(20), nullable=False)
    total_questions = Column(Integer, nullable=False)
    status = Column(String(20), default="in_progress", nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    user = relationship("User", back_populates="quizzes")
    questions = relationship(
        "Question",
        back_populates="quiz",
        cascade="all, delete-orphan",
        order_by="Question.question_order",
    )
    answers = relationship("UserAnswer", back_populates="quiz", cascade="all, delete-orphan")
    result = relationship("QuizResult", back_populates="quiz", uselist=False, cascade="all, delete-orphan")
    recommendation = relationship("Recommendation", back_populates="quiz", uselist=False, cascade="all, delete-orphan")
