import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth import require_user
from app.db import get_db
from app.models import Cycle, CycleStatus, DailyEntry, Goal, LeadAction, Week
from app.schemas import (
    CurrentOut,
    CycleCreate,
    CycleOut,
    CycleUpdate,
    DailyEntryOut,
    DailyEntryUpdate,
    GoalCreate,
    GoalOut,
    GoalUpdate,
    LeadActionCreate,
    LeadActionOut,
    LeadActionUpdate,
    WeekOut,
    WeekUpdate,
)
from app.services.twelve_week import (
    build_daily_out,
    create_cycle_weeks,
    current_week_number,
    resolve_and_score,
    single_lead_action_out,
    WEEKS_PER_CYCLE,
)
from app.utils import local_today

router = APIRouter(
    prefix="/twelve-week", tags=["twelve-week"], dependencies=[Depends(require_user)]
)

CYCLE_LENGTH_DAYS = 84


# ---- helpers ----

def _cycle_or_404(db: Session, cycle_id: uuid.UUID) -> Cycle:
    cycle = db.get(Cycle, cycle_id)
    if cycle is None:
        raise HTTPException(404, "Cycle not found")
    return cycle


def _goal_or_404(db: Session, goal_id: uuid.UUID) -> Goal:
    goal = db.get(Goal, goal_id)
    if goal is None:
        raise HTTPException(404, "Goal not found")
    return goal


def _week_or_404(db: Session, week_id: uuid.UUID) -> Week:
    week = db.get(Week, week_id)
    if week is None:
        raise HTTPException(404, "Week not found")
    return week


def _lead_action_or_404(db: Session, lead_action_id: uuid.UUID) -> LeadAction:
    la = db.get(LeadAction, lead_action_id)
    if la is None:
        raise HTTPException(404, "Lead action not found")
    return la


def _active_cycle(db: Session) -> Cycle | None:
    return db.scalar(select(Cycle).where(Cycle.status == CycleStatus.active))


def _cycle_for_date(db: Session, d: date) -> Cycle | None:
    """The cycle whose window contains `d`, else the active cycle."""
    match = db.scalar(
        select(Cycle)
        .where(
            Cycle.start_date <= d,
            Cycle.start_date + timedelta(days=CYCLE_LENGTH_DAYS) > d,
        )
        .order_by(Cycle.start_date.desc())
    )
    return match or _active_cycle(db)


def _get_or_create_daily(db: Session, d: date) -> DailyEntry:
    row = db.scalar(select(DailyEntry).where(DailyEntry.entry_date == d))
    if row is None:
        cycle = _cycle_for_date(db, d)
        if cycle is None:
            raise HTTPException(400, "No cycle to attach this day to")
        row = DailyEntry(cycle_id=cycle.id, entry_date=d)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


# ---- current (home page) ----

@router.get("/current", response_model=CurrentOut)
def get_current(db: Session = Depends(get_db)):
    cycle = _active_cycle(db)
    if cycle is None:
        return CurrentOut()

    today = local_today()
    week_no = current_week_number(cycle, today)
    week = db.scalar(
        select(Week).where(Week.cycle_id == cycle.id, Week.week_number == week_no)
    )
    goals = db.scalars(
        select(Goal).where(Goal.cycle_id == cycle.id).order_by(Goal.position)
    ).all()
    today_entry = db.scalar(select(DailyEntry).where(DailyEntry.entry_date == today))

    return CurrentOut(
        cycle=CycleOut.model_validate(cycle),
        current_week=resolve_and_score(db, week) if week else None,
        current_week_number=week_no,
        days_elapsed=(today - cycle.start_date).days,
        goals=[GoalOut.model_validate(g) for g in goals],
        today=build_daily_out(db, today_entry) if today_entry else None,
    )


# ---- cycles ----

@router.post("/cycles", response_model=CycleOut, status_code=201)
def create_cycle(body: CycleCreate, db: Session = Depends(get_db)):
    if body.status == CycleStatus.active and _active_cycle(db) is not None:
        raise HTTPException(409, "An active cycle already exists")
    cycle = Cycle(
        identity_statement=body.identity_statement,
        vision=body.vision,
        start_date=body.start_date or local_today(),
        status=body.status,
    )
    db.add(cycle)
    db.flush()  # assign cycle.id before creating child weeks
    db.add_all(create_cycle_weeks(cycle.id))
    db.commit()
    db.refresh(cycle)
    return cycle


@router.get("/cycles", response_model=list[CycleOut])
def list_cycles(db: Session = Depends(get_db)):
    return db.scalars(select(Cycle).order_by(Cycle.start_date.desc())).all()


@router.get("/cycles/{cycle_id}", response_model=CycleOut)
def get_cycle(cycle_id: uuid.UUID, db: Session = Depends(get_db)):
    return _cycle_or_404(db, cycle_id)


