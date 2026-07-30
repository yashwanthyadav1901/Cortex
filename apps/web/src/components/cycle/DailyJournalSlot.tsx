"use client";

import Link from "next/link";
import JournalField from "@/components/cycle/JournalField";
import { patch } from "@/lib/api";
import { localDateStr } from "@/lib/dates";
import { useApiQuery } from "@/lib/useApi";
import { useTimeOfDay } from "@/lib/useTimeOfDay";
import type { DailyEntry } from "@/types";

/**
 * The one time-of-day-aware journal card on Today: morning intention before
 * noon, evening reflection after. Only renders when there's an active cycle
 * (the daily endpoint needs a cycle to attach to).
 */
export default function DailyJournalSlot({ hasCycle }: { hasCycle: boolean }) {
  const today = localDateStr();
  const { slot, setManual, mounted } = useTimeOfDay();

  const { data: entry, mutate } = useApiQuery<DailyEntry>(
    hasCycle ? `/twelve-week/daily/${today}` : null
  );

  if (!hasCycle) return null;

  async function save(patchBody: Record<string, string | null>) {
    // Optimistic: fold the change in immediately, revalidate after.
    if (entry) mutate({ ...entry, ...patchBody } as DailyEntry, false);
    await patch(`/twelve-week/daily/${today}`, patchBody);
    mutate();
  }

  const other = slot === "morning" ? "evening" : "morning";

  return (
    <section className="rounded-xl border border-zinc-200 px-4 py-4 dark:border-zinc-800">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <span>{slot === "morning" ? "🌅" : "🌙"}</span>
          {slot === "morning" ? "Morning intention" : "Evening reflection"}
        </h2>
        <button
          onClick={() => setManual(other)}
          className="pressable text-xs font-medium text-zinc-400 hover:text-indigo-500"
        >
          {slot === "morning" ? "Reflect on today →" : "← Plan the day"}
        </button>
      </div>

      {!mounted || !entry ? (
        <div className="h-24 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
      ) : slot === "morning" ? (
        <div className="space-y-3">
          <JournalField
            label="Why does today matter?"
            value={entry.why_today_matters}
            onSave={(v) => save({ why_today_matters: v })}
          />
          <JournalField
            label="Today is a win if…"
            value={entry.win_if}
            onSave={(v) => save({ win_if: v })}
          />
          <JournalField
            label="Obstacles I expect"
            value={entry.obstacles_expected}
            onSave={(v) => save({ obstacles_expected: v })}
          />
        </div>
      ) : (
        <div className="space-y-3">
          {/* MIT status — derived from todos flagged for today */}
          <div className="rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
            {entry.mit_total === 0 ? (
              <p className="text-xs text-zinc-400">
                No MIT set for today.{" "}
                <Link href="/todos" className="text-indigo-500 underline">
                  Star a todo
                </Link>{" "}
                to make it your Most Important Task.
              </p>
            ) : (
              <p className="text-sm font-medium">
                {entry.mit_done ? "✅" : "⏳"} MIT: {entry.mit_completed}/
                {entry.mit_total} done
                {entry.mit_done && (
                  <span className="ml-1 text-emerald-600 dark:text-emerald-400">
                    — nailed it
                  </span>
                )}
              </p>
            )}
          </div>
          <JournalField
            label="Wins today"
            value={entry.wins}
            onSave={(v) => save({ wins: v })}
          />
          <JournalField
            label="What slowed me down"
            value={entry.what_slowed_me}
            onSave={(v) => save({ what_slowed_me: v })}
          />
          <JournalField
            label="One thing I'll improve tomorrow"
            value={entry.improve_tomorrow}
            onSave={(v) => save({ improve_tomorrow: v })}
          />
        </div>
      )}
    </section>
  );
}
