"use client";

import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import ExerciseCard from "@/components/gym/ExerciseCard";
import ExercisePicker from "@/components/gym/ExercisePicker";
import PageSkeleton from "@/components/ui/PageSkeleton";
import type { Exercise } from "@/content/exercises";
import { del, patch, post } from "@/lib/api";
import { formatVolume, sessionVolume, setCounts } from "@/lib/gym";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { SessionSet, WorkoutSession } from "@/types";

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const key = `/gym/sessions/${id}`;
  const { data: session, isLoading, mutate } = useApiQuery<WorkoutSession>(key);
  const [picking, setPicking] = useState(false);
  const [finishing, setFinishing] = useState(false);

  /**
   * Optimistic set write. Tapping through sets has to feel instant, so the
   * cached session is patched locally first and the request follows; the
   * response replaces it. On failure SWR revalidates and the row snaps back —
   * `api()` has already surfaced the error toast.
   */
  async function patchSet(setId: string, body: Partial<SessionSet>) {
    if (!session) return;
    const optimistic: WorkoutSession = {
      ...session,
      exercises: session.exercises.map((e) => ({
        ...e,
        sets: e.sets.map((s) => (s.id === setId ? { ...s, ...body } : s)),
      })),
    };
    await mutate(
      async () => {
        await patch<SessionSet>(`/gym/sets/${setId}`, body);
        return undefined as unknown as WorkoutSession;
      },
      { optimisticData: optimistic, rollbackOnError: true, revalidate: true }
    );
  }

  async function addSet(exerciseId: string) {
    // Inherit the last set's weight — the next set is nearly always the same
    // load, and re-typing it every time is the main friction in logging.
    const ex = session?.exercises.find((e) => e.id === exerciseId);
    const prev = ex?.sets[ex.sets.length - 1];
    await post(`/gym/session-exercises/${exerciseId}/sets`, {
      weight_kg: prev?.weight_kg ?? null,
      target_reps: prev?.target_reps ?? null,
    });
    mutate();
  }

  async function addExercise(e: Exercise) {
    setPicking(false);
    await post(`/gym/sessions/${id}/exercises`, {
      exercise_slug: e.slug,
      exercise_name: e.name,
      target_sets: 3,
    });
    mutate();
  }

  async function finish() {
    setFinishing(true);
    try {
      await post(`/gym/sessions/${id}/finish`);
      await invalidate("/gym");
      router.push("/gym");
    } finally {
      setFinishing(false);
    }
  }

  if (isLoading && !session) return <PageSkeleton variant="detail" />;
  if (!session)
    return <p className="py-16 text-center text-sm text-zinc-400">Session not found.</p>;

  const volume = sessionVolume(session);
  const { done, total } = setCounts(session);
  const allDone = total > 0 && done === total;

  return (
    <div className="space-y-4 pb-28">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{session.title}</h1>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {session.in_progress
              ? "In progress"
              : `Finished · ${session.duration_minutes} min`}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums">{formatVolume(volume)}</p>
          <p
            className={`text-xs tabular-nums ${
              allDone ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"
            }`}
          >
            {done}/{total} sets
          </p>
        </div>
      </header>

      {session.exercises.length === 0 && (
        <p className="rounded-xl border border-dashed border-zinc-300 py-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Nothing logged yet — add your first exercise.
        </p>
      )}

      {session.exercises.map((ex) => (
        <ExerciseCard
          key={ex.id}
          exercise={ex}
          onPatchSet={patchSet}
          onDeleteSet={async (setId) => {
            await del(`/gym/sets/${setId}`);
            mutate();
          }}
          onAddSet={() => addSet(ex.id)}
          onRemove={async () => {
            await del(`/gym/session-exercises/${ex.id}`);
            mutate();
          }}
        />
      ))}

      <button
        onClick={() => setPicking(true)}
        className="pressable w-full rounded-xl border border-dashed border-zinc-300 py-3 text-sm font-medium text-zinc-500 hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400"
      >
        + Add exercise
      </button>

      {/* Pinned above the bottom nav so finishing is always one tap away,
          however far down the session you've scrolled. */}
      {session.in_progress && (
        <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 px-4 md:bottom-4">
          <div className="mx-auto max-w-2xl">
            <button
              onClick={finish}
              disabled={finishing}
              className="pressable w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-semibold text-white shadow-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {finishing ? "Finishing…" : "Finish workout"}
            </button>
          </div>
        </div>
      )}

      {picking && (
        <ExercisePicker onPick={addExercise} onClose={() => setPicking(false)} />
      )}
    </div>
  );
}
