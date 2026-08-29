"use client";

import SetRow from "./SetRow";
import { exerciseVolume, formatTarget, formatVolume, formatWeight } from "@/lib/gym";
import type { SessionExercise, SessionSet } from "@/types";

export default function ExerciseCard({
  exercise,
  onPatchSet,
  onDeleteSet,
  onAddSet,
  onRemove,
}: {
  exercise: SessionExercise;
  onPatchSet: (setId: string, patch: Partial<SessionSet>) => void;
  onDeleteSet: (setId: string) => void;
  onAddSet: () => void;
  onRemove: () => void;
}) {
  const working = exercise.sets.filter((s) => !s.is_warmup);
  const done = working.filter((s) => s.done).length;
  const complete = working.length > 0 && done === working.length;
  const target = formatTarget(exercise);
  const volume = exerciseVolume(exercise);

  return (
    <section className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <header className="mb-3 flex items-start gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">
            {exercise.exercise_name}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {target && <span>{target}</span>}
            {/* Only present on the logging screen — history listings omit it. */}
            {exercise.last_weight_kg !== null && (
              <>
                {target && <span className="mx-1.5 text-zinc-300">·</span>}
                <span>
                  last {formatWeight(exercise.last_weight_kg)} kg
                  {exercise.last_reps ? ` × ${exercise.last_reps}` : ""}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p
            className={`text-xs font-semibold tabular-nums ${
              complete
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-zinc-400"
            }`}
          >
            {done}/{working.length}
          </p>
          {volume > 0 && (
            <p className="mt-0.5 text-[10px] text-zinc-400 tabular-nums">
              {formatVolume(volume)}
            </p>
          )}
        </div>
      </header>

      <div className="space-y-1">
        {exercise.sets.map((s) => (
          <SetRow
            key={s.id}
            set={s}
            onPatch={(patch) => onPatchSet(s.id, patch)}
            onDelete={() => onDeleteSet(s.id)}
          />
        ))}
      </div>

      <div className="mt-2 flex gap-2 px-1">
        <button
          onClick={onAddSet}
          className="pressable flex-1 rounded-lg border border-dashed border-zinc-300 py-2 text-xs font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400"
        >
          + Add set
        </button>
        <button
          onClick={onRemove}
          className="pressable rounded-lg px-3 py-2 text-xs text-zinc-400 hover:text-red-500"
        >
          Remove
        </button>
      </div>
    </section>
  );
}
