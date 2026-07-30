"use client";

import Link from "next/link";
import { useCallback } from "react";
import CycleOnboarding from "@/components/cycle/CycleOnboarding";
import CyclePaceBar from "@/components/cycle/CyclePaceBar";
import GoalCard from "@/components/cycle/GoalCard";
import WeekCard from "@/components/cycle/WeekCard";
import PageSkeleton from "@/components/ui/PageSkeleton";
import StatusPill from "@/components/ui/StatusPill";
import { cyclePace, daysLeft } from "@/lib/cycle";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { CurrentCycle, Week } from "@/types";

export default function CyclePage() {
  const {
    data: current,
    isLoading,
    error,
    mutate,
  } = useApiQuery<CurrentCycle>("/twelve-week/current");

  const cycle = current?.cycle ?? null;
  const { data: weeks = [] } = useApiQuery<Week[]>(
    cycle ? `/twelve-week/cycles/${cycle.id}/weeks` : null
  );

  const refresh = useCallback(() => {
    invalidate("/twelve-week");
    mutate();
  }, [mutate]);

  if (isLoading) return <PageSkeleton variant="detail" />;

  if (error && !current) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-zinc-500">Couldn&apos;t reach the server.</p>
        <button
          onClick={() => mutate()}
          className="pressable mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!cycle) return <CycleOnboarding onCreated={refresh} />;

  const pace = cyclePace(weeks);
  const left = daysLeft(current);
  const weekNo = current?.current_week_number ?? 1;

  return (
    <div className="stagger-children space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">12 Weeks</h1>
        <StatusPill value={cycle.status} />
      </header>

      {/* Identity + vision + pace */}
      <section className="rounded-xl border-2 border-indigo-200 px-5 py-4 dark:border-indigo-900">
        {cycle.identity_statement ? (
          <p className="text-base font-semibold leading-snug text-indigo-700 dark:text-indigo-300">
            “{cycle.identity_statement}”
          </p>
        ) : (
          <p className="text-sm text-zinc-400">No identity statement yet.</p>
        )}
        {cycle.vision && (
          <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {cycle.vision}
          </p>
        )}
        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs text-zinc-400">
            <span>
              Week {weekNo} of 12
              {left != null && ` · ${left} day${left === 1 ? "" : "s"} left`}
            </span>
            <span className="font-semibold">
              {pace === null ? "—" : `${Math.round(pace * 100)}% pace`}
            </span>
          </div>
          <CyclePaceBar score={pace} />
        </div>
      </section>

      {/* Goals */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Goals
        </h2>
        {(current?.goals ?? []).length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-400 dark:border-zinc-700">
            No goals yet.
          </p>
        ) : (
          (current?.goals ?? []).map((g, i) => (
            <GoalCard key={g.id} goal={g} index={i} onChange={refresh} />
          ))
        )}
      </section>

      {/* Week grid */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Weekly plans
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {weeks.map((w) => (
            <WeekCard key={w.id} week={w} isCurrent={w.week_number === weekNo} />
          ))}
        </div>
      </section>

      <div className="flex justify-center pt-2">
        <Link
          href="/cycle/review"
          className="pressable rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 hover:border-indigo-400 dark:border-zinc-800 dark:text-zinc-400"
        >
          12-week review →
        </Link>
      </div>
    </div>
  );
}
