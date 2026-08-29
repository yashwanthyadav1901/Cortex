import type { SessionExercise, SessionSet, WorkoutSession } from "@/types";

/**
 * Client-side mirrors of the server's derivations (see schemas._epley_e1rm and
 * the computed_fields around it).
 *
 * The server stays the source of truth — every response carries `volume_kg`,
 * `e1rm` and the set counts. These exist so an optimistic set toggle can move
 * the header numbers in the same frame you tap, instead of after the round
 * trip. Keep the formulas identical; if one changes, change both.
 */

/** Epley: w x (1 + reps/30). Null unless the set was actually performed. */
export function e1rm(weight: number | null, reps: number | null): number | null {
  if (!weight || !reps || reps <= 0) return null;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function setVolume(s: SessionSet): number {
  if (!s.done || s.is_warmup || !s.reps || !s.weight_kg) return 0;
  return s.reps * s.weight_kg;
}

export function setE1rm(s: SessionSet): number | null {
  if (!s.done || s.is_warmup) return null;
  return e1rm(s.weight_kg, s.reps);
}

export function exerciseVolume(e: SessionExercise): number {
  return round2(e.sets.reduce((sum, s) => sum + setVolume(s), 0));
}

export function sessionVolume(s: WorkoutSession): number {
  return round2(s.exercises.reduce((sum, e) => sum + exerciseVolume(e), 0));
}

/** Working sets only — warmups are logged but never counted. */
export function setCounts(s: WorkoutSession): { done: number; total: number } {
  const working = s.exercises.flatMap((e) => e.sets.filter((x) => !x.is_warmup));
  return { done: working.filter((x) => x.done).length, total: working.length };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** "60" not "60.00", "62.5" not "62.50" — reads better on a phone mid-set. */
export function formatWeight(kg: number | null | undefined): string {
  if (kg === null || kg === undefined) return "—";
  return String(Number(kg));
}

/** Compact tonnage: 1350 -> "1,350 kg", 12400 -> "12.4k kg". */
export function formatVolume(kg: number): string {
  if (kg >= 10000) return `${(kg / 1000).toFixed(1)}k kg`;
  return `${Math.round(kg).toLocaleString()} kg`;
}

/** "3 × 8" / "3 × 8-12" / "3 sets" when no rep target was prescribed. */
export function formatTarget(e: {
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
}): string | null {
  if (!e.target_sets) return null;
  const { target_reps_min: lo, target_reps_max: hi } = e;
  if (lo && hi && lo !== hi) return `${e.target_sets} × ${lo}-${hi}`;
  const reps = lo ?? hi;
  return reps ? `${e.target_sets} × ${reps}` : `${e.target_sets} sets`;
}

/** Parses a weight/reps field, treating blank as "not entered" rather than 0. */
export function parseNum(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
