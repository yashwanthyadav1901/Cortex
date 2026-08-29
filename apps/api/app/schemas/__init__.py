import uuid
from datetime import date, datetime, timedelta
from typing import Literal

from pydantic import BaseModel, ConfigDict, computed_field, model_validator

from app.models import (
    ActivityType,
    CycleStatus,
    Difficulty,
    GoalStatus,
    GymDayStatus,
    LeadActionKind,
    Pillar,
    ProblemStatus,
    ProjectStatus,
    RoutineStatus,
    TodoPriority,
    TodoStatus,
    TopicStatus,
)


class _OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- Topics ----

class TopicCreate(BaseModel):
    pillar: Pillar
    name: str
    status: TopicStatus = TopicStatus.not_started
    difficulty: Difficulty = Difficulty.medium
    notes: str | None = None


class TopicUpdate(BaseModel):
    name: str | None = None
    status: TopicStatus | None = None
    difficulty: Difficulty | None = None
    notes: str | None = None


class TopicOut(_OrmModel):
    id: uuid.UUID
    pillar: Pillar
    name: str
    status: TopicStatus
    difficulty: Difficulty
    notes: str | None
    created_at: datetime
    updated_at: datetime


# ---- Projects ----

class ProjectCreate(BaseModel):
    topic_id: uuid.UUID | None = None
    title: str
    description: str | None = None
    status: ProjectStatus = ProjectStatus.suggested


class ProjectUpdate(BaseModel):
    topic_id: uuid.UUID | None = None
    title: str | None = None
    description: str | None = None
    status: ProjectStatus | None = None


class ProjectOut(_OrmModel):
    id: uuid.UUID
    topic_id: uuid.UUID | None
    title: str
    description: str | None
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime


# ---- DSA problems ----

class DsaProblemCreate(BaseModel):
    title: str
    topic_tag: str
    difficulty: Difficulty
    status: ProblemStatus = ProblemStatus.todo
    url: str | None = None


class DsaProblemUpdate(BaseModel):
    title: str | None = None
    topic_tag: str | None = None
    difficulty: Difficulty | None = None
    status: ProblemStatus | None = None
    url: str | None = None


class DsaProblemOut(_OrmModel):
    id: uuid.UUID
    title: str
    topic_tag: str
    difficulty: Difficulty
    status: ProblemStatus
    url: str | None
    date_solved: date | None
    created_at: datetime


# ---- Activity / streak ----

class ActivityCreate(BaseModel):
    activity_type: ActivityType
    topic_id: uuid.UUID | None = None
    dsa_problem_id: uuid.UUID | None = None
    activity_date: date | None = None  # defaults to today server-side


class StreakOut(BaseModel):
    current_streak: int
    last_activity_date: date | None
    active_today: bool


# ---- Roadmap progress ----

class ProgressUpdate(BaseModel):
    pillar: Pillar
    name: str
    status: TopicStatus
    notes: str | None = None


class ProgressTopicOut(_OrmModel):
    slug: str
    pillar: Pillar
    name: str
    status: TopicStatus
    notes: str | None


# ---- AI topic chat ----

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatTopic(BaseModel):
    pillar: str
    title: str
    summary: str | None = None
    why: str | None = None
    tasks: list[str] = []


class ChatRequest(BaseModel):
    topic: ChatTopic | None = None
    messages: list[ChatMessage]  # full history; last item is the new user question


# ---- Todos ----

class TodoCreate(BaseModel):
    title: str
    description: str | None = None
    priority: TodoPriority = TodoPriority.medium
    due_date: date | None = None
    category: str | None = None
    goal_id: uuid.UUID | None = None
    focus_date: date | None = None


class TodoUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: TodoStatus | None = None
    priority: TodoPriority | None = None
    due_date: date | None = None
    category: str | None = None
    goal_id: uuid.UUID | None = None
    focus_date: date | None = None


class TodoOut(_OrmModel):
    id: uuid.UUID
    title: str
    description: str | None
    status: TodoStatus
    priority: TodoPriority
    due_date: date | None
    category: str | None
    goal_id: uuid.UUID | None
    focus_date: date | None
    position: int
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class TodoReorder(BaseModel):
    ids: list[uuid.UUID]


class TodoLogsSummary(BaseModel):
    total_completed: int
    avg_completion_hours: float
    on_time_count: int
    overdue_count: int
    no_deadline_count: int
    this_week: int
    this_month: int


