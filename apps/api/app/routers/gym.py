import uuid
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.auth import require_user
from app.db import get_db
from app.models import (
    CustomExercise,
    GymDayStatus,
    Routine,
    RoutineDay,
    RoutineExercise,
    RoutineStatus,
    SessionExercise,
    SessionSet,
    WorkoutDay,
    WorkoutSession,
)
from app.schemas import (
    CustomExerciseCreate,
    CustomExerciseOut,
    GymTodayOut,
    RoutineCreate,
    RoutineDayCreate,
    RoutineDayOut,
    RoutineDayUpdate,
    RoutineExerciseCreate,
    RoutineExerciseOut,
    RoutineExerciseUpdate,
    RoutineOut,
    RoutineUpdate,
    SessionExerciseCreate,
    SessionExerciseOut,
    SessionExerciseUpdate,
    SessionSetCreate,
    SessionSetOut,
    SessionSetUpdate,
    WorkoutDayOut,
    WorkoutDayUpdate,
    WorkoutSessionCreate,
    WorkoutSessionOut,
    WorkoutSessionUpdate,
)
from app.services.gym import (
    active_routine,
    build_exercise_out,
    build_session_out,
    empty_sets,
    last_performance,
    next_routine_day,
    prescribe,
    slugify,
)
from app.utils import local_today

router = APIRouter(prefix="/gym", tags=["gym"], dependencies=[Depends(require_user)])

# Eager-load the session graph — a session screen reads every set, so lazy
# loading would fire one query per exercise.
SESSION_LOADED = selectinload(WorkoutSession.exercises).selectinload(
    SessionExercise.sets
)


# ---- helpers ----

def _routine_or_404(db: Session, routine_id: uuid.UUID) -> Routine:
    row = db.get(Routine, routine_id)
    if row is None:
        raise HTTPException(404, "Routine not found")
    return row


def _routine_day_or_404(db: Session, day_id: uuid.UUID) -> RoutineDay:
    row = db.get(RoutineDay, day_id)
    if row is None:
        raise HTTPException(404, "Routine day not found")
    return row


def _routine_exercise_or_404(db: Session, ex_id: uuid.UUID) -> RoutineExercise:
    row = db.get(RoutineExercise, ex_id)
    if row is None:
        raise HTTPException(404, "Routine exercise not found")
    return row


def _session_or_404(db: Session, session_id: uuid.UUID) -> WorkoutSession:
    row = db.scalar(
        select(WorkoutSession).where(WorkoutSession.id == session_id).options(SESSION_LOADED)
    )
    if row is None:
        raise HTTPException(404, "Session not found")
    return row


def _session_exercise_or_404(db: Session, ex_id: uuid.UUID) -> SessionExercise:
    row = db.scalar(
        select(SessionExercise)
        .where(SessionExercise.id == ex_id)
        .options(selectinload(SessionExercise.sets))
    )
    if row is None:
        raise HTTPException(404, "Session exercise not found")
    return row


def _set_or_404(db: Session, set_id: uuid.UUID) -> SessionSet:
    row = db.get(SessionSet, set_id)
    if row is None:
        raise HTTPException(404, "Set not found")
    return row


def _get_or_create_day(db: Session, d: date) -> WorkoutDay:
    """Days are created on demand — ticking protein on a rest day is enough of
    a reason for the row to exist."""
    stmt = (
        select(WorkoutDay)
        .where(WorkoutDay.log_date == d)
        .options(selectinload(WorkoutDay.sessions).options(SESSION_LOADED))
    )
    row = db.scalar(stmt)
    if row is None:
        row = WorkoutDay(log_date=d)
        db.add(row)
        try:
            db.commit()
        except IntegrityError:
            # A concurrent request created this date first; use theirs.
            db.rollback()
            row = db.scalar(stmt)
        else:
            db.refresh(row)
    return row


def _day_out(db: Session, day: WorkoutDay) -> WorkoutDayOut:
    """No prefill hints here. `last_weight_kg` is an affordance for the logging
    screen (which reads a single session), and filling it per session would
    cost one extra query each across a whole history listing."""
    return WorkoutDayOut.model_validate(day)


# ---- today ----

@router.get("/today", response_model=GymTodayOut)
def get_today(db: Session = Depends(get_db)):
    today = local_today()
    day = _get_or_create_day(db, today)
    routine = active_routine(db)
    active = next((s for s in day.sessions if s.finished_at is None), None)

    return GymTodayOut(
        log_date=today,
        day=_day_out(db, day),
        active_session=build_session_out(db, active) if active else None,
        routine=RoutineOut.model_validate(routine) if routine else None,
        suggested_day=(
            RoutineDayOut.model_validate(next_routine_day(db, routine))
            if routine and next_routine_day(db, routine)
            else None
        ),
    )


