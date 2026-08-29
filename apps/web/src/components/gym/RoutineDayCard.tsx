"use client";

import { useState } from "react";
import { del, patch } from "@/lib/api";
import type { RoutineDay, RoutineExercise } from "@/types";

/**
 * One day of the rotation, with its prescribed exercises.
 *
 * Target weight is intentionally absent: a fixed number goes stale the moment
 * you add 2.5 kg, and the session screen already opens each set on the weight
 * you last used. Prescribe sets and reps; let the load follow your history.
 */
export default function RoutineDayCard({
  day,
  onChanged,
  onAddExercise,
}: {
  day: RoutineDay;
  onChanged: () => void;
  onAddExercise: () => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(day.name);

  async function rename() {
    setRenaming(false);
    const next = name.trim();
    if (!next || next === day.name) {
      setName(day.name);
      return;
    }
    await patch(`/gym/routine-days/${day.id}`, { name: next });
    onChanged();
  }

  return (
    <section className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <header className="flex items-center gap-2">
        {renaming ? (
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={rename}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            aria-label="Day name"
            className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-2 py-1 text-sm font-semibold outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
        ) : (
          <button
            onClick={() => setRenaming(true)}
            className="min-w-0 flex-1 truncate text-left text-sm font-semibold hover:text-indigo-600"
          >
            {day.name}
          </button>
        )}
        <span className="shrink-0 text-xs text-zinc-400">
          {day.exercises.length} exercise{day.exercises.length === 1 ? "" : "s"}
        </span>
        <button
          onClick={async () => {
            await del(`/gym/routine-days/${day.id}`);
            onChanged();
          }}
          aria-label={`Delete ${day.name}`}
          className="pressable shrink-0 px-1 text-sm text-zinc-300 hover:text-red-500 dark:text-zinc-600"
        >
          ×
        </button>
      </header>

      <div className="mt-3 space-y-1">
        {day.exercises.map((ex) => (
          <ExerciseRow key={ex.id} exercise={ex} onChanged={onChanged} />
        ))}
        {day.exercises.length === 0 && (
          <p className="py-3 text-center text-xs text-zinc-400">
            No exercises yet.
          </p>
        )}
      </div>

      <button
        onClick={onAddExercise}
        className="pressable mt-2 w-full rounded-lg border border-dashed border-zinc-300 py-2 text-xs font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400"
      >
        + Add exercise
      </button>
    </section>
  );
}

function ExerciseRow({
  exercise,
  onChanged,
}: {
  exercise: RoutineExercise;
  onChanged: () => void;
}) {
  const [sets, setSets] = useState(String(exercise.target_sets));
  const [lo, setLo] = useState(exercise.target_reps_min?.toString() ?? "");
  const [hi, setHi] = useState(exercise.target_reps_max?.toString() ?? "");

  async function commit() {
    const body = {
      target_sets: Number(sets) || 1,
      target_reps_min: lo.trim() ? Number(lo) : null,
      target_reps_max: hi.trim() ? Number(hi) : null,
    };
    if (
      body.target_sets === exercise.target_sets &&
      body.target_reps_min === exercise.target_reps_min &&
      body.target_reps_max === exercise.target_reps_max
    )
      return;
    // The API rejects min > max (422). Swap rather than bounce the user out to
    // an error toast — the intent is unambiguous.
    if (body.target_reps_min && body.target_reps_max && body.target_reps_min > body.target_reps_max) {
      [body.target_reps_min, body.target_reps_max] = [body.target_reps_max, body.target_reps_min];
      setLo(String(body.target_reps_min));
      setHi(String(body.target_reps_max));
    }
    await patch(`/gym/routine-exercises/${exercise.id}`, body);
    onChanged();
  }

  const num =
    "w-11 rounded-md border border-zinc-200 px-1 py-1.5 text-center text-sm tabular-nums outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <div className="flex items-center gap-2 rounded-lg px-1 py-1">
      <span className="min-w-0 flex-1 truncate text-sm">
        {exercise.exercise_name}
      </span>
      <input
        inputMode="numeric"
        value={sets}
        onChange={(e) => setSets(e.target.value)}
        onBlur={commit}
        aria-label={`${exercise.exercise_name} sets`}
        className={num}
      />
      <span className="text-xs text-zinc-400">×</span>
      <input
        inputMode="numeric"
        value={lo}
        placeholder="—"
        onChange={(e) => setLo(e.target.value)}
        onBlur={commit}
        aria-label={`${exercise.exercise_name} minimum reps`}
        className={num}
      />
      <span className="text-xs text-zinc-400">-</span>
      <input
        inputMode="numeric"
        value={hi}
        placeholder="—"
        onChange={(e) => setHi(e.target.value)}
        onBlur={commit}
        aria-label={`${exercise.exercise_name} maximum reps`}
        className={num}
      />
      <button
        onClick={async () => {
          await del(`/gym/routine-exercises/${exercise.id}`);
          onChanged();
        }}
        aria-label={`Remove ${exercise.exercise_name}`}
        className="pressable w-6 shrink-0 text-sm text-zinc-300 hover:text-red-500 dark:text-zinc-600"
      >
        ×
      </button>
    </div>
  );
}
