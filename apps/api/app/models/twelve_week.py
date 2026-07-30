import uuid
from datetime import date, datetime

from sqlalchemy import Enum, ForeignKey, Index, Integer, UniqueConstraint, func, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models import Base, CycleStatus, GoalStatus, LeadActionKind


class Cycle(Base):
    """A 12-week planning period. Only one is `active` at a time."""

    __tablename__ = "cycles"
    __table_args__ = (
        # At most one active cycle (partial unique index — created in the migration).
        Index(
            "uq_cycles_single_active",
            "status",
            unique=True,
            postgresql_where=text("status = 'active'"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    identity_statement: Mapped[str | None]
    vision: Mapped[str | None]
    start_date: Mapped[date] = mapped_column(nullable=False)
    status: Mapped[CycleStatus] = mapped_column(
        Enum(CycleStatus, name="cycle_status"),
        nullable=False,
        server_default=CycleStatus.active.value,
    )
    # 12-week review (end of cycle) — kept inline; it is a 1:1 artifact.
    review_reflection: Mapped[str | None]
    overall_lessons: Mapped[str | None]
    became_identity: Mapped[bool] = mapped_column(
        nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    goals: Mapped[list["Goal"]] = relationship(
        back_populates="cycle",
        cascade="all, delete-orphan",
        order_by="Goal.position",
    )
    weeks: Mapped[list["Week"]] = relationship(
        back_populates="cycle",
        cascade="all, delete-orphan",
        order_by="Week.week_number",
    )


class Goal(Base):
    """One of the 1–3 outcome goals for a cycle (free-text)."""

    __tablename__ = "goals"
    __table_args__ = (Index("idx_goals_cycle", "cycle_id"),)

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    cycle_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cycles.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(nullable=False)
    why_it_matters: Mapped[str | None]
    success_looks_like: Mapped[str | None]
    deadline: Mapped[date | None]
    status: Mapped[GoalStatus] = mapped_column(
        Enum(GoalStatus, name="goal_status"),
        nullable=False,
        server_default=GoalStatus.on_track.value,
    )
    position: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    cycle: Mapped["Cycle"] = relationship(back_populates="goals")


class Week(Base):
    """One of the 12 weeks of a cycle. Carries both planning and review."""

    __tablename__ = "weeks"
    __table_args__ = (
        UniqueConstraint("cycle_id", "week_number", name="uq_weeks_cycle_number"),
        Index("idx_weeks_cycle", "cycle_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    cycle_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cycles.id", ondelete="CASCADE"),
        nullable=False,
    )
    week_number: Mapped[int] = mapped_column(Integer, nullable=False)
    objectives: Mapped[str | None]
    # review half
    what_worked: Mapped[str | None]
    to_improve: Mapped[str | None]
    biggest_lesson: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    cycle: Mapped["Cycle"] = relationship(back_populates="weeks")
    lead_actions: Mapped[list["LeadAction"]] = relationship(
        back_populates="week",
        cascade="all, delete-orphan",
        order_by="LeadAction.position",
    )


class LeadAction(Base):
    """A checkable weekly tactic. Freeform (manual), or a roadmap topic /
    project whose completion is derived from existing progress tracking."""

    __tablename__ = "lead_actions"
    __table_args__ = (
        Index("idx_lead_actions_week", "week_id"),
        Index("idx_lead_actions_goal", "goal_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    week_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("weeks.id", ondelete="CASCADE"),
        nullable=False,
    )
    goal_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("goals.id", ondelete="SET NULL")
    )
    kind: Mapped[LeadActionKind] = mapped_column(
        Enum(LeadActionKind, name="lead_action_kind"),
        nullable=False,
        server_default=LeadActionKind.freeform.value,
    )
    title: Mapped[str] = mapped_column(nullable=False)
    done: Mapped[bool] = mapped_column(nullable=False, server_default=text("false"))
    target_slug: Mapped[str | None]  # topic slug or content project slug
    target_title: Mapped[str | None]  # resolved project title (the DB match key)
    position: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    week: Mapped["Week"] = relationship(back_populates="lead_actions")


class DailyEntry(Base):
    """A day's journal — morning intention + evening reflection."""

    __tablename__ = "daily_entries"
    __table_args__ = (
        UniqueConstraint("entry_date", name="uq_daily_entries_date"),
        Index("idx_daily_entries_cycle", "cycle_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()")
    )
    cycle_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("cycles.id", ondelete="CASCADE"),
        nullable=False,
    )
    entry_date: Mapped[date] = mapped_column(nullable=False)
    # morning
    why_today_matters: Mapped[str | None]
    win_if: Mapped[str | None]
    obstacles_expected: Mapped[str | None]
    # evening
    wins: Mapped[str | None]
    what_slowed_me: Mapped[str | None]
    improve_tomorrow: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )
