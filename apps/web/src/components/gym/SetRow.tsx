"use client";

import { useState } from "react";
import { parseNum } from "@/lib/gym";
import type { SessionSet } from "@/types";

/**
 * One set, built for a phone held in one hand mid-workout.
 *
 * Numbers live in local draft state and commit on blur, so a re-render from
 * someone else's revalidation can't yank the digits out from under your thumb.
 * Ticking done commits whatever is in the fields first — the common flow is
 * type the weight, then immediately tap the check.
 */
export default function SetRow({
  set,
  onPatch,
  onDelete,
}: {
  set: SessionSet;
  onPatch: (patch: Partial<SessionSet>) => void;
  onDelete: () => void;
}) {
  const [weight, setWeight] = useState(set.weight_kg?.toString() ?? "");
  const [reps, setReps] = useState(set.reps?.toString() ?? "");
  const [rpe, setRpe] = useState(set.rpe?.toString() ?? "");

  // Re-sync only when the *server* value actually changed since we last saw it
  // (a prefill, or another device). Comparing against this snapshot rather than
  // against the draft is what keeps half-typed digits safe: while you type, the
  // server value hasn't moved, so nothing resets.
  // Adjusting state during render is the supported pattern here — an effect
  // would cascade an extra render on every keystroke's commit.
  const [synced, setSynced] = useState({
    w: set.weight_kg,
    r: set.reps,
    p: set.rpe,
  });
  if (synced.w !== set.weight_kg || synced.r !== set.reps || synced.p !== set.rpe) {
    setSynced({ w: set.weight_kg, r: set.reps, p: set.rpe });
    setWeight(set.weight_kg?.toString() ?? "");
    setReps(set.reps?.toString() ?? "");
    setRpe(set.rpe?.toString() ?? "");
  }

  const draft = () => ({
    weight_kg: parseNum(weight),
    reps: parseNum(reps),
    rpe: parseNum(rpe),
  });

  function commit() {
    const next = draft();
    if (
      next.weight_kg === set.weight_kg &&
      next.reps === set.reps &&
      next.rpe === set.rpe
    )
      return;
    onPatch(next);
  }

  function toggleDone() {
    // Commit the fields in the same patch — tapping done with unsaved digits
    // in the inputs must not drop them.
    onPatch({ ...draft(), done: !set.done });
  }

  const field =
    "w-full rounded-lg border border-zinc-200 bg-white px-2 py-2.5 text-center text-base tabular-nums outline-none focus:border-indigo-500 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-1 py-1 transition-colors ${
        set.done ? "bg-emerald-50/60 dark:bg-emerald-950/20" : ""
      }`}
    >
      {/* Set number doubles as the warmup toggle — warmups stay in the log but
          are excluded from volume, e1RM and the set count. */}
      <button
        onClick={() => onPatch({ is_warmup: !set.is_warmup })}
        title={set.is_warmup ? "Warmup — tap to make a working set" : "Tap to mark as warmup"}
        aria-label={set.is_warmup ? "Warmup set" : `Set ${set.set_number}`}
        className={`h-9 w-9 shrink-0 rounded-lg text-xs font-bold tabular-nums transition-colors ${
          set.is_warmup
            ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-500"
            : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
        }`}
      >
        {set.is_warmup ? "W" : set.set_number}
      </button>

      <div className="min-w-0 flex-1">
        <input
          data-set={set.id}
          inputMode="decimal"
          value={weight}
          placeholder="kg"
          onChange={(e) => setWeight(e.target.value)}
          onBlur={commit}
          aria-label={`Set ${set.set_number} weight in kilograms`}
          className={field}
        />
      </div>
      <span className="text-xs text-zinc-400">×</span>
      <div className="min-w-0 flex-1">
        <input
          data-set={set.id}
          inputMode="numeric"
          value={reps}
          placeholder="reps"
          onChange={(e) => setReps(e.target.value)}
          onBlur={commit}
          aria-label={`Set ${set.set_number} reps`}
          className={field}
        />
      </div>
      <div className="w-14 shrink-0">
        <input
          data-set={set.id}
          inputMode="decimal"
          value={rpe}
          placeholder="RPE"
          onChange={(e) => setRpe(e.target.value)}
          onBlur={commit}
          aria-label={`Set ${set.set_number} RPE`}
          className={`${field} text-sm`}
        />
      </div>

      <button
        onClick={toggleDone}
        role="switch"
        aria-checked={set.done}
        aria-label={`Mark set ${set.set_number} ${set.done ? "not done" : "done"}`}
        className={`pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg font-bold transition-colors ${
          set.done
            ? "bg-emerald-600 text-white"
            : "border border-zinc-200 text-zinc-300 dark:border-zinc-700 dark:text-zinc-600"
        }`}
      >
        ✓
      </button>

      <button
        onClick={onDelete}
        aria-label={`Delete set ${set.set_number}`}
        className="pressable h-9 w-7 shrink-0 text-sm text-zinc-300 hover:text-red-500 dark:text-zinc-600"
      >
        ×
      </button>
    </div>
  );
}