# ---- days ----

@router.get("/days", response_model=list[WorkoutDayOut])
def list_days(
    start: date | None = None,
    end: date | None = None,
    db: Session = Depends(get_db),
):
    """Existing rows only — browsing history must not create empty days."""
    stmt = select(WorkoutDay).options(
        selectinload(WorkoutDay.sessions).options(SESSION_LOADED)
    )
    if start:
        stmt = stmt.where(WorkoutDay.log_date >= start)
    if end:
        stmt = stmt.where(WorkoutDay.log_date <= end)
    days = db.scalars(stmt.order_by(WorkoutDay.log_date.desc())).all()
    return [_day_out(db, d) for d in days]


@router.get("/days/{log_date}", response_model=WorkoutDayOut)
def get_day(log_date: date, db: Session = Depends(get_db)):
    return _day_out(db, _get_or_create_day(db, log_date))


@router.patch("/days/{log_date}", response_model=WorkoutDayOut)
def update_day(log_date: date, body: WorkoutDayUpdate, db: Session = Depends(get_db)):
    day = _get_or_create_day(db, log_date)
    updates = body.model_dump(exclude_unset=True)

    # A stored reason outlives the skip unless we clear it here, and the DB
    # CHECK would then reject the write. The schema validator can't catch this:
    # a patch of {"status": "trained"} simply has no skip_reason field.
    if (
        "status" in updates
        and updates["status"] != GymDayStatus.skipped
        and "skip_reason" not in updates
    ):
        updates["skip_reason"] = None

    for field, value in updates.items():
        setattr(day, field, value)
    db.commit()
    db.refresh(day)
    return _day_out(db, day)


# ---- routines ----

@router.post("/routines", response_model=RoutineOut, status_code=201)
def create_routine(body: RoutineCreate, db: Session = Depends(get_db)):
    if active_routine(db) is not None:
        raise HTTPException(409, "An active routine already exists")
    routine = Routine(**body.model_dump())
    db.add(routine)
    db.commit()
    db.refresh(routine)
    return routine


@router.get("/routines", response_model=list[RoutineOut])
def list_routines(db: Session = Depends(get_db)):
    return db.scalars(
        select(Routine)
        .options(selectinload(Routine.days).selectinload(RoutineDay.exercises))
        .order_by(Routine.status, Routine.created_at.desc())
    ).all()


@router.get("/routines/{routine_id}", response_model=RoutineOut)
def get_routine(routine_id: uuid.UUID, db: Session = Depends(get_db)):
    return _routine_or_404(db, routine_id)


@router.patch("/routines/{routine_id}", response_model=RoutineOut)
def update_routine(
    routine_id: uuid.UUID, body: RoutineUpdate, db: Session = Depends(get_db)
):
    routine = _routine_or_404(db, routine_id)
    updates = body.model_dump(exclude_unset=True)
    if (
        updates.get("status") == RoutineStatus.active
        and routine.status != RoutineStatus.active
    ):
        other = active_routine(db)
        if other is not None and other.id != routine.id:
            raise HTTPException(409, "An active routine already exists")
    for field, value in updates.items():
        setattr(routine, field, value)
    db.commit()
    db.refresh(routine)
    return routine


@router.delete("/routines/{routine_id}", status_code=204)
def delete_routine(routine_id: uuid.UUID, db: Session = Depends(get_db)):
    """Logged sessions survive — their routine_day_id is ON DELETE SET NULL."""
    db.delete(_routine_or_404(db, routine_id))
    db.commit()


# ---- routine days ----

@router.post(
    "/routines/{routine_id}/days", response_model=RoutineDayOut, status_code=201
)
def create_routine_day(
    routine_id: uuid.UUID, body: RoutineDayCreate, db: Session = Depends(get_db)
):
    _routine_or_404(db, routine_id)
    max_pos = db.scalar(
        select(func.coalesce(func.max(RoutineDay.position), -1)).where(
            RoutineDay.routine_id == routine_id
        )
    )
    day = RoutineDay(routine_id=routine_id, position=max_pos + 1, **body.model_dump())
    db.add(day)
    db.commit()
    db.refresh(day)
    return day


