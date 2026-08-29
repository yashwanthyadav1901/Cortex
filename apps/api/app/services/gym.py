"""Read-time derivations and session assembly for the gym tracker.

Volume, e1RM and set counts are computed by the schemas from data already on
the response (see schemas._epley_e1rm), so nothing aggregate is stored. What
lives here is the work that needs its own queries: the "what did I lift last
time" prefill, where the routine rotation has got to, and turning a routine
day's prescription into an actual session.
"""

import re
import unicodedata
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Routine,
    RoutineDay,
    RoutineStatus,
    SessionExercise,
    SessionSet,
    WorkoutDay,
    WorkoutSession,
)
from app.schemas import SessionExerciseOut, WorkoutSessionOut


def slugify(name: str) -> str:
    """Stable id for a custom exercise: "Incline DB Press" -> "incline-db-press"."""
    ascii_name = (
        unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    )
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-")


def active_routine(db: Session) -> Routine | None:
    return db.scalar(
        select(Routine)
        .where(Routine.status == RoutineStatus.active)
        .options(selectinload(Routine.days).selectinload(RoutineDay.exercises))
    )


def next_routine_day(db: Session, routine: Routine) -> RoutineDay | None:
    """Where the rotation has got to: the day after the last one trained.

    The rotation advances per session, not per calendar day, so a missed
    Tuesday doesn't make you skip legs. Falls back to the first day when
    nothing has been logged against this routine yet.
    """
    days = sorted(routine.days, key=lambda d: d.position)
    if not days:
        return None

    day_ids = [d.id for d in days]
    last_id = db.scalar(
        select(WorkoutSession.routine_day_id)
        .join(WorkoutDay, WorkoutSession.workout_day_id == WorkoutDay.id)
        .where(WorkoutSession.routine_day_id.in_(day_ids))
        .order_by(WorkoutDay.log_date.desc(), WorkoutSession.started_at.desc())
        .limit(1)
    )
    if last_id is None:
        return days[0]

    last_index = next(i for i, d in enumerate(days) if d.id == last_id)
    return days[(last_index + 1) % len(days)]


def last_performance(
    db: Session, slugs: set[str], *, exclude_session_id: uuid.UUID | None = None
) -> dict[str, tuple[float | None, int | None]]:
    """Most recent completed working set for each slug -> (weight_kg, reps).

    `exclude_session_id` keeps the session you're currently logging out of its
    own prefill — otherwise the first set you enter becomes the suggestion for
    the rest, and the screen stops telling you what you did *last* time.
    """
    if not slugs:
        return {}

    rows = db.execute(
        select(
            SessionExercise.exercise_slug,
            SessionSet.weight_kg,
            SessionSet.reps,
        )
        .join(SessionSet, SessionSet.session_exercise_id == SessionExercise.id)
        .join(WorkoutSession, SessionExercise.session_id == WorkoutSession.id)
        .join(WorkoutDay, WorkoutSession.workout_day_id == WorkoutDay.id)
        .where(
            SessionExercise.exercise_slug.in_(slugs),
            SessionSet.done.is_(True),
            SessionSet.is_warmup.is_(False),
            SessionSet.weight_kg.is_not(None),
            *(
                [SessionExercise.session_id != exclude_session_id]
                if exclude_session_id
                else []
            ),
        )
        # DISTINCT ON keeps only the first row per slug under this ordering,
        # i.e. the heaviest set of the most recent day it was trained.
        .distinct(SessionExercise.exercise_slug)
        .order_by(
            SessionExercise.exercise_slug,
            WorkoutDay.log_date.desc(),
            WorkoutSession.started_at.desc(),
            SessionSet.weight_kg.desc(),
        )
    ).all()

    return {
        slug: (float(weight) if weight is not None else None, reps)
        for slug, weight, reps in rows
    }


def build_session_out(db: Session, session: WorkoutSession) -> WorkoutSessionOut:
    """A session with each exercise carrying last session's numbers."""
    out = WorkoutSessionOut.model_validate(session)
    prefill = last_performance(
        db,
        {e.exercise_slug for e in out.exercises},
        exclude_session_id=session.id,
    )
    for ex in out.exercises:
        weight, reps = prefill.get(ex.exercise_slug, (None, None))
        ex.last_weight_kg = weight
        ex.last_reps = reps
    return out


def build_exercise_out(db: Session, exercise: SessionExercise) -> SessionExerciseOut:
    out = SessionExerciseOut.model_validate(exercise)
    weight, reps = last_performance(
        db, {out.exercise_slug}, exclude_session_id=exercise.session_id
    ).get(out.exercise_slug, (None, None))
    out.last_weight_kg = weight
    out.last_reps = reps
    return out


def empty_sets(count: int, *, target_reps: int | None, weight: float | None) -> list[SessionSet]:
    """The blank rows you tick off during the session. `done` stays False, so
    they contribute nothing to volume until actually performed."""
    return [
        SessionSet(set_number=n, target_reps=target_reps, weight_kg=weight)
        for n in range(1, max(1, count) + 1)
    ]


def prescribe(
    day: RoutineDay, prefill: dict[str, float | None] | None = None
) -> list[SessionExercise]:
    """Snapshot a routine day into session rows.

    Targets are *copied*, never referenced: editing the routine next month
    must not rewrite what today's session said you were meant to do.

    `prefill` maps slug -> the weight you last used, and fills the blank sets
    wherever the routine didn't prescribe an explicit load. Without it a
    planned session would open with empty weight fields while an ad-hoc
    exercise prefills — the same tap producing different amounts of typing.
    Any explicit `target_weight_kg` still wins: that's a deliberate
    prescription, not a guess from history.
    """
    prefill = prefill or {}
    return [
        SessionExercise(
            exercise_slug=rx.exercise_slug,
            exercise_name=rx.exercise_name,
            target_sets=rx.target_sets,
            target_reps_min=rx.target_reps_min,
            target_reps_max=rx.target_reps_max,
            notes=rx.notes,
            position=rx.position,
            sets=empty_sets(
                rx.target_sets,
                target_reps=rx.target_reps_min or rx.target_reps_max,
                weight=(
                    float(rx.target_weight_kg)
                    if rx.target_weight_kg
                    else prefill.get(rx.exercise_slug)
                ),
            ),
        )
        for rx in sorted(day.exercises, key=lambda e: e.position)
    ]
