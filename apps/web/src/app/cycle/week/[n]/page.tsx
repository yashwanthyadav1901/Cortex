"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback } from "react";
import WeekDetail from "@/components/cycle/WeekDetail";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { CurrentCycle, Week } from "@/types";

export default function WeekDetailPage() {
  const params = useParams<{ n: string }>();
  const n = Number(params.n);

  const { data: current, isLoading } =
    useApiQuery<CurrentCycle>("/twelve-week/current");
  const cycleId = current?.cycle?.id ?? null;

  const { data: weeks, mutate } = useApiQuery<Week[]>(
    cycleId ? `/twelve-week/cycles/${cycleId}/weeks` : null
  );

  const refresh = useCallback(() => {
    invalidate("/twelve-week");
    mutate();
  }, [mutate]);

  if (isLoading || (cycleId && !weeks)) return <PageSkeleton variant="detail" />;

  if (!current?.cycle) {
    return (
      <p className="py-16 text-center text-sm text-zinc-400">
        No active cycle.{" "}
        <Link href="/cycle" className="text-indigo-500 underline">
          Start one
        </Link>
      </p>
    );
  }

  const week = (weeks ?? []).find((w) => w.week_number === n);
  if (!Number.isInteger(n) || n < 1 || n > 12 || !week) {
    return (
      <p className="py-16 text-center text-sm text-zinc-400">
        Week not found.{" "}
        <Link href="/cycle" className="text-indigo-500 underline">
          Back to 12 Weeks
        </Link>
      </p>
    );
  }

  const isCurrent = current.current_week_number === n;

  return (
    <div className="space-y-5">
      <header>
        <Link
          href="/cycle"
          className="pressable text-xs font-medium text-zinc-400 hover:text-indigo-500"
        >
          ← 12 Weeks
        </Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold">
          Week {n}
          {isCurrent && (
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">
              current
            </span>
          )}
        </h1>
      </header>
      <WeekDetail week={week} onChange={refresh} />
    </div>
  );
}
