"""add twelve week year (cycles, goals, weeks, lead_actions, daily_entries)

Revision ID: 0016
Revises: 0015
Create Date: 2026-07-30

"""
from alembic import op

revision = "0016"
down_revision = "0015"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add the ai_backend pillar first. ALTER TYPE ... ADD VALUE cannot run inside
    # a transaction block, so escape it (same dance as 0015). Without this,
    # PUT /progress/{slug} rejects ai_backend topics, so ai_backend topic-kind
    # lead actions could never auto-complete.
    op.execute("COMMIT")
    op.execute("ALTER TYPE pillar ADD VALUE IF NOT EXISTS 'ai_backend'")
    op.execute("BEGIN")

    op.execute(
        """
        CREATE TYPE cycle_status AS ENUM ('active', 'completed', 'abandoned');
        CREATE TYPE goal_status AS ENUM ('on_track', 'at_risk', 'done', 'missed');
        CREATE TYPE lead_action_kind AS ENUM ('freeform', 'topic', 'project');

        CREATE TABLE cycles (
            id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            identity_statement text,
            vision             text,
            start_date         date NOT NULL,
            status             cycle_status NOT NULL DEFAULT 'active',
            review_reflection  text,
            overall_lessons    text,
            became_identity    boolean NOT NULL DEFAULT false,
            created_at         timestamptz NOT NULL DEFAULT now(),
            updated_at         timestamptz NOT NULL DEFAULT now()
        );
        CREATE UNIQUE INDEX uq_cycles_single_active
            ON cycles (status) WHERE status = 'active';

        CREATE TABLE goals (
            id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            cycle_id           uuid NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
            title              text NOT NULL,
            why_it_matters     text,
            success_looks_like text,
            deadline           date,
            status             goal_status NOT NULL DEFAULT 'on_track',
            position           integer NOT NULL DEFAULT 0,
            created_at         timestamptz NOT NULL DEFAULT now(),
            updated_at         timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_goals_cycle ON goals (cycle_id);

        CREATE TABLE weeks (
            id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            cycle_id       uuid NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
            week_number    integer NOT NULL,
            objectives     text,
            what_worked    text,
            to_improve     text,
            biggest_lesson text,
            created_at     timestamptz NOT NULL DEFAULT now(),
            updated_at     timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT uq_weeks_cycle_number UNIQUE (cycle_id, week_number)
        );
        CREATE INDEX idx_weeks_cycle ON weeks (cycle_id);

        CREATE TABLE lead_actions (
            id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            week_id      uuid NOT NULL REFERENCES weeks(id) ON DELETE CASCADE,
            goal_id      uuid REFERENCES goals(id) ON DELETE SET NULL,
            kind         lead_action_kind NOT NULL DEFAULT 'freeform',
            title        text NOT NULL,
            done         boolean NOT NULL DEFAULT false,
            target_slug  text,
            target_title text,
            position     integer NOT NULL DEFAULT 0,
            created_at   timestamptz NOT NULL DEFAULT now(),
            updated_at   timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_lead_actions_week ON lead_actions (week_id);
        CREATE INDEX idx_lead_actions_goal ON lead_actions (goal_id);

        CREATE TABLE daily_entries (
            id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            cycle_id           uuid NOT NULL REFERENCES cycles(id) ON DELETE CASCADE,
            entry_date         date NOT NULL,
            why_today_matters  text,
            win_if             text,
            obstacles_expected text,
            wins               text,
            what_slowed_me     text,
            improve_tomorrow   text,
            created_at         timestamptz NOT NULL DEFAULT now(),
            updated_at         timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT uq_daily_entries_date UNIQUE (entry_date)
        );
        CREATE INDEX idx_daily_entries_cycle ON daily_entries (cycle_id);

        ALTER TABLE todos
            ADD COLUMN goal_id uuid REFERENCES goals(id) ON DELETE SET NULL,
            ADD COLUMN focus_date date;
        CREATE INDEX idx_todos_focus_date ON todos (focus_date);

        ALTER TABLE cycles ENABLE ROW LEVEL SECURITY;
        ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
        ALTER TABLE weeks ENABLE ROW LEVEL SECURITY;
        ALTER TABLE lead_actions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE daily_entries ENABLE ROW LEVEL SECURITY;
        """
    )


def downgrade() -> None:
    # Note: the 'ai_backend' pillar enum value is left in place — Postgres has no
    # ALTER TYPE ... DROP VALUE (same as 0003/0015 downgrades).
    op.execute(
        """
        DROP INDEX IF EXISTS idx_todos_focus_date;
        ALTER TABLE todos DROP COLUMN IF EXISTS focus_date;
        ALTER TABLE todos DROP COLUMN IF EXISTS goal_id;

        DROP TABLE IF EXISTS lead_actions;
        DROP TABLE IF EXISTS daily_entries;
        DROP TABLE IF EXISTS weeks;
        DROP TABLE IF EXISTS goals;
        DROP TABLE IF EXISTS cycles;

        DROP TYPE IF EXISTS lead_action_kind;
        DROP TYPE IF EXISTS goal_status;
        DROP TYPE IF EXISTS cycle_status;
        """
    )
