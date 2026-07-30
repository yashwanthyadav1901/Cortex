"use client";

import { useState } from "react";
import GoalForm, { type GoalDraft } from "@/components/cycle/GoalForm";
import { post } from "@/lib/api";
import { invalidate } from "@/lib/useApi";
import { formatLocalDate } from "@/lib/dates";
import type { Cycle } from "@/types";

const EMPTY_GOAL: GoalDraft = {
  title: "",
  why_it_matters: "",
  success_looks_like: "",
  deadline: "",
};

/** The upcoming Monday (or today if today is Monday). Cycles read best week-aligned. */
function nextMonday(): string {
  const d = new Date();
  const delta = (8 - d.getDay()) % 7; // Sun=0..Sat=6 → days until Monday
  d.setDate(d.getDate() + delta);
  return formatLocalDate(d);
}

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800";
const labelCls =
  "mb-1 block text-xs font-semibold tracking-wide text-zinc-400 uppercase";

export default function CycleOnboarding({ onCreated }: { onCreated?: () => void }) {
  const [identity, setIdentity] = useState("");
  const [vision, setVision] = useState("");
  const [startDate, setStartDate] = useState(nextMonday());
  const [goals, setGoals] = useState<GoalDraft[]>([
    { ...EMPTY_GOAL },
    { ...EMPTY_GOAL },
    { ...EMPTY_GOAL },
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filledGoals = goals.filter((g) => g.title.trim());
  const hasAtLeastOneGoal = filledGoals.length > 0;

  function updateGoal(i: number, draft: GoalDraft) {
    setGoals((prev) => prev.map((g, idx) => (idx === i ? draft : g)));
  }

  async function create() {
    if (!hasAtLeastOneGoal) return;
    setBusy(true);
    setError(null);
    try {
      const cycle = await post<Cycle>("/twelve-week/cycles", {
        identity_statement: identity.trim() || null,
        vision: vision.trim() || null,
        start_date: startDate,
      });
      for (const g of filledGoals) {
        await post(`/twelve-week/cycles/${cycle.id}/goals`, {
          title: g.title.trim(),
          why_it_matters: g.why_it_matters || null,
          success_looks_like: g.success_looks_like || null,
          deadline: g.deadline || null,
        });
      }
      invalidate("/twelve-week");
      onCreated?.();
    } catch {
      setError("Couldn't start the cycle. You may already have an active one.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stagger-children mx-auto max-w-lg space-y-8 py-6">
      <div className="text-center">
        <span className="text-5xl">🎯</span>
        <h1 className="mt-4 text-3xl font-bold">Start a 12-Week Year</h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Twelve weeks is your year. Pick who you&apos;re becoming and 1–3 goals
          worth the sprint.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Identity statement</label>
            <input
              className={inputCls}
              placeholder="I am a focused backend engineer who ships."
              value={identity}
              onChange={(e) => setIdentity(e.target.value)}
            />
            <p className="mt-1 text-xs text-zinc-400">
              Shown on your Today page every day.
            </p>
          </div>
          <div>
            <label className={labelCls}>Vision (optional)</label>
            <textarea
              className={inputCls}
              rows={2}
              placeholder="Where these 12 weeks are taking you"
              value={vision}
              onChange={(e) => setVision(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Start date</label>
            <input
              type="date"
              className={inputCls}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {goals.map((g, i) => (
        <div
          key={i}
          className="rounded-xl border border-zinc-200 px-5 py-4 dark:border-zinc-800"
        >
          <GoalForm
            index={i}
            initial={g}
            onChange={(draft) => updateGoal(i, draft)}
          />
        </div>
      ))}

      {error && <p className="text-sm text-rose-500">{error}</p>}

      <button
        onClick={create}
        disabled={busy || !hasAtLeastOneGoal}
        className="pressable w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        {busy ? "Starting…" : "Start my 12 weeks"}
      </button>
    </div>
  );
}
