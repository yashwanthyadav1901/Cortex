"""Read-time derivations for the 12 Week Year feature.

Weekly execution score and daily MIT status are computed live (never stored)
because they depend on topic/project progress and todo state that change
elsewhere in the app.
"""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Cycle,
    DailyEntry,
    LeadAction,
    LeadActionKind,
    Project,
    ProjectStatus,
    Todo,
    TodoStatus,
    Topic,
    TopicStatus,
    Week,
)
from app.schemas import DailyEntryOut, LeadActionOut, WeekOut

WEEKS_PER_CYCLE = 12


def create_cycle_weeks(cycle_id) -> list[Week]:
    """The 12 empty week rows inserted eagerly when a cycle is created."""
    return [
        Week(cycle_id=cycle_id, week_number=n)
        for n in range(1, WEEKS_PER_CYCLE + 1)
    ]


def current_week_number(cycle: Cycle, today: date) -> int:
    """1..12 — which week of the cycle `today` falls in (clamped)."""
    delta = (today - cycle.start_date).days
    return max(1, min(WEEKS_PER_CYCLE, delta // 7 + 1))


def resolve_and_score(db: Session, week: Week) -> WeekOut:
    """Assemble a WeekOut with each lead action's live done-state and the
    execution score (completed / planned)."""
    actions = list(
        db.scalars(
            select(LeadAction)
            .where(LeadAction.week_id == week.id)
            .order_by(LeadAction.position)
        ).all()
    )

    topic_slugs = {
        a.target_slug
        for a in actions
        if a.kind == LeadActionKind.topic and a.target_slug
    }
    project_titles = {
        a.target_title
        for a in actions
        if a.kind == LeadActionKind.project and a.target_title
    }

    done_topics: set[str] = set()
    if topic_slugs:
        done_topics = set(
            db.scalars(
                select(Topic.slug).where(
                    Topic.slug.in_(topic_slugs), Topic.status == TopicStatus.done
                )
            ).all()
        )

    done_projects: set[str] = set()
    if project_titles:
        done_projects = set(
            db.scalars(
                select(Project.title).where(
                    Project.title.in_(project_titles),
                    Project.status == ProjectStatus.done,
                )
            ).all()
        )

    out_actions: list[LeadActionOut] = []
    completed = 0
    for a in actions:
        if a.kind == LeadActionKind.topic:
            is_done = a.target_slug in done_topics
        elif a.kind == LeadActionKind.project:
            is_done = a.target_title in done_projects
        else:
            is_done = a.done
        completed += int(is_done)
        item = LeadActionOut.model_validate(a)
        item.is_done = is_done
        out_actions.append(item)

    planned = len(out_actions)
    score = (completed / planned) if planned else None
    on_track = score is not None and score >= 0.85

    out = WeekOut.model_validate(week)
    out.lead_actions = out_actions
    out.completed = completed
    out.planned = planned
    out.score = score
    out.on_track = on_track
    return out


def single_lead_action_out(db: Session, la: LeadAction) -> LeadActionOut:
    """LeadActionOut for one action with its live done-state (for create/patch)."""
    if la.kind == LeadActionKind.topic:
        is_done = (
            la.target_slug is not None
            and db.scalar(
                select(Topic.slug).where(
                    Topic.slug == la.target_slug, Topic.status == TopicStatus.done
                )
            )
            is not None
        )
    elif la.kind == LeadActionKind.project:
        is_done = (
            la.target_title is not None
            and db.scalar(
                select(Project.title).where(
                    Project.title == la.target_title,
                    Project.status == ProjectStatus.done,
                )
            )
            is not None
        )
    else:
        is_done = la.done
    out = LeadActionOut.model_validate(la)
    out.is_done = is_done
    return out


def daily_mit_status(db: Session, entry_date: date) -> tuple[int, int, bool]:
    """MIT = todos flagged for this day (focus_date). Done when every one is done."""
    todos = list(
        db.scalars(select(Todo).where(Todo.focus_date == entry_date)).all()
    )
    total = len(todos)
    completed = sum(1 for t in todos if t.status == TodoStatus.done)
    return total, completed, total > 0 and completed == total


def build_daily_out(db: Session, entry: DailyEntry) -> DailyEntryOut:
    total, completed, done = daily_mit_status(db, entry.entry_date)
    out = DailyEntryOut.model_validate(entry)
    out.mit_total = total
    out.mit_completed = completed
    out.mit_done = done
    return out
