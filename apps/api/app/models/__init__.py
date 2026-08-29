import enum
from datetime import datetime

from sqlalchemy import DateTime
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    type_annotation_map = {datetime: DateTime(timezone=True)}


class Pillar(str, enum.Enum):
    system_design = "system_design"
    ai = "ai"
    dsa = "dsa"
    ai_agents = "ai_agents"
    langgraph = "langgraph"
    crewai = "crewai"
    ai_backend = "ai_backend"


class TopicStatus(str, enum.Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    done = "done"


class Difficulty(str, enum.Enum):
    easy = "easy"
    medium = "medium"
    hard = "hard"


class ProjectStatus(str, enum.Enum):
    suggested = "suggested"
    in_progress = "in_progress"
    done = "done"


class ProblemStatus(str, enum.Enum):
    todo = "todo"
    attempted = "attempted"
    solved = "solved"


class ActivityType(str, enum.Enum):
    topic_study = "topic_study"
    project_work = "project_work"
    dsa_solved = "dsa_solved"


class TodoPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class TodoStatus(str, enum.Enum):
    pending = "pending"
    done = "done"


class CycleStatus(str, enum.Enum):
    active = "active"
    completed = "completed"
    abandoned = "abandoned"


class GoalStatus(str, enum.Enum):
    on_track = "on_track"
    at_risk = "at_risk"
    done = "done"
    missed = "missed"


class LeadActionKind(str, enum.Enum):
    freeform = "freeform"
    topic = "topic"
    project = "project"


class RoutineStatus(str, enum.Enum):
    active = "active"
    archived = "archived"


class GymDayStatus(str, enum.Enum):
    trained = "trained"
    rest = "rest"
    skipped = "skipped"


from app.models.activity import DailyActivityLog  # noqa: E402
from app.models.bookmark import Bookmark  # noqa: E402
from app.models.challenge_day import ChallengeDay  # noqa: E402
from app.models.dsa_problem import DsaProblem  # noqa: E402
from app.models.gym import (  # noqa: E402
    CustomExercise,
    Routine,
    RoutineDay,
    RoutineExercise,
    SessionExercise,
    SessionSet,
    WorkoutDay,
    WorkoutSession,
)
from app.models.microlearning import Microlearning  # noqa: E402
from app.models.project import Project  # noqa: E402
from app.models.quiz import Quiz  # noqa: E402
from app.models.todo import Todo  # noqa: E402
from app.models.topic import Topic  # noqa: E402
from app.models.twelve_week import (  # noqa: E402
    Cycle,
    DailyEntry,
    Goal,
    LeadAction,
    Week,
)
from app.models.user_resource import UserResource  # noqa: E402
from app.models.user_setting import UserSetting  # noqa: E402

__all__ = [
    "Base",
    "Pillar",
    "TopicStatus",
    "Difficulty",
    "ProjectStatus",
    "ProblemStatus",
    "ActivityType",
    "TodoPriority",
    "TodoStatus",
    "CycleStatus",
    "GoalStatus",
    "LeadActionKind",
    "RoutineStatus",
    "GymDayStatus",
    "Topic",
    "Project",
    "DsaProblem",
    "DailyActivityLog",
    "ChallengeDay",
    "Todo",
    "Microlearning",
    "Quiz",
    "UserResource",
    "UserSetting",
    "Bookmark",
    "Cycle",
    "Goal",
    "Week",
    "LeadAction",
    "DailyEntry",
    "Routine",
    "RoutineDay",
    "RoutineExercise",
    "CustomExercise",
    "WorkoutDay",
    "WorkoutSession",
    "SessionExercise",
    "SessionSet",
]