@router.patch("/routine-days/{day_id}", response_model=RoutineDayOut)
def update_routine_day(
    day_id: uuid.UUID, body: RoutineDayUpdate, db: Session = Depends(get_db)
):
    day = _routine_day_or_404(db, day_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(day, field, value)
    db.commit()
    db.refresh(day)
    return day


@router.delete("/routine-days/{day_id}", status_code=204)
def delete_routine_day(day_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_routine_day_or_404(db, day_id))
    db.commit()


# ---- routine exercises ----

@router.post(
    "/routine-days/{day_id}/exercises",
    response_model=RoutineExerciseOut,
    status_code=201,
)
def create_routine_exercise(
    day_id: uuid.UUID, body: RoutineExerciseCreate, db: Session = Depends(get_db)
):
    _routine_day_or_404(db, day_id)
    max_pos = db.scalar(
        select(func.coalesce(func.max(RoutineExercise.position), -1)).where(
            RoutineExercise.routine_day_id == day_id
        )
    )
    ex = RoutineExercise(
        routine_day_id=day_id, position=max_pos + 1, **body.model_dump()
    )
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return ex


@router.patch("/routine-exercises/{ex_id}", response_model=RoutineExerciseOut)
def update_routine_exercise(
    ex_id: uuid.UUID, body: RoutineExerciseUpdate, db: Session = Depends(get_db)
):
    ex = _routine_exercise_or_404(db, ex_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(ex, field, value)
    db.commit()
    db.refresh(ex)
    return ex


@router.delete("/routine-exercises/{ex_id}", status_code=204)
def delete_routine_exercise(ex_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_routine_exercise_or_404(db, ex_id))
    db.commit()


# ---- custom exercises ----

@router.get("/exercises/custom", response_model=list[CustomExerciseOut])
def list_custom_exercises(db: Session = Depends(get_db)):
    return db.scalars(select(CustomExercise).order_by(CustomExercise.name)).all()


@router.post("/exercises/custom", response_model=CustomExerciseOut, status_code=201)
def create_custom_exercise(
    body: CustomExerciseCreate, db: Session = Depends(get_db)
):
    slug = body.slug or slugify(body.name)
    if not slug:
        raise HTTPException(422, "Could not derive a slug from that name")
    if db.scalar(select(CustomExercise).where(CustomExercise.slug == slug)):
        raise HTTPException(409, f"An exercise with slug '{slug}' already exists")
    ex = CustomExercise(**{**body.model_dump(), "slug": slug})
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return ex


@router.delete("/exercises/custom/{ex_id}", status_code=204)
def delete_custom_exercise(ex_id: uuid.UUID, db: Session = Depends(get_db)):
    """Only removes it from the picker — logged sets keep their own slug and
    name, so history is untouched."""
    row = db.get(CustomExercise, ex_id)
    if row is None:
        raise HTTPException(404, "Custom exercise not found")
    db.delete(row)
    db.commit()


# ---- sessions ----

@router.post("/sessions", response_model=WorkoutSessionOut, status_code=201)
def start_session(body: WorkoutSessionCreate, db: Session = Depends(get_db)):
    today = local_today()
    day = _get_or_create_day(db, today)

    if any(s.finished_at is None for s in day.sessions):
        raise HTTPException(409, "A session is already in progress today")

    routine_day = (
        _routine_day_or_404(db, body.routine_day_id) if body.routine_day_id else None
    )
    exercises: list[SessionExercise] = []
    if routine_day:
        # Open the planned sets on the weights you last used. No session to
        # exclude — this one doesn't exist yet.
        history = last_performance(
            db, {rx.exercise_slug for rx in routine_day.exercises}
        )
        exercises = prescribe(
            routine_day, {slug: w for slug, (w, _) in history.items()}
        )

    session = WorkoutSession(
        workout_day_id=day.id,
        routine_day_id=routine_day.id if routine_day else None,
        title=body.title or (routine_day.name if routine_day else "Freestyle"),
        notes=body.notes,
        exercises=exercises,
    )
    db.add(session)

    # Training marks the day. Clear any skip reason first or the CHECK rejects
    # the row — you can start a session on a day you'd written off.
    day.status = GymDayStatus.trained
    day.skip_reason = None

    db.commit()
    db.refresh(session)
    return build_session_out(db, _session_or_404(db, session.id))


@router.get("/sessions", response_model=list[WorkoutSessionOut])
def list_sessions(
    limit: int = Query(20, ge=1, le=200), db: Session = Depends(get_db)
):
    # History listing — see _day_out on why prefill hints are skipped.
    return db.scalars(
        select(WorkoutSession)
        .options(SESSION_LOADED)
        .order_by(WorkoutSession.started_at.desc())
        .limit(limit)
    ).all()


@router.get("/sessions/{session_id}", response_model=WorkoutSessionOut)
def get_session(session_id: uuid.UUID, db: Session = Depends(get_db)):
    return build_session_out(db, _session_or_404(db, session_id))


@router.patch("/sessions/{session_id}", response_model=WorkoutSessionOut)
def update_session(
    session_id: uuid.UUID, body: WorkoutSessionUpdate, db: Session = Depends(get_db)
):
    session = _session_or_404(db, session_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(session, field, value)
    db.commit()
    db.refresh(session)
    return build_session_out(db, session)


@router.post("/sessions/{session_id}/finish", response_model=WorkoutSessionOut)
def finish_session(session_id: uuid.UUID, db: Session = Depends(get_db)):
    session = _session_or_404(db, session_id)
    if session.finished_at is None:
        session.finished_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(session)
    return build_session_out(db, session)


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: uuid.UUID, db: Session = Depends(get_db)):
    session = _session_or_404(db, session_id)
    day = db.get(WorkoutDay, session.workout_day_id)
    db.delete(session)
    db.flush()
    # Deleting the only session un-trains the day rather than leaving it
    # claiming a workout that no longer exists.
    if day is not None and not db.scalar(
        select(func.count())
        .select_from(WorkoutSession)
        .where(WorkoutSession.workout_day_id == day.id)
    ):
        day.status = None
    db.commit()


# ---- session exercises ----

@router.post(
    "/sessions/{session_id}/exercises",
    response_model=SessionExerciseOut,
    status_code=201,
)
def add_session_exercise(
    session_id: uuid.UUID, body: SessionExerciseCreate, db: Session = Depends(get_db)
):
    _session_or_404(db, session_id)
    max_pos = db.scalar(
        select(func.coalesce(func.max(SessionExercise.position), -1)).where(
            SessionExercise.session_id == session_id
        )
    )
    target_sets = body.target_sets or 3
    ex = SessionExercise(
        session_id=session_id,
        position=max_pos + 1,
        **{**body.model_dump(), "target_sets": target_sets},
    )
    # Prefill the blank rows so an ad-hoc exercise starts where you left off.
    # Deliberately *not* excluding this session: adding a second block of an
    # exercise you're already doing today should inherit today's weight. The
    # `last_weight_kg` hint keeps its own exclusion — that one has to mean
    # "last time", not "what you just typed".
    weight, _ = last_performance(db, {body.exercise_slug}).get(
        body.exercise_slug, (None, None)
    )
    ex.sets = empty_sets(
        target_sets,
        target_reps=body.target_reps_min or body.target_reps_max,
        weight=weight,
    )
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return build_exercise_out(db, ex)


@router.patch("/session-exercises/{ex_id}", response_model=SessionExerciseOut)
def update_session_exercise(
    ex_id: uuid.UUID, body: SessionExerciseUpdate, db: Session = Depends(get_db)
):
    ex = _session_exercise_or_404(db, ex_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(ex, field, value)
    db.commit()
    db.refresh(ex)
    return build_exercise_out(db, ex)


@router.delete("/session-exercises/{ex_id}", status_code=204)
def delete_session_exercise(ex_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_session_exercise_or_404(db, ex_id))
    db.commit()


# ---- sets ----

@router.post("/session-exercises/{ex_id}/sets", response_model=SessionSetOut, status_code=201)
def add_set(ex_id: uuid.UUID, body: SessionSetCreate, db: Session = Depends(get_db)):
    _session_exercise_or_404(db, ex_id)
    number = body.set_number
    if number is None:
        max_n = db.scalar(
            select(func.coalesce(func.max(SessionSet.set_number), 0)).where(
                SessionSet.session_exercise_id == ex_id
            )
        )
        number = max_n + 1
    row = SessionSet(
        session_exercise_id=ex_id,
        **{**body.model_dump(), "set_number": number},
    )
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, f"Set {number} already exists for this exercise")
    db.refresh(row)
    return row


@router.patch("/sets/{set_id}", response_model=SessionSetOut)
def update_set(set_id: uuid.UUID, body: SessionSetUpdate, db: Session = Depends(get_db)):
    """The hot path — tapping through sets mid-workout.

    No row lock needed despite the concurrency: each set is its own row and
    nothing aggregate is stored (volume and e1RM are derived at read time), so
    overlapping writes to different sets can't clobber a shared field the way
    the 75 Hard day row could.
    """
    row = _set_or_404(db, set_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/sets/{set_id}", status_code=204)
def delete_set(set_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_set_or_404(db, set_id))
    db.commit()