class TodoLogsOut(BaseModel):
    todos: list[TodoOut]
    summary: TodoLogsSummary


# ---- Microlearnings ----

class MicrolearningCreate(BaseModel):
    title: str
    body: str
    tags: list[str] = []


class MicrolearningUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    tags: list[str] | None = None


class MicrolearningOut(_OrmModel):
    id: uuid.UUID
    title: str
    body: str
    tags: list[str]
    created_at: datetime
    updated_at: datetime


# ---- User resources ----

class UserResourceCreate(BaseModel):
    topic_slug: str
    title: str
    url: str
    note: str | None = None


class UserResourceOut(_OrmModel):
    id: uuid.UUID
    topic_slug: str
    title: str
    url: str
    note: str | None
    created_at: datetime


# ---- Activity endpoints ----

class HeatmapDay(BaseModel):
    date: date
    count: int


class ActivityOut(_OrmModel):
    id: uuid.UUID
    activity_date: date
    activity_type: ActivityType
    topic_id: uuid.UUID | None
    dsa_problem_id: uuid.UUID | None
    created_at: datetime


class WeeklySummary(BaseModel):
    total_activities: int
    days_active: int
    activities_by_type: dict[str, int]


# ---- User settings ----

class SettingOut(BaseModel):
    key: str
    value: dict | int | str | list | bool | None


class SettingUpdate(BaseModel):
    value: dict | int | str | list | bool | None


class FeatureFlagsOut(BaseModel):
    twelve_week: bool
    seventy_five_hard: bool
    gym: bool


class FeatureFlagsUpdate(BaseModel):
    """Partial — only the flags present are changed."""

    twelve_week: bool | None = None
    seventy_five_hard: bool | None = None
    gym: bool | None = None


# ---- Bookmarks ----

class WeekComparison(BaseModel):
    total: int
    days_active: int


class AnalyticsTotals(BaseModel):
    activities: int
    topics_done: int
    topics_in_progress: int
    dsa_solved: int
    projects_done: int


class AnalyticsSummary(BaseModel):
    daily_counts: list[HeatmapDay]
    by_type: dict[str, int]
    by_pillar: dict[str, int]
    this_week: WeekComparison
    last_week: WeekComparison
    totals: AnalyticsTotals


class BookmarkCreate(BaseModel):
    slug: str
    type: Literal["topic", "project"]


class BookmarkOut(_OrmModel):
    id: uuid.UUID
    slug: str
    type: str
    created_at: datetime


# ---- Quizzes ----

class QuizGenerateRequest(BaseModel):
    topic_slug: str
    title: str
    summary: str | None = None
    why: str | None = None
    tasks: list[str] = []


class QuizSubmitRequest(BaseModel):
    answers: list[int]


class QuizOut(_OrmModel):
    id: uuid.UUID
    topic_slug: str
    questions: list[dict]
    score: int | None
    total: int
    completed_at: datetime | None
    created_at: datetime


# ---- Recommendations ----

class RecommendRequest(BaseModel):
    progress: dict[str, str]  # slug -> status
    topics: list[dict]  # [{slug, title, pillar}]


class RecommendationOut(BaseModel):
    slug: str
    title: str
    pillar: str
    reason: str


# ---- 75 Hard Challenge ----

class ChallengeDayOut(_OrmModel):
    id: uuid.UUID
    challenge_date: date
    day_number: int
    wake_up_early: bool
    workout: bool
    learning: bool
    deep_work: bool
    reading: bool
    water: bool
    meditation: bool
    all_complete: bool
    created_at: datetime
    updated_at: datetime


class ChallengeDayUpdate(BaseModel):
    wake_up_early: bool | None = None
    workout: bool | None = None
    learning: bool | None = None
    deep_work: bool | None = None
    reading: bool | None = None
    water: bool | None = None
    meditation: bool | None = None


class ChallengeGridDay(BaseModel):
    date: date
    complete: bool
    day_number: int


class ChallengeStatusOut(BaseModel):
    day_number: int
    total_completed: int
    today_complete: bool
    current_streak: int
    best_streak: int
    elapsed_days: int
    start_date: date
    days: list[ChallengeGridDay]


# ---- 12 Week Year ----

# Cycle