@router.patch("/cycles/{cycle_id}", response_model=CycleOut)
def update_cycle(
    cycle_id: uuid.UUID, body: CycleUpdate, db: Session = Depends(get_db)
):
    cycle = _cycle_or_404(db, cycle_id)
    updates = body.model_dump(exclude_unset=True)
    if (
        updates.get("status") == CycleStatus.active
        and cycle.status != CycleStatus.active
    ):
        other = _active_cycle(db)
        if other is not None and other.id != cycle.id:
            raise HTTPException(409, "An active cycle already exists")
    for field, value in updates.items():
        setattr(cycle, field, value)
    db.commit()
    db.refresh(cycle)
    return cycle


@router.delete("/cycles/{cycle_id}", status_code=204)
def delete_cycle(cycle_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_cycle_or_404(db, cycle_id))
    db.commit()


# ---- goals ----

@router.post("/cycles/{cycle_id}/goals", response_model=GoalOut, status_code=201)
def create_goal(
    cycle_id: uuid.UUID, body: GoalCreate, db: Session = Depends(get_db)
):
    _cycle_or_404(db, cycle_id)
    count = db.scalar(
        select(func.count()).select_from(Goal).where(Goal.cycle_id == cycle_id)
    )
    if count >= 3:
        raise HTTPException(409, "A cycle can have at most 3 goals")
    goal = Goal(cycle_id=cycle_id, position=count, **body.model_dump())
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.get("/cycles/{cycle_id}/goals", response_model=list[GoalOut])
def list_goals(cycle_id: uuid.UUID, db: Session = Depends(get_db)):
    _cycle_or_404(db, cycle_id)
    return db.scalars(
        select(Goal).where(Goal.cycle_id == cycle_id).order_by(Goal.position)
    ).all()


@router.patch("/goals/{goal_id}", response_model=GoalOut)
def update_goal(goal_id: uuid.UUID, body: GoalUpdate, db: Session = Depends(get_db)):
    goal = _goal_or_404(db, goal_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(goal, field, value)
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}", status_code=204)
def delete_goal(goal_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_goal_or_404(db, goal_id))
    db.commit()


# ---- weeks ----

@router.get("/cycles/{cycle_id}/weeks", response_model=list[WeekOut])
def list_weeks(cycle_id: uuid.UUID, db: Session = Depends(get_db)):
    _cycle_or_404(db, cycle_id)
    weeks = db.scalars(
        select(Week).where(Week.cycle_id == cycle_id).order_by(Week.week_number)
    ).all()
    return [resolve_and_score(db, w) for w in weeks]


@router.get("/weeks/{week_id}", response_model=WeekOut)
def get_week(week_id: uuid.UUID, db: Session = Depends(get_db)):
    return resolve_and_score(db, _week_or_404(db, week_id))


@router.patch("/weeks/{week_id}", response_model=WeekOut)
def update_week(week_id: uuid.UUID, body: WeekUpdate, db: Session = Depends(get_db)):
    week = _week_or_404(db, week_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(week, field, value)
    db.commit()
    db.refresh(week)
    return resolve_and_score(db, week)


# ---- lead actions ----

@router.post(
    "/weeks/{week_id}/lead-actions", response_model=LeadActionOut, status_code=201
)
def create_lead_action(
    week_id: uuid.UUID, body: LeadActionCreate, db: Session = Depends(get_db)
):
    _week_or_404(db, week_id)
    max_pos = db.scalar(
        select(func.coalesce(func.max(LeadAction.position), -1)).where(
            LeadAction.week_id == week_id
        )
    )
    la = LeadAction(week_id=week_id, position=max_pos + 1, **body.model_dump())
    db.add(la)
    db.commit()
    db.refresh(la)
    return single_lead_action_out(db, la)


@router.patch("/lead-actions/{lead_action_id}", response_model=LeadActionOut)
def update_lead_action(
    lead_action_id: uuid.UUID,
    body: LeadActionUpdate,
    db: Session = Depends(get_db),
):
    la = _lead_action_or_404(db, lead_action_id)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(la, field, value)
    db.commit()
    db.refresh(la)
    return single_lead_action_out(db, la)


@router.delete("/lead-actions/{lead_action_id}", status_code=204)
def delete_lead_action(lead_action_id: uuid.UUID, db: Session = Depends(get_db)):
    db.delete(_lead_action_or_404(db, lead_action_id))
    db.commit()


# ---- daily entries ----

@router.get("/daily/{entry_date}", response_model=DailyEntryOut)
def get_daily(entry_date: date, db: Session = Depends(get_db)):
    return build_daily_out(db, _get_or_create_daily(db, entry_date))


@router.patch("/daily/{entry_date}", response_model=DailyEntryOut)
def update_daily(
    entry_date: date, body: DailyEntryUpdate, db: Session = Depends(get_db)
):
    entry = _get_or_create_daily(db, entry_date)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(entry, field, value)
    db.commit()
    db.refresh(entry)
    return build_daily_out(db, entry)


@router.get("/cycles/{cycle_id}/daily", response_model=list[DailyEntryOut])
def list_daily(cycle_id: uuid.UUID, db: Session = Depends(get_db)):
    _cycle_or_404(db, cycle_id)
    entries = db.scalars(
        select(DailyEntry)
        .where(DailyEntry.cycle_id == cycle_id)
        .order_by(DailyEntry.entry_date.desc())
    ).all()
    return [build_daily_out(db, e) for e in entries]
