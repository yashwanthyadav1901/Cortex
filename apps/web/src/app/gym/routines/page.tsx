"use client";

import Link from "next/link";
import { useState } from "react";
import ExercisePicker from "@/components/gym/ExercisePicker";
import RoutineDayCard from "@/components/gym/RoutineDayCard";
import PageSkeleton from "@/components/ui/PageSkeleton";
import {
  EXERCISE_BY_SLUG,
  STARTER_ROUTINES,
  type Exercise,
  type StarterRoutine,
} from "@/content/exercises";
import { patch, post } from "@/lib/api";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { Routine, RoutineDay } from "@/types";

export default function RoutinesPage() {
  const { data: routines, isLoading, mutate } = useApiQuery<Routine[]>("/gym/routines");
  const [busy, setBusy] = useState(false);
  const [addingTo, setAddingTo] = useState<RoutineDay | null>(null);

  const active = routines?.find((r) => r.status === "active") ?? null;

  async function refresh() {
    await mutate();
    // The Today page reads the rotation from the same data.
    await invalidate("/gym/today");
  }

  /** Clone a template into a real, editable routine. Sequential rather than
   *  parallel: days must exist before their exercises can reference them. */
  async function createFromTemplate(t: StarterRoutine) {
    setBusy(true);
    try {
      const routine = await post<Routine>("/gym/routines", { name: t.name });
      for (const day of t.days) {
        const created = await post<RoutineDay>(`/gym/routines/${routine.id}/days`, {
          name: day.name,
        });
        for (const ex of day.exercises) {
          const meta = EXERCISE_BY_SLUG[ex.slug];
          if (!meta) continue; // template references a slug no longer in the catalog
          await post(`/gym/routine-days/${created.id}/exercises`, {
            exercise_slug: meta.slug,
            exercise_name: meta.name,
            target_sets: ex.sets,
            target_reps_min: ex.repsMin,
            target_reps_max: ex.repsMax ?? ex.repsMin,
          });
        }
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function createBlank(name: string) {
    setBusy(true);
    try {
      await post("/gym/routines", { name });
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addExercise(e: Exercise) {
    if (!addingTo) return;
    const day = addingTo;
    setAddingTo(null);
    await post(`/gym/routine-days/${day.id}/exercises`, {
      exercise_slug: e.slug,
      exercise_name: e.name,
      target_sets: 3,
      target_reps_min: 8,
      target_reps_max: 12,
    });
    await refresh();
  }

  if (isLoading && !routines) return <PageSkeleton variant="list" />;

  return (
    <div className="stagger-children space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Routine</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {active
              ? "Sets and reps are the plan. Weight follows what you last lifted."
              : "Pick a template or start from scratch."}
          </p>
        </div>
        <Link
          href="/gym"
          className="pressable shrink-0 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium dark:border-zinc-800"
        >
          Done
        </Link>
      </header>

      {!active && <StarterPicker busy={busy} onTemplate={createFromTemplate} onBlank={createBlank} />}

      {active && (
        <>
          <ActiveRoutineHeader routine={active} onChanged={refresh} />

          <div className="space-y-3">
            {active.days.map((d) => (
              <RoutineDayCard
                key={d.id}
                day={d}
                onChanged={refresh}
                onAddExercise={() => setAddingTo(d)}
              />
            ))}
          </div>

          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await post(`/gym/routines/${active.id}/days`, {
                  name: `Day ${String.fromCharCode(65 + active.days.length)}`,
                });
                await refresh();
              } finally {
                setBusy(false);
              }
            }}
            className="pressable w-full rounded-xl border border-dashed border-zinc-300 py-3 text-sm font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-400"
          >
            + Add day
          </button>
        </>
      )}

      {addingTo && (
        <ExercisePicker onPick={addExercise} onClose={() => setAddingTo(null)} />
      )}
    </div>
  );
}

function ActiveRoutineHeader({
  routine,
  onChanged,
}: {
  routine: Routine;
  onChanged: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-950/40">
      <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
        Active routine
      </p>
      <p className="mt-1 text-lg font-bold">{routine.name}</p>
      <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
        {routine.days.length} day{routine.days.length === 1 ? "" : "s"} in the
        rotation — it advances each time you train, not by calendar day.
      </p>

      {confirming ? (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-xs text-zinc-600 dark:text-zinc-300">
            Archive <span className="font-semibold">{routine.name}</span> and
            start a new one? Your logged sessions stay — they keep their own
            copy of what you did.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => setConfirming(false)}
              className="pressable flex-1 rounded-lg border border-zinc-300 py-2 text-xs font-medium dark:border-zinc-700"
            >
              Cancel
            </button>
            <button
              onClick={async () => {
                await patch(`/gym/routines/${routine.id}`, { status: "archived" });
                setConfirming(false);
                onChanged();
              }}
              className="pressable flex-1 rounded-lg bg-zinc-800 py-2 text-xs font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900"
            >
              Archive
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="pressable mt-3 text-xs font-medium text-indigo-700 underline dark:text-indigo-400"
        >
          Switch to a different routine
        </button>
      )}
    </section>
  );
}

function StarterPicker({
  busy,
  onTemplate,
  onBlank,
}: {
  busy: boolean;
  onTemplate: (t: StarterRoutine) => void;
  onBlank: (name: string) => void;
}) {
  const [name, setName] = useState("");

  return (
    <div className="space-y-3">
      {STARTER_ROUTINES.map((t) => (
        <button
          key={t.key}
          disabled={busy}
          onClick={() => onTemplate(t)}
          className="pressable block w-full rounded-xl border border-zinc-200 p-4 text-left disabled:opacity-50 dark:border-zinc-800"
        >
          <p className="text-sm font-semibold">{t.name}</p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t.blurb}</p>
          <p className="mt-2 text-xs text-zinc-400">
            {t.days.map((d) => d.name).join(" · ")}
          </p>
        </button>
      ))}

      <div className="rounded-xl border border-dashed border-zinc-300 p-4 dark:border-zinc-700">
        <p className="text-sm font-semibold">Start from scratch</p>
        <div className="mt-2 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Routine name"
            aria-label="New routine name"
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            disabled={busy || !name.trim()}
            onClick={() => onBlank(name.trim())}
            className="pressable shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