class CycleCreate(BaseModel):
    identity_statement: str | None = None
    vision: str | None = None
    start_date: date | None = None  # defaults to local_today() server-side
    status: CycleStatus = CycleStatus.active


class CycleUpdate(BaseModel):
    identity_statement: str | None = None
    vision: str | None = None
    start_date: date | None = None
    status: CycleStatus | None = None
    review_reflection: str | None = None
    overall_lessons: str | None = None
    became_identity: bool | None = None


class CycleOut(_OrmModel):
    id: uuid.UUID
    identity_statement: str | None
    vision: str | None
    start_date: date
    status: CycleStatus
    review_reflection: str | None
    overall_lessons: str | None
    became_identity: bool
    created_at: datetime
    updated_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def end_date(self) -> date:
        return self.start_date + timedelta(days=84)


# Goal

class GoalCreate(BaseModel):
    title: str
    why_it_matters: str | None = None
    success_looks_like: str | None = None
    deadline: date | None = None
    status: GoalStatus = GoalStatus.on_track


class GoalUpdate(BaseModel):
    title: str | None = None
    why_it_matters: str | None = None
    success_looks_like: str | None = None
    deadline: date | None = None
    status: GoalStatus | None = None
    position: int | None = None


class GoalOut(_OrmModel):
    id: uuid.UUID
    cycle_id: uuid.UUID
    title: str
    why_it_matters: str | None
    success_looks_like: str | None
    deadline: date | None
    status: GoalStatus
    position: int
    created_at: datetime
    updated_at: datetime


# Lead action

class LeadActionCreate(BaseModel):
    kind: LeadActionKind = LeadActionKind.freeform
    title: str
    goal_id: uuid.UUID | None = None
    done: bool = False
    target_slug: str | None = None
    target_title: str | None = None

    @model_validator(mode="after")
    def _check_target(self):
        if self.kind == LeadActionKind.topic and not self.target_slug:
            raise ValueError("topic lead actions require target_slug")
        if self.kind == LeadActionKind.project and not self.target_title:
            raise ValueError("project lead actions require target_title")
        return self


class LeadActionUpdate(BaseModel):
    title: str | None = None
    goal_id: uuid.UUID | None = None
    done: bool | None = None
    target_slug: str | None = None
    target_title: str | None = None
    position: int | None = None


class LeadActionOut(_OrmModel):
    id: uuid.UUID
    week_id: uuid.UUID
    goal_id: uuid.UUID | None
    kind: LeadActionKind
    title: str
    done: bool
    target_slug: str | None
    target_title: str | None
    position: int
    created_at: datetime
    updated_at: datetime
    # derived (freeform → `done`; topic/project → live progress state)
    is_done: bool = False


# Week

class WeekUpdate(BaseModel):
    objectives: str | None = None
    what_worked: str | None = None
    to_improve: str | None = None
    biggest_lesson: str | None = None


class WeekOut(_OrmModel):
    id: uuid.UUID
    cycle_id: uuid.UUID
    week_number: int
    objectives: str | None
    what_worked: str | None
    to_improve: str | None
    biggest_lesson: str | None
    created_at: datetime
    updated_at: datetime
    # assembled by services.twelve_week
    lead_actions: list[LeadActionOut] = []
    completed: int = 0
    planned: int = 0
    score: float | None = None
    on_track: bool = False


# Daily entry

class DailyEntryUpdate(BaseModel):
    why_today_matters: str | None = None
    win_if: str | None = None
    obstacles_expected: str | None = None
    wins: str | None = None
    what_slowed_me: str | None = None
    improve_tomorrow: str | None = None


class DailyEntryOut(_OrmModel):
    id: uuid.UUID
    cycle_id: uuid.UUID
    entry_date: date
    why_today_matters: str | None
    win_if: str | None
    obstacles_expected: str | None
    wins: str | None
    what_slowed_me: str | None
    improve_tomorrow: str | None
    created_at: datetime
    updated_at: datetime
    # derived from todos flagged with focus_date == entry_date
    mit_total: int = 0
    mit_completed: int = 0
    mit_done: bool = False


# Home-page convenience

class CurrentOut(BaseModel):
    cycle: CycleOut | None = None
    current_week: WeekOut | None = None
    current_week_number: int | None = None
    days_elapsed: int | None = None
    goals: list[GoalOut] = []
    today: DailyEntryOut | None = None


# ---- Gym ----

