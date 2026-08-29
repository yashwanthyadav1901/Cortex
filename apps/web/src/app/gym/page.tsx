"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { patch, post } from "@/lib/api";
import { formatVolume } from "@/lib/gym";
import { invalidate, useApiQuery } from "@/lib/useApi";
import type { GymDayStatus, GymToday, WorkoutSession } from "@/types";

export default function GymPage() {
  const router = useRouter();
  const { data, isLoading, mutate } = useApiQuery<GymToday>("/gym/today");
  const { data: recent } = useApiQuery<WorkoutSession[]>("/gym/sessions?limit=5");
  const [starting, setStarting] = useState(false);

  async function start(routineDayId?: string) {
    setStarting(true);
    try {
      const s = await post<WorkoutSession>("/gym/sessions", {
        routine_day_id: routineDayId ?? null,
      });
      await invalidate("/gym");
      router.push(`/gym/session/${s.id}`);
    } finally {
      setStarting(false);
    }
  }

  async function setStatus(status: GymDayStatus, skip_reason?: string) {
    if (!data) return;
    await patch(`/gym/days/${data.log_date}`, { status, skip_reason: skip_reason ?? null });
    mutate();
  }

  if (isLoading && !data) return <PageSkeleton variant="dashboard" />;
  if (!data) return <p className="text-sm text-zinc-400">Couldn&apos;t load.</p>;

  const { day, active_session: active, routine, suggested_day: suggested } = data;

  return (
    <div className="stagger-children space-y-6">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Gym</h1>
        <div className="flex shrink-0 items-center gap-2">
          {day?.status === "trained" && (
            <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              🏋️ Trained
            </span>
          )}
          <Link
            href="/gym/routines"
            className="pressable rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium dark:border-zinc-800"
          >
            {routine ? "Routine" : "Set up"}
          </Link>
        </div>
      </header>

      {/* An in-progress session outranks everything else on the page. */}
      {active ? (
        <Link
          href={`/gym/session/${active.id}`}
          className="pressable block rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-800 dark:bg-indigo-950/50"
        >
          <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
            In progress
          </p>
          <p className="mt-1 text-lg font-bold">{active.title}</p>
          <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
            {active.completed_sets}/{active.working_sets} sets ·{" "}
            {formatVolume(active.volume_kg)} — tap to resume
          </p>
        </Link>
      ) : (
        <section className="space-y-2">
          {suggested ? (
            <button
              onClick={() => start(suggested.id)}
              disabled={starting}
              className="pressable w-full rounded-xl bg-indigo-600 p-4 text-left text-white disabled:opacity-50"
            >
              <p className="text-xs font-semibold tracking-wide uppercase opacity-80">
                Up next {routine ? `· ${routine.name}` : ""}
              </p>
              <p className="mt-1 text-lg font-bold">{suggested.name}</p>
              <p className="mt-0.5 text-sm opacity-90">
                {suggested.exercises.length} exercise
                {suggested.exercises.length === 1 ? "" : "s"} — tap to start
              </p>
            </button>
          ) : (
            <Link
              href="/gym/routines"
              className="pressable block rounded-xl border border-dashed border-zinc-300 p-5 text-center dark:border-zinc-700"
            >
              <p className="text-sm font-medium">Build a routine</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Pick a template and your sessions come pre-filled. Or start
                freestyle below and add exercises as you go.
              </p>
            </Link>
          )}
          <button
            onClick={() => start()}
            disabled={starting}
            className="pressable w-full rounded-xl border border-zinc-200 py-3 text-sm font-medium disabled:opacity-50 dark:border-zinc-800"
          >
            {starting ? "Starting…" : "Start a freestyle session"}
          </button>
        </section>
      )}

      <DailyRecord day={day} logDate={data.log_date} onSaved={mutate} />

      {/* Rest and skip are only offered on a day you haven't trained. */}
      {day?.status !== "trained" && !active && (
        <RestOrSkip status={day?.status ?? null} reason={day?.skip_reason ?? null} onSet={setStatus} />
      )}

      {recent && recent.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
            Recent
          </h2>
          <div className="space-y-2">
            {recent.map((s) => (
              <Link
                key={s.id}
                href={`/gym/session/${s.id}`}
                className="pressable flex items-center justify-between rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{s.title}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {new Date(s.started_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                    {s.duration_minutes !== null && ` · ${s.duration_minutes} min`}
                  </p>
                </div>
                <span className="shrink-0 text-sm tabular-nums text-zinc-400">
                  {formatVolume(s.volume_kg)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Protein and bodyweight — logged whether or not you trained, which is why
 *  they live on the day rather than the session. */
function DailyRecord({
  day,
  logDate,
  onSaved,
}: {
  day: GymToday["day"];
  logDate: string;
  onSaved: () => void;
}) {
  const [weight, setWeight] = useState(day?.bodyweight_kg?.toString() ?? "");

  // Same render-time sync as SetRow: only reset the field when the stored
  // weight actually changed, so it can't clobber what you're typing.
  const stored = day?.bodyweight_kg ?? null;
  const [synced, setSynced] = useState(stored);
  if (synced !== stored) {
    setSynced(stored);
    setWeight(stored?.toString() ?? "");
  }

  async function save(body: Record<string, unknown>) {
    await patch(`/gym/days/${logDate}`, body);
    onSaved();
  }

  return (
    <section className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">Protein</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Did you hit it today?
          </p>
        </div>
        <button
          role="switch"
          aria-checked={Boolean(day?.protein_hit)}
          aria-label="Protein hit today"
          onClick={() => save({ protein_hit: !day?.protein_hit })}
          className={`pressable relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
            day?.protein_hit ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-700"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
              day?.protein_hit ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <div className="min-w-0">
          <p className="text-sm font-semibold">Bodyweight</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Leave blank on days you don&apos;t weigh in.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            inputMode="decimal"
            value={weight}
            placeholder="—"
            onChange={(e) => setWeight(e.target.value)}
            onBlur={() => {
              const t = weight.trim();
              const next = t === "" ? null : Number(t);
              if (next !== null && !Number.isFinite(next)) return;
              if (next === (day?.bodyweight_kg ?? null)) return;
              save({ bodyweight_kg: next });
            }}
            aria-label="Bodyweight in kilograms"
            className="w-20 rounded-lg border border-zinc-200 px-2 py-2 text-center text-base tabular-nums outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <span className="text-xs text-zinc-400">kg</span>
        </div>
      </div>
    </section>
  );
}

function RestOrSkip({
  status,
  reason,
  onSet,
}: {
  status: GymDayStatus | null;
  reason: string | null;
  onSet: (s: GymDayStatus, r?: string) => void;
}) {
  const [skipping, setSkipping] = useState(false);
  const [text, setText] = useState(reason ?? "");

  if (status === "skipped" && !skipping) {
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-400">
          Skipped today
        </p>
        {reason && (
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-500">{reason}</p>
        )}
        <button
          onClick={() => setSkipping(true)}
          className="pressable mt-3 text-xs font-medium text-amber-700 underline dark:text-amber-500"
        >
          Change
        </button>
      </section>
    );
  }

  if (status === "rest" && !skipping) {
    return (
      <section className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <p className="text-sm font-semibold">Rest day</p>
        <button
          onClick={() => setSkipping(true)}
          className="pressable mt-2 text-xs font-medium text-zinc-500 underline"
        >
          Change
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <p className="text-sm font-semibold">Not training today?</p>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        A planned rest day isn&apos;t a miss — only skips count against you.
      </p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Reason (optional, for skips)"
        className="mt-3 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
      />
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => {
            onSet("rest");
            setSkipping(false);
          }}
          className="pressable flex-1 rounded-lg border border-zinc-300 py-2 text-sm font-medium dark:border-zinc-700"
        >
          Rest day
        </button>
        <button
          onClick={() => {
            onSet("skipped", text.trim() || undefined);
            setSkipping(false);
          }}
          className="pressable flex-1 rounded-lg bg-amber-600 py-2 text-sm font-semibold text-white hover:bg-amber-700"
        >
          Skipped
        </button>
      </div>
    </section>
  );
}
