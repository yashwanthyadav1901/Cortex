import Link from "next/link";
import CyclePaceBar from "@/components/cycle/CyclePaceBar";
import { scorePct } from "@/lib/cycle";
import type { CurrentCycle } from "@/types";

/** Thin Today-page anchor: identity one-liner + week/pace. Links to /cycle. */
export default function CyclePaceAnchor({
  current,
}: {
  current: CurrentCycle | null | undefined;
}) {
  if (!current?.cycle) {
    return (
      <Link
        href="/cycle"
        className="pressable block rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-center text-sm font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400"
      >
        🎯 Start your first 12-week cycle →
      </Link>
    );
  }

  const { cycle, current_week: week, current_week_number: weekNo } = current;
  const score = week?.score ?? null;

  return (
    <Link
      href="/cycle"
      className="card-lift block rounded-xl border border-indigo-200 px-4 py-3 dark:border-indigo-900"
    >
      {cycle.identity_statement && (
        <p className="truncate text-sm font-semibold text-indigo-700 dark:text-indigo-300">
          “{cycle.identity_statement}”
        </p>
      )}
      <div className="mt-2 flex items-center gap-3">
        <span className="shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Week {weekNo ?? 1} of 12
        </span>
        <CyclePaceBar score={score} className="flex-1" />
        <span className="w-9 shrink-0 text-right text-xs font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
          {score === null ? "—" : `${scorePct(score)}%`}
        </span>
      </div>
    </Link>
  );
}
