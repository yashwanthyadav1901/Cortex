"use client";

import { useMemo, useState } from "react";
import { allNodes, PILLAR_LABELS, PROJECTS, ROADMAPS } from "@/content";
import type { LeadActionKind, Pillar } from "@/types";

export interface TargetPick {
  kind: LeadActionKind; // "topic" | "project"
  title: string;
  target_slug: string;
  target_title: string | null; // set for projects (DB match key)
}

interface Choice {
  kind: "topic" | "project";
  slug: string;
  title: string;
  pillarLabel: string;
}

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800";

/** Search-and-pick a roadmap topic or a project as a weekly lead-action target. */
export default function LeadActionTargetPicker({
  onPick,
  onClose,
}: {
  onPick: (pick: TargetPick) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"topic" | "project">("topic");
  const [q, setQ] = useState("");

  const choices = useMemo<Choice[]>(() => {
    if (tab === "topic") {
      return (Object.keys(ROADMAPS) as Pillar[]).flatMap((p) =>
        allNodes(ROADMAPS[p]).map((n) => ({
          kind: "topic" as const,
          slug: n.slug,
          title: n.title,
          pillarLabel: PILLAR_LABELS[p],
        }))
      );
    }
    return PROJECTS.map((p) => ({
      kind: "project" as const,
      slug: p.slug,
      title: p.title,
      pillarLabel: PILLAR_LABELS[p.pillar],
    }));
  }, [tab]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle
      ? choices.filter((c) => c.title.toLowerCase().includes(needle))
      : choices;
    return list.slice(0, 60);
  }, [choices, q]);

  function pick(c: Choice) {
    onPick({
      kind: c.kind,
      title: c.title,
      target_slug: c.slug,
      target_title: c.kind === "project" ? c.title : null,
    });
  }

  return (
    <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex gap-1">
          {(["topic", "project"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pressable rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                tab === t
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {t}s
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          className="pressable rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Close
        </button>
      </div>
      <input
        autoFocus
        className={inputCls}
        placeholder={`Search ${tab}s…`}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="mt-2 max-h-64 space-y-0.5 overflow-y-auto">
        {filtered.map((c) => (
          <li key={`${c.kind}-${c.slug}`}>
            <button
              onClick={() => pick(c)}
              className="pressable flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <span className="min-w-0 truncate text-sm">{c.title}</span>
              <span className="shrink-0 text-[11px] text-zinc-400">
                {c.pillarLabel}
              </span>
            </button>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="px-2 py-3 text-center text-xs text-zinc-400">
            No matches.
          </li>
        )}
      </ul>
    </div>
  );
}
