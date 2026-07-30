"use client";

import Link from "next/link";
import { useCallback } from "react";
import CycleReview from "@/components/cycle/CycleReview";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { CurrentCycle, Week } from "@/types";

export default function CycleReviewPage() {
  const { data: current, isLoading, mutate } =
    useApiQuery<CurrentCycle>("/twelve-week/current");
  const cycleId = current?.cycle?.id ?? null;
  const { data: weeks = [] } = useApiQuery<Week[]>(
    cycleId ? `/twelve-week/cycles/${cycleId}/weeks` : null
  );

  const refresh = useCallback(() => {
    invalidate("/twelve-week");
    mutate();
  }, [mutate]);

  if (isLoading) return <PageSkeleton variant="detail" />;

  if (!current?.cycle) {
    return (
      <p className="py-16 text-center text-sm text-zinc-400">
        No active cycle to review.{" "}
        <Link href="/cycle" className="text-indigo-500 underline">
          Start one
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <Link
          href="/cycle"
          className="pressable text-xs font-medium text-zinc-400 hover:text-indigo-500"
        >
          ← 12 Weeks
        </Link>
        <h1 className="mt-1 text-2xl font-bold">12-Week Review</h1>
      </header>
      <CycleReview
        cycle={current.cycle}
        goals={current.goals}
        weeks={weeks}
        onChange={refresh}
      />
    </div>
  );
}
