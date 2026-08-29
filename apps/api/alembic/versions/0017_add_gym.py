"""add gym tracker (routines, workout days, sessions, sets)

Revision ID: 0017
Revises: 0016
Create Date: 2026-08-29

"""
from alembic import op

revision = "0017"
down_revision = "0016"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TYPE routine_status AS ENUM ('active', 'archived');
        CREATE TYPE gym_day_status AS ENUM ('trained', 'rest', 'skipped');

        -- ---- Template: the program you follow (changes rarely) ----

        CREATE TABLE routines (
            id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            name       text NOT NULL,
            notes      text,
            status     routine_status NOT NULL DEFAULT 'active',
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        -- One program at a time, so "today's routine day" is unambiguous.
        -- Switching programs means archiving the old one first.
        CREATE UNIQUE INDEX uq_routines_single_active
            ON routines (status) WHERE status = 'active';

        -- A day within the rotation: "Day A · Push". Deliberately not tied to a
        -- weekday — the rotation advances when you train, not when the week does.
        CREATE TABLE routine_days (
            id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            routine_id uuid NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
            name       text NOT NULL,
            notes      text,
            position   integer NOT NULL DEFAULT 0,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_routine_days_routine ON routine_days (routine_id);

        -- Prescribed work. exercise_slug/exercise_name mirror the
        -- lead_actions.target_slug/target_title pattern: the curated catalog
        -- lives in web content, so the API only stores the id and a resolved
        -- name and never needs to know the catalog.
        CREATE TABLE routine_exercises (
            id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            routine_day_id  uuid NOT NULL REFERENCES routine_days(id) ON DELETE CASCADE,
            exercise_slug   text NOT NULL,
            exercise_name   text NOT NULL,
            target_sets     integer NOT NULL DEFAULT 3,
            target_reps_min integer,
            target_reps_max integer,
            target_weight_kg numeric(6, 2),
            rest_seconds    integer,
            notes           text,
            position        integer NOT NULL DEFAULT 0,
            created_at      timestamptz NOT NULL DEFAULT now(),
            updated_at      timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_routine_exercises_day ON routine_exercises (routine_day_id);

        -- Exercises you add yourself, on top of the curated catalog. Only the
        -- picker reads this; logged rows carry their own slug + name.
        CREATE TABLE custom_exercises (
            id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            slug         text NOT NULL UNIQUE,
            name         text NOT NULL,
            muscle_group text,
            equipment    text,
            created_at   timestamptz NOT NULL DEFAULT now(),
            updated_at   timestamptz NOT NULL DEFAULT now()
        );

        -- ---- Log: what actually happened (append-only history) ----

        -- One row per calendar date, including days you did not train — this is
        -- what makes protein, bodyweight and skip-with-reason queryable.
        -- status NULL = not classified yet (e.g. the row exists only because you
        -- ticked protein), so skip rate counts 'skipped' against 'trained' and
        -- ignores the rest.
        CREATE TABLE workout_days (
            id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            log_date     date NOT NULL,
            status       gym_day_status,
            skip_reason  text,
            protein_hit  boolean NOT NULL DEFAULT false,
            bodyweight_kg numeric(5, 2),
            notes        text,
            created_at   timestamptz NOT NULL DEFAULT now(),
            updated_at   timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT uq_workout_days_date UNIQUE (log_date),
            -- A reason only means something on a skipped day; the writer must
            -- clear it when the status moves off 'skipped'.
            CONSTRAINT ck_workout_days_skip_reason
                CHECK (skip_reason IS NULL OR status = 'skipped')
        );
        CREATE INDEX idx_workout_days_date ON workout_days (log_date);

        -- routine_day_id is SET NULL so a freestyle session (no plan) is valid,
        -- and deleting a routine day leaves its history intact.
        CREATE TABLE workout_sessions (
            id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            workout_day_id uuid NOT NULL REFERENCES workout_days(id) ON DELETE CASCADE,
            routine_day_id uuid REFERENCES routine_days(id) ON DELETE SET NULL,
            title          text NOT NULL,
            started_at     timestamptz NOT NULL DEFAULT now(),
            finished_at    timestamptz,
            notes          text,
            created_at     timestamptz NOT NULL DEFAULT now(),
            updated_at     timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_workout_sessions_day ON workout_sessions (workout_day_id);

        -- Targets are copied in at session start rather than referenced, so
        -- editing the routine later never rewrites what you already lifted.
        CREATE TABLE session_exercises (
            id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_id      uuid NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
            exercise_slug   text NOT NULL,
            exercise_name   text NOT NULL,
            target_sets     integer,
            target_reps_min integer,
            target_reps_max integer,
            notes           text,
            position        integer NOT NULL DEFAULT 0,
            created_at      timestamptz NOT NULL DEFAULT now(),
            updated_at      timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_session_exercises_session ON session_exercises (session_id);
        -- Drives per-exercise progression ("every bench set I've ever done").
        CREATE INDEX idx_session_exercises_slug ON session_exercises (exercise_slug);

        -- reps/weight stay NULL until the set is actually performed. is_warmup
        -- keeps warmups out of volume and PR math without deleting them.
        CREATE TABLE session_sets (
            id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            session_exercise_id uuid NOT NULL REFERENCES session_exercises(id) ON DELETE CASCADE,
            set_number          integer NOT NULL,
            target_reps         integer,
            reps                integer,
            weight_kg           numeric(6, 2),
            rpe                 numeric(3, 1),
            done                boolean NOT NULL DEFAULT false,
            is_warmup           boolean NOT NULL DEFAULT false,
            created_at          timestamptz NOT NULL DEFAULT now(),
            updated_at          timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT uq_session_sets_number UNIQUE (session_exercise_id, set_number)
        );
        CREATE INDEX idx_session_sets_exercise ON session_sets (session_exercise_id);

        ALTER TABLE routines ENABLE ROW LEVEL SECURITY;
        ALTER TABLE routine_days ENABLE ROW LEVEL SECURITY;
        ALTER TABLE routine_exercises ENABLE ROW LEVEL SECURITY;
        ALTER TABLE custom_exercises ENABLE ROW LEVEL SECURITY;
        ALTER TABLE workout_days ENABLE ROW LEVEL SECURITY;
        ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE session_exercises ENABLE ROW LEVEL SECURITY;
        ALTER TABLE session_sets ENABLE ROW LEVEL SECURITY;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        DROP TABLE IF EXISTS session_sets;
        DROP TABLE IF EXISTS session_exercises;
        DROP TABLE IF EXISTS workout_sessions;
        DROP TABLE IF EXISTS workout_days;
        DROP TABLE IF EXISTS custom_exercises;
        DROP TABLE IF EXISTS routine_exercises;
        DROP TABLE IF EXISTS routine_days;
        DROP TABLE IF EXISTS routines;

        DROP TYPE IF EXISTS gym_day_status;
        DROP TYPE IF EXISTS routine_status;
        """
    )
