"use client";

import { useState } from "react";
import StatusPill from "@/components/ui/StatusPill";
import GoalForm, { type GoalDraft } from "@/components/cycle/GoalForm";
import { formatDueLabel } from "@/lib/dates";
import { del, patch } from "@/lib/api";
import type { Goal, GoalStatus } from "@/types";

const STATUS_CYCLE: GoalStatus[] = ["on_track", "at_risk", "done", "missed"];

export default function GoalCard({
  goal,
  index,
  onChange,
}: {
  goal: Goal;
  index: number;
  onChange: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save(draft: GoalDraft) {
    await patch(`/twelve-week/goals/${goal.id}`, {
      title: draft.title.trim(),
      why_it_matters: draft.why_it_matters || null,
      success_looks_like: draft.success_looks_like || null,
      deadline: draft.deadline || null,
    });
    setEditing(false);
    onChange();
  }

  async function cycleStatus() {
    const next =
      STATUS_CYCLE[(STATUS_CYCLE.indexOf(goal.status) + 1) % STATUS_CYCLE.length];
    setBusy(true);
    try {
      await patch(`/twelve-week/goals/${goal.id}`, { status: next });
      onChange();
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this goal?")) return;
    await del(`/twelve-week/goals/${goal.id}`);
    onChange();
  }

  if (editing) {
    return (
      <div className="rounded-xl border border-indigo-200 px-4 py-4 dark:border-indigo-900">
        <GoalForm
          index={index}
          initial={{
            title: goal.title,
            why_it_matters: goal.why_it_matters ?? "",
            success_looks_like: goal.success_looks_like ?? "",
            deadline: goal.deadline ?? "",
          }}
          onSubmit={save}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="card-lift rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">
              Goal {index + 1}
            </span>
            <button onClick={cycleStatus} disabled={busy} className="pressable">
              <StatusPill value={goal.status} />
            </button>
          </div>
          <h3 className="mt-1 text-sm font-semibold leading-snug">{goal.title}</h3>
        </div>
        <div className="flex shrink-0 gap-1 text-xs">
          <button
            onClick={() => setEditing(true)}
            className="pressable rounded-lg px-2 py-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Edit
          </button>
          <button
            onClick={remove}
            className="pressable rounded-lg px-2 py-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950"
          >
            Delete
          </button>
        </div>
      </div>
      {goal.why_it_matters && (
        <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
            Why:{" "}
          </span>
          {goal.why_it_matters}
        </p>
      )}
      {goal.success_looks_like && (
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          <span className="font-semibold text-zinc-600 dark:text-zinc-300">
            Success:{" "}
          </span>
          {goal.success_looks_like}
        </p>
      )}
      {goal.deadline && (
        <p className="mt-2 text-xs text-zinc-400">📅 {formatDueLabel(goal.deadline)}</p>
      )}
    </div>
  );
}
