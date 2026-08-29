"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  allExercises,
  EQUIPMENT_LABELS,
  MUSCLE_GROUP_LABELS,
  type Exercise,
} from "@/content/exercises";
import { post } from "@/lib/api";
import { useApiQuery } from "@/lib/useApi";
import type { CustomExercise } from "@/types";

/**
 * Add-an-exercise sheet: the curated catalog merged with your own additions.
 * When nothing matches what you typed, the search box itself becomes the
 * "create it" affordance — you're standing at a machine, not browsing a list.
 */
export default function ExercisePicker({
  onPick,
  onClose,
}: {
  onPick: (e: Exercise) => void;
  onClose: () => void;
}) {
  const { data: custom, mutate } = useApiQuery<CustomExercise[]>(
    "/gym/exercises/custom"
  );
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const list = useMemo(() => allExercises(custom ?? []), [custom]);
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      q
        ? list.filter(
            (e) =>
              e.name.toLowerCase().includes(q) ||
              MUSCLE_GROUP_LABELS[e.group].toLowerCase().includes(q)
          )
        : list,
    [list, q]
  );

  async function createCustom() {
    const name = query.trim();
    if (!name || saving) return;
    setSaving(true);
    try {
      const created = await post<CustomExercise>("/gym/exercises/custom", {
        name,
      });
      await mutate();
      onPick({
        slug: created.slug,
        name: created.name,
        group: "full_body",
        equipment: "bodyweight",
      });
    } finally {
      setSaving(false);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Add an exercise"
        className="animate-toast-in relative flex max-h-[80vh] w-full flex-col rounded-t-2xl border border-zinc-200 bg-white sm:max-w-md sm:rounded-2xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="border-b border-zinc-100 p-3 dark:border-zinc-800">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search or type a new exercise…"
            className="w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-base outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {matches.length === 0 && (
            <button
              onClick={createCustom}
              disabled={saving}
              className="pressable w-full rounded-lg border border-dashed border-indigo-300 px-3 py-4 text-sm font-medium text-indigo-600 disabled:opacity-50 dark:border-indigo-800 dark:text-indigo-400"
            >
              {saving ? "Adding…" : `+ Add “${query.trim()}” as a new exercise`}
            </button>
          )}
          {matches.map((e) => (
            <button
              key={e.slug}
              onClick={() => onPick(e)}
              className="pressable flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <span className="min-w-0 flex-1 truncate text-sm">{e.name}</span>
              <span className="shrink-0 text-[10px] text-zinc-400 uppercase">
                {MUSCLE_GROUP_LABELS[e.group]} · {EQUIPMENT_LABELS[e.equipment]}
              </span>
            </button>
          ))}
        </div>

        <div className="border-t border-zinc-100 p-3 dark:border-zinc-800">
          <button
            onClick={onClose}
            className="pressable w-full rounded-lg border border-zinc-300 py-2.5 text-sm font-medium dark:border-zinc-700"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
