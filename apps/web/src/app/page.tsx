"use client";

import ActivityHeatmap from "@/components/ActivityHeatmap";
import ChallengeCard from "@/components/ChallengeCard";
import DeepThought from "@/components/DeepThought";
import SavedList from "@/components/SavedList";
import CountUp from "@/components/ui/CountUp";
import PageSkeleton from "@/components/ui/PageSkeleton";
import CyclePaceAnchor from "@/components/cycle/CyclePaceAnchor";
import DailyJournalSlot from "@/components/cycle/DailyJournalSlot";
import TodayPlan from "@/components/cycle/TodayPlan";
import { useApiQuery } from "@/lib/useApi";
import type { CurrentCycle, Streak, TopicProgress } from "@/types";

export default function Dashboard() {
  const {
    data: streak = null,
    error: streakError,
    isLoading: streakLoading,
    mutate: mutateStreak,
  } = useApiQuery<Streak>("/streak");
  const {
    data: progressData,
    error: progressError,
    isLoading: progressLoading,
  } = useApiQuery<Record<string, TopicProgress>>("/progress");
  const { data: current } = useApiQuery<CurrentCycle>("/twelve-week/current");

  const progress = progressData ?? {};
  const loading = streakLoading || progressLoading;
  const error = streakError || progressError;

  if (loading) return <PageSkeleton variant="dashboard" />;

  // Failed before anything loaded: show a retry screen instead of a
  // misleading empty dashboard. Later failures fall back to the toast.
  if (error && !streak) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-zinc-500">Couldn&apos;t reach the server.</p>
        <button
          onClick={() => mutateStreak()}
          className="pressable mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="stagger-children space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Today</h1>
        {streak && (
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${
              streak.active_today
                ? "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400"
                : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            🔥 <CountUp value={streak.current_streak} /> day
            {streak.current_streak === 1 ? "" : "s"}
          </div>
        )}
      </header>

      <CyclePaceAnchor current={current} />

      <DeepThought />

      <DailyJournalSlot hasCycle={Boolean(current?.cycle)} />

      <TodayPlan current={current} progress={progress} />

      <ChallengeCard />

      <SavedList />

      <ActivityHeatmap />
    </div>
  );
}
