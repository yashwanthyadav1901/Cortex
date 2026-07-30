// 12 Week Year helpers — score→status, pace, and week-window math.
// Score is a fraction 0..1 (or null when nothing is planned).

import { localDateStr } from "@/lib/dates";
import type { CurrentCycle, Week } from "@/types";

export type PaceStatus = "on_track" | "at_risk" | "behind";

/** 12 Week Year benchmark: 85% execution = winning. */
export function paceStatus(score: number | null): PaceStatus {
  if (score === null) return "behind";
  if (score >= 0.85) return "on_track";
  if (score >= 0.6) return "at_risk";
  return "behind";
}

export function scorePct(score: number | null): number {
  return score === null ? 0 : Math.round(score * 100);
}

/** Cumulative pace across all completed + current weeks (planned vs done). */
export function cyclePace(weeks: Week[]): number | null {
  const planned = weeks.reduce((s, w) => s + w.planned, 0);
  const completed = weeks.reduce((s, w) => s + w.completed, 0);
  if (planned === 0) return null;
  return completed / planned;
}

/** Whether a lead action's target links to trackable content. */
export function isAutoAction(kind: string): boolean {
  return kind === "topic" || kind === "project";
}

/** Days remaining in the active cycle (>= 0), or null if no cycle. */
export function daysLeft(current: CurrentCycle | null | undefined): number | null {
  if (!current?.cycle) return null;
  const today = localDateStr();
  const end = current.cycle.end_date;
  if (today >= end) return 0;
  const [ty, tm, td] = today.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const ms = new Date(ey, em - 1, ed).getTime() - new Date(ty, tm - 1, td).getTime();
  return Math.max(0, Math.round(ms / 86_400_000));
}