# Weights are exposed as float, not Decimal: pydantic serialises Decimal to a
# JSON *string* ("60.00"), which would make every chart on the web side parse
# before it can plot. Two decimal places of kilograms lose nothing as floats.


def _epley_e1rm(weight: float | None, reps: int | None) -> float | None:
    """Estimated one-rep max, Epley: w x (1 + reps/30).

    None when the set has no usable numbers — an unperformed set must not
    register as a 0 kg personal record.
    """
    if not weight or not reps or reps <= 0:
        return None
    return round(weight * (1 + reps / 30), 1)


# Exercise catalog (custom entries only — the curated list is web content)

class CustomExerciseCreate(BaseModel):
    name: str
    slug: str | None = None  # derived from name server-side when omitted
    muscle_group: str | None = None
    equipment: str | None = None


class CustomExerciseOut(_OrmModel):
    id: uuid.UUID
    slug: str
    name: str
    muscle_group: str | None
    equipment: str | None
    created_at: datetime
    updated_at: datetime


# Routine template

class RoutineExerciseCreate(BaseModel):
    exercise_slug: str
    exercise_name: str
    target_sets: int = 3
    target_reps_min: int | None = None
    target_reps_max: int | None = None
    target_weight_kg: float | None = None
    rest_seconds: int | None = None
    notes: str | None = None

    @model_validator(mode="after")
    def _check_rep_range(self):
        lo, hi = self.target_reps_min, self.target_reps_max
        if lo is not None and hi is not None and lo > hi:
            raise ValueError("target_reps_min cannot exceed target_reps_max")
        return self


class RoutineExerciseUpdate(BaseModel):
    exercise_slug: str | None = None
    exercise_name: str | None = None
    target_sets: int | None = None
    target_reps_min: int | None = None
    target_reps_max: int | None = None
    target_weight_kg: float | None = None
    rest_seconds: int | None = None
    notes: str | None = None
    position: int | None = None


class RoutineExerciseOut(_OrmModel):
    id: uuid.UUID
    routine_day_id: uuid.UUID
    exercise_slug: str
    exercise_name: str
    target_sets: int
    target_reps_min: int | None
    target_reps_max: int | None
    target_weight_kg: float | None
    rest_seconds: int | None
    notes: str | None
    position: int
    created_at: datetime
    updated_at: datetime


class RoutineDayCreate(BaseModel):
    name: str
    notes: str | None = None


class RoutineDayUpdate(BaseModel):
    name: str | None = None
    notes: str | None = None
    position: int | None = None


class RoutineDayOut(_OrmModel):
    id: uuid.UUID
    routine_id: uuid.UUID
    name: str
    notes: str | None
    position: int
    created_at: datetime
    updated_at: datetime
    exercises: list[RoutineExerciseOut] = []


class RoutineCreate(BaseModel):
    name: str
    notes: str | None = None


class RoutineUpdate(BaseModel):
    name: str | None = None
    notes: str | None = None
    status: RoutineStatus | None = None


class RoutineOut(_OrmModel):
    id: uuid.UUID
    name: str
    notes: str | None
    status: RoutineStatus
    created_at: datetime
    updated_at: datetime
    days: list[RoutineDayOut] = []


# Logged work

class SessionSetCreate(BaseModel):
    set_number: int | None = None  # appended after the last one when omitted
    target_reps: int | None = None
    reps: int | None = None
    weight_kg: float | None = None
    rpe: float | None = None
    done: bool = False
    is_warmup: bool = False


class SessionSetUpdate(BaseModel):
    target_reps: int | None = None
    reps: int | None = None
    weight_kg: float | None = None
    rpe: float | None = None
    done: bool | None = None
    is_warmup: bool | None = None


class SessionSetOut(_OrmModel):
    id: uuid.UUID
    session_exercise_id: uuid.UUID
    set_number: int
    target_reps: int | None
    reps: int | None
    weight_kg: float | None
    rpe: float | None
    done: bool
    is_warmup: bool
    created_at: datetime
    updated_at: datetime

    @computed_field  # type: ignore[prop-decorator]
    @property
    def volume_kg(self) -> float:
        """Warmups and unperformed sets contribute nothing to tonnage."""
        if not self.done or self.is_warmup or not self.reps or not self.weight_kg:
            return 0.0
        return round(self.reps * self.weight_kg, 2)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def e1rm(self) -> float | None:
        if not self.done or self.is_warmup:
            return None
        return _epley_e1rm(self.weight_kg, self.reps)


