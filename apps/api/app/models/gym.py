import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models import Base, GymDayStatus, RoutineStatus

# ---- Template: the program you follow (changes rarely) ----


class Routine(Base):
    """A training program, e.g. "PPL". Only one is `active` at a time."""

    __tablename__ = "routines"
    __table_args__ = (
        # At most one active routine (partial unique index — see the migration),
        # so "today's routine day" is never ambiguous.
        Index(
            "uq_routines_single_active",
            "status",
            unique=True,
            postgresql_where=text("status = 'active'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    name: Mapped[str] = mapped_column(nullable=False)
    notes: Mapped[str | None]
    status: Mapped[RoutineStatus] = mapped_column(
        Enum(RoutineStatus, name="routine_status"),
        nullable=False,
        server_default=RoutineStatus.active.value,
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    days: Mapped[list["RoutineDay"]] = relationship(
        back_populates="routine",
        cascade="all, delete-orphan",
        order_by="RoutineDay.position",
    )


class RoutineDay(Base):
    """A day in the rotation, e.g. "Day A · Push". Deliberately not tied to a
    weekday — the rotation advances when you train, not when the week does."""

    __tablename__ = "routine_days"
    __table_args__ = (Index("idx_routine_days_routine", "routine_id"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    routine_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("routines.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(nullable=False)
    notes: Mapped[str | None]
    position: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    routine: Mapped["Routine"] = relationship(back_populates="days")
    exercises: Mapped[list["RoutineExercise"]] = relationship(
        back_populates="routine_day",
        cascade="all, delete-orphan",
        order_by="RoutineExercise.position",
    )


class RoutineExercise(Base):
    """Prescribed work for one exercise on a routine day.

    `exercise_slug`/`exercise_name` mirror LeadAction.target_slug/target_title:
    the curated catalog lives in web content, so the API stores only the id and
    a resolved name and never needs to know the catalog.
    """

    __tablename__ = "routine_exercises"
    __table_args__ = (Index("idx_routine_exercises_day", "routine_day_id"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    routine_day_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("routine_days.id", ondelete="CASCADE"),
        nullable=False,
    )
    exercise_slug: Mapped[str] = mapped_column(nullable=False)
    exercise_name: Mapped[str] = mapped_column(nullable=False)
    target_sets: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("3")
    )
    target_reps_min: Mapped[int | None]
    target_reps_max: Mapped[int | None]
    target_weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    rest_seconds: Mapped[int | None]
    notes: Mapped[str | None]
    position: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    routine_day: Mapped["RoutineDay"] = relationship(back_populates="exercises")


class CustomExercise(Base):
    """An exercise you added on top of the curated catalog. Only the picker
    reads this — logged rows carry their own slug and name."""

    __tablename__ = "custom_exercises"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    slug: Mapped[str] = mapped_column(nullable=False, unique=True)
    name: Mapped[str] = mapped_column(nullable=False)
    muscle_group: Mapped[str | None]
    equipment: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )


# ---- Log: what actually happened (append-only history) ----


class WorkoutDay(Base):
    """One row per calendar date, including days you did not train — this is
    what makes protein, bodyweight and skip-with-reason queryable.

    `status` is nullable on purpose: NULL means "not classified yet" (the row
    may exist only because protein was ticked), so skip rate counts `skipped`
    against `trained` and ignores the rest.
    """

    __tablename__ = "workout_days"
    __table_args__ = (
        UniqueConstraint("log_date", name="uq_workout_days_date"),
        # A reason only means something on a skipped day. Writers MUST clear
        # skip_reason when moving status off `skipped` or this rejects the row.
        CheckConstraint(
            "skip_reason IS NULL OR status = 'skipped'",
            name="ck_workout_days_skip_reason",
        ),
        Index("idx_workout_days_date", "log_date"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    log_date: Mapped[date] = mapped_column(nullable=False)
    status: Mapped[GymDayStatus | None] = mapped_column(
        Enum(GymDayStatus, name="gym_day_status")
    )
    skip_reason: Mapped[str | None]
    protein_hit: Mapped[bool] = mapped_column(
        nullable=False, server_default=text("false")
    )
    bodyweight_kg: Mapped[Decimal | None] = mapped_column(Numeric(5, 2))
    notes: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    sessions: Mapped[list["WorkoutSession"]] = relationship(
        back_populates="workout_day",
        cascade="all, delete-orphan",
        order_by="WorkoutSession.started_at",
    )


class WorkoutSession(Base):
    """One training session. `routine_day_id` is nullable so a freestyle
    session (no plan) is valid, and SET NULL so deleting a routine day leaves
    its history intact."""

    __tablename__ = "workout_sessions"
    __table_args__ = (Index("idx_workout_sessions_day", "workout_day_id"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    workout_day_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workout_days.id", ondelete="CASCADE"),
        nullable=False,
    )
    routine_day_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("routine_days.id", ondelete="SET NULL")
    )
    title: Mapped[str] = mapped_column(nullable=False)
    started_at: Mapped[datetime] = mapped_column(
        nullable=False, server_default=func.now()
    )
    finished_at: Mapped[datetime | None]
    notes: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    workout_day: Mapped["WorkoutDay"] = relationship(back_populates="sessions")
    exercises: Mapped[list["SessionExercise"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="SessionExercise.position",
    )


class SessionExercise(Base):
    """One exercise as performed in a session. Targets are copied in at session
    start rather than referenced, so editing the routine later never rewrites
    what you already lifted."""

    __tablename__ = "session_exercises"
    __table_args__ = (
        Index("idx_session_exercises_session", "session_id"),
        # Drives per-exercise progression ("every bench set I've ever done").
        Index("idx_session_exercises_slug", "exercise_slug"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workout_sessions.id", ondelete="CASCADE"),
        nullable=False,
    )
    exercise_slug: Mapped[str] = mapped_column(nullable=False)
    exercise_name: Mapped[str] = mapped_column(nullable=False)
    target_sets: Mapped[int | None]
    target_reps_min: Mapped[int | None]
    target_reps_max: Mapped[int | None]
    notes: Mapped[str | None]
    position: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    session: Mapped["WorkoutSession"] = relationship(back_populates="exercises")
    sets: Mapped[list["SessionSet"]] = relationship(
        back_populates="session_exercise",
        cascade="all, delete-orphan",
        order_by="SessionSet.set_number",
    )


class SessionSet(Base):
    """A single set. `reps`/`weight_kg` stay NULL until it is actually
    performed; `is_warmup` keeps warmups out of volume and PR math without
    deleting them."""

    __tablename__ = "session_sets"
    __table_args__ = (
        UniqueConstraint(
            "session_exercise_id", "set_number", name="uq_session_sets_number"
        ),
        Index("idx_session_sets_exercise", "session_exercise_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    session_exercise_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("session_exercises.id", ondelete="CASCADE"),
        nullable=False,
    )
    set_number: Mapped[int] = mapped_column(Integer, nullable=False)
    target_reps: Mapped[int | None]
    reps: Mapped[int | None]
    weight_kg: Mapped[Decimal | None] = mapped_column(Numeric(6, 2))
    rpe: Mapped[Decimal | None] = mapped_column(Numeric(3, 1))
    done: Mapped[bool] = mapped_column(nullable=False, server_default=text("false"))
    is_warmup: Mapped[bool] = mapped_column(
        nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    session_exercise: Mapped["SessionExercise"] = relationship(back_populates="sets")
