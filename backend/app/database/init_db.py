from app.database.session import Base, engine
# Import all models so SQLAlchemy metadata registers every table before create_all
from app.models.user import User  # noqa: F401
from app.models.quiz import Quiz  # noqa: F401
from app.models.question import Question  # noqa: F401
from app.models.user_answer import UserAnswer  # noqa: F401
from app.models.quiz_result import QuizResult  # noqa: F401
from app.models.recommendation import Recommendation  # noqa: F401


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