class SessionExerciseCreate(BaseModel):
    exercise_slug: str
    exercise_name: str
    target_sets: int | None = None
    target_reps_min: int | None = None
    target_reps_max: int | None = None
    notes: str | None = None


class SessionExerciseUpdate(BaseModel):
    notes: str | None = None
    position: int | None = None


class SessionExerciseOut(_OrmModel):
    id: uuid.UUID
    session_id: uuid.UUID
    exercise_slug: str
    exercise_name: str
    target_sets: int | None
    target_reps_min: int | None
    target_reps_max: int | None
    notes: str | None
    position: int
    created_at: datetime
    updated_at: datetime
    sets: list[SessionSetOut] = []
    # filled by services.gym from the last time this slug was performed, so the
    # logging screen can prefill instead of making you remember.
    last_weight_kg: float | None = None
    last_reps: int | None = None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def working_sets(self) -> int:
        return sum(1 for s in self.sets if not s.is_warmup)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def completed_sets(self) -> int:
        return sum(1 for s in self.sets if s.done and not s.is_warmup)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def volume_kg(self) -> float:
        return round(sum(s.volume_kg for s in self.sets), 2)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def best_e1rm(self) -> float | None:
        values = [s.e1rm for s in self.sets if s.e1rm is not None]
        return max(values) if values else None


class WorkoutSessionCreate(BaseModel):
    routine_day_id: uuid.UUID | None = None  # omit for a freestyle session
    title: str | None = None  # defaults to the routine day's name server-side
    notes: str | None = None


class WorkoutSessionUpdate(BaseModel):
    title: str | None = None
    notes: str | None = None
    finished_at: datetime | None = None


class WorkoutSessionOut(_OrmModel):
    id: uuid.UUID
    workout_day_id: uuid.UUID
    routine_day_id: uuid.UUID | None
    title: str
    started_at: datetime
    finished_at: datetime | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
    exercises: list[SessionExerciseOut] = []

    @computed_field  # type: ignore[prop-decorator]
    @property
    def in_progress(self) -> bool:
        return self.finished_at is None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def duration_minutes(self) -> int | None:
        if self.finished_at is None:
            return None
        return max(0, int((self.finished_at - self.started_at).total_seconds() // 60))

    @computed_field  # type: ignore[prop-decorator]
    @property
    def volume_kg(self) -> float:
        return round(sum(e.volume_kg for e in self.exercises), 2)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def working_sets(self) -> int:
        return sum(e.working_sets for e in self.exercises)

    @computed_field  # type: ignore[prop-decorator]
    @property
    def completed_sets(self) -> int:
        return sum(e.completed_sets for e in self.exercises)


class WorkoutDayUpdate(BaseModel):
    status: GymDayStatus | None = None
    skip_reason: str | None = None
    protein_hit: bool | None = None
    bodyweight_kg: float | None = None
    notes: str | None = None

    @model_validator(mode="after")
    def _check_skip_reason(self):
        """Mirrors the ck_workout_days_skip_reason CHECK so a bad pairing comes
        back as a 422 rather than a 500 from Postgres. The router still has to
        clear a stored reason when status moves off `skipped` — that case isn't
        visible here, since the field simply won't be in the patch body."""
        if self.skip_reason and self.status and self.status != GymDayStatus.skipped:
            raise ValueError("skip_reason is only valid when status is 'skipped'")
        return self


class WorkoutDayOut(_OrmModel):
    id: uuid.UUID
    log_date: date
    status: GymDayStatus | None
    skip_reason: str | None
    protein_hit: bool
    bodyweight_kg: float | None
    notes: str | None
    created_at: datetime
    updated_at: datetime
    sessions: list[WorkoutSessionOut] = []

    @computed_field  # type: ignore[prop-decorator]
    @property
    def volume_kg(self) -> float:
        return round(sum(s.volume_kg for s in self.sessions), 2)


# Home-page / today convenience

class GymTodayOut(BaseModel):
    log_date: date
    day: WorkoutDayOut | None = None
    active_session: WorkoutSessionOut | None = None
    routine: RoutineOut | None = None  # the active program, if one exists
    suggested_day: RoutineDayOut | None = None  # next in the rotation
