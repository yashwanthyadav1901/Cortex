"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import CyclePaceBar from "@/components/cycle/CyclePaceBar";
import JournalField from "@/components/cycle/JournalField";
import StatusPill from "@/components/ui/StatusPill";
import { patch } from "@/lib/api";
import { cyclePace, scorePct } from "@/lib/cycle";
import { invalidate } from "@/lib/useApi";
import type { Cycle, Goal, Week } from "@/types";

export default function CycleReview({
  cycle,
  goals,
  weeks,
  onChange,
}: {
  cycle: Cycle;
  goals: Goal[];
  weeks: Week[];
  onChange: () => void;
}) {
  const router = useRouter();
  const [becameIdentity, setBecameIdentity] = useState(cycle.became_identity);
  const [completing, setCompleting] = useState(false);

  const pace = cyclePace(weeks);
  const goalsHit = goals.filter((g) => g.status === "done").length;

  async function save(patchBody: Record<string, string | boolean | null>) {
    await patch(`/twelve-week/cycles/${cycle.id}`, patchBody);
    onChange();
  }

  async function toggleIdentity() {
    const next = !becameIdentity;
    setBecameIdentity(next);
    await save({ became_identity: next });
  }

  async function completeCycle() {
    if (
      !confirm(
        "Mark this cycle complete? It moves to your history and you can start a fresh one."
      )
    )
      return;
    setCompleting(true);
    try {
      await patch(`/twelve-week/cycles/${cycle.id}`, { status: "completed" });
      invalidate("/twelve-week");
      router.push("/cycle");
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="stagger-children space-y-6">
      {/* Summary */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-400">Avg execution</p>
          <p className="mt-1 text-2xl font-bold">
            {pace === null ? "—" : `${scorePct(pace)}%`}
          </p>
          <div className="mt-2">
            <CyclePaceBar score={pace} />
          </div>
        </div>
        <div className="rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <p className="text-xs text-zinc-400">Goals hit</p>
          <p className="mt-1 text-2xl font-bold">
            {goalsHit}
            <span className="text-base font-medium text-zinc-400"> / {goals.length}</span>
          </p>
        </div>
      </section>

      {/* Goal outcomes */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Goal outcomes
        </h2>
        {goals.map((g) => (
          <div
            key={g.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800"
          >
            <span className="min-w-0 truncate text-sm font-medium">{g.title}</span>
            <StatusPill value={g.status} />
          </div>
        ))}
      </section>

      {/* Identity + reflection */}
      <section className="space-y-3 rounded-xl border border-zinc-200 px-4 py-4 dark:border-zinc-800">
        {cycle.identity_statement && (
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-zinc-500 dark:text-zinc-400">
              Did I become: “{cycle.identity_statement}”?
            </p>
            <button
              onClick={toggleIdentity}
              className={`pressable shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                becameIdentity
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {becameIdentity ? "Yes ✓" : "Not yet"}
            </button>
          </div>
        )}
        <JournalField
          label="Overall reflection"
          value={cycle.review_reflection}
          rows={3}
          placeholder="How did these 12 weeks go?"
          onSave={(v) => save({ review_reflection: v })}
        />
        <JournalField
          label="Biggest lessons"
          value={cycle.overall_lessons}
          rows={3}
          placeholder="What will you carry into the next cycle?"
          onSave={(v) => save({ overall_lessons: v })}
        />
      </section>

      <button
        onClick={completeCycle}
        disabled={completing}
        className="pressable w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        {completing ? "Completing…" : "Complete cycle & start a new one"}
      </button>
    </div>
  );
}
