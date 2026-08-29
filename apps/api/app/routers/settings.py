from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.auth import require_user
from app.db import get_db
from app.models import ChallengeDay, CustomExercise, Cycle, Routine, UserSetting, WorkoutDay
from app.schemas import FeatureFlagsOut, FeatureFlagsUpdate, SettingOut, SettingUpdate

router = APIRouter(
    prefix="/settings",
    tags=["settings"],
    dependencies=[Depends(require_user)],
)

# Optional features, off until explicitly enabled. Stored as one JSON blob under
# this key so the whole set is one round trip.
FEATURES_KEY = "features"
FEATURE_DEFAULTS: dict[str, bool] = {
    "twelve_week": False,
    "seventy_five_hard": False,
    "gym": False,
}


def _wipe_twelve_week(db: Session) -> None:
    """Deleting the cycles cascades goals, weeks, lead actions and daily
    entries (FK ON DELETE CASCADE). Todos survive — their goal_id is
    ON DELETE SET NULL, so only the goal link is dropped."""
    db.execute(delete(Cycle))


def _wipe_challenge(db: Session) -> None:
    db.execute(delete(ChallengeDay))


def _wipe_gym(db: Session) -> None:
    """Three roots, because the gym tables form two separate trees plus a
    standalone catalog. Deleting the workout days cascades sessions, session
    exercises and every set; deleting the routines cascades their days and
    prescriptions. Order matters: routines must go second, since a session's
    routine_day_id is ON DELETE SET NULL and those sessions are already gone.
    """
    db.execute(delete(WorkoutDay))
    db.execute(delete(Routine))
    db.execute(delete(CustomExercise))


WIPERS = {
    "twelve_week": _wipe_twelve_week,
    "seventy_five_hard": _wipe_challenge,
    "gym": _wipe_gym,
}


def _read_features(db: Session) -> dict[str, bool]:
    setting = db.get(UserSetting, FEATURES_KEY)
    stored = setting.value if setting and isinstance(setting.value, dict) else {}
    return {k: bool(stored.get(k, default)) for k, default in FEATURE_DEFAULTS.items()}


# Declared before /{key} so the literal path wins the match.
@router.get("/features", response_model=FeatureFlagsOut)
def get_features(db: Session = Depends(get_db)):
    return _read_features(db)


@router.put("/features", response_model=FeatureFlagsOut)
def update_features(body: FeatureFlagsUpdate, db: Session = Depends(get_db)):
    """Turning a feature ON wipes its data, so every enable starts from scratch.
    The wipe and the flag write share one transaction — a failed delete leaves
    the feature off rather than enabled over stale data."""
    current = _read_features(db)
    incoming = body.model_dump(exclude_unset=True)
    updated = {**current, **{k: bool(v) for k, v in incoming.items() if v is not None}}

    for key, wipe in WIPERS.items():
        if updated[key] and not current[key]:
            wipe(db)

    setting = db.get(UserSetting, FEATURES_KEY)
    if setting is None:
        db.add(UserSetting(key=FEATURES_KEY, value=updated))
    else:
        setting.value = updated
    db.commit()
    return updated


@router.get("/{key}", response_model=SettingOut)
def get_setting(key: str, db: Session = Depends(get_db)):
    setting = db.get(UserSetting, key)
    if setting is None:
        raise HTTPException(404, "Setting not found")
    return {"key": setting.key, "value": setting.value}


@router.put("/{key}", response_model=SettingOut)
def upsert_setting(key: str, body: SettingUpdate, db: Session = Depends(get_db)):
    setting = db.get(UserSetting, key)
    if setting is None:
        setting = UserSetting(key=key, value=body.value)
        db.add(setting)
    else:
        setting.value = body.value
    db.commit()
    db.refresh(setting)
    return {"key": setting.key, "value": setting.value}
