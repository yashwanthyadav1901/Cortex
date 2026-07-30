"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { allNodes, findNodeGlobal, PILLAR_LABELS, pillarToSlug, ROADMAPS } from "@/content";
import { patch, post } from "@/lib/api";
import { localDateStr } from "@/lib/dates";
import { invalidate, useApiQuery } from "@/lib/useApi";
import { useTodayList } from "@/lib/todayList";
import type { CurrentCycle, Pillar, Todo, TopicProgress } from "@/types";

type PlanItem =
  | { source: "todo"; key: string; id: string; title: string; overdue: boolean; isMit: boolean }
  | { source: "topic"; key: string; slug: string; title: string; href: string }
  | {
      source: "lead_action";
      key: string;
      id: string;
      title: string;
      auto: boolean;
      href: string | null;
    };

const SOURCE_TAG: Record<string, { label: string; cls: string }> = {
  todo: { label: "todo", cls: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400" },
  topic: { label: "topic", cls: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300" },
  lead_action: { label: "lead action", cls: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
};

function SourceTag({ source }: { source: string }) {
  const t = SOURCE_TAG[source];
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${t.cls}`}>
      {t.label}
    </span>
  );
}

/**
 * The unified "Today's plan" — one list merging due todos, focus topics
 * (localStorage), and this week's incomplete lead actions. Replaces the old
 * TodayFocus / TodayTasks / TomorrowPlan / carry-over / Up-next surfaces.
 */
export default function TodayPlan({
  current,
  progress,
}: {
  current: CurrentCycle | null | undefined;
  progress: Record<string, TopicProgress>;
}) {
  const today = localDateStr();
  const todayList = useTodayList();
  const { data: pending = [], mutate: mutateTodos } =
    useApiQuery<Todo[]>("/todos?status=pending");

  const [newTitle, setNewTitle] = useState("");
  const [picking, setPicking] = useState(false);
  const [topicQuery, setTopicQuery] = useState("");

  // Lead-action topic slugs already committed this week — so a focus-list topic
  // that's also a weekly target renders once (as the lead action).
  const leadTopicSlugs = useMemo(
    () =>
      new Set(
        (current?.current_week?.lead_actions ?? [])
          .filter((la) => la.kind === "topic" && la.target_slug)
          .map((la) => la.target_slug as string)
      ),
    [current]
  );

  const items = useMemo<PlanItem[]>(() => {
    const out: PlanItem[] = [];

    // due todos (≤ today)
    for (const t of pending) {
      if (t.due_date && t.due_date <= today) {
        out.push({
          source: "todo",
          key: `todo-${t.id}`,
          id: t.id,
          title: t.title,
          overdue: t.due_date < today,
          isMit: t.focus_date === today,
        });
      }
    }

    // focus topics (not done, not already a weekly lead-action target)
    for (const slug of todayList.slugs) {
      if (progress[slug]?.status === "done") continue;
      if (leadTopicSlugs.has(slug)) continue;
      const found = findNodeGlobal(slug);
      if (!found) continue;
      out.push({
        source: "topic",
        key: `topic-${slug}`,
        slug,
        title: found.node.title,
        href: `/roadmap/${pillarToSlug(found.pillar)}/${slug}`,
      });
    }

    // incomplete lead actions for the current week
    for (const la of current?.current_week?.lead_actions ?? []) {
      if (la.is_done) continue;
      let href: string | null = null;
      if (la.kind === "project" && la.target_slug) href = `/projects/${la.target_slug}`;
      else if (la.kind === "topic" && la.target_slug) {
        const found = findNodeGlobal(la.target_slug);
        if (found) href = `/roadmap/${pillarToSlug(found.pillar)}/${la.target_slug}`;
      }
      out.push({
        source: "lead_action",
        key: `la-${la.id}`,
        id: la.id,
        title: la.title,
        auto: la.kind === "topic" || la.kind === "project",
        href,
      });
    }

    // MIT / overdue first
    out.sort((a, b) => {
      const rank = (i: PlanItem) =>
        i.source === "todo" && i.isMit ? 0 : i.source === "todo" && i.overdue ? 1 : 2;
      return rank(a) - rank(b);
    });
    return out;
  }, [pending, todayList.slugs, progress, current, leadTopicSlugs, today]);

  const allTopics = useMemo(
    () =>
      (Object.keys(ROADMAPS) as Pillar[]).flatMap((p) =>
        allNodes(ROADMAPS[p]).map((n) => ({
          slug: n.slug,
          title: n.title,
          label: PILLAR_LABELS[p],
        }))
      ),
    []
  );
  const topicMatches = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    if (!q) return [];
    return allTopics
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) &&
          !todayList.slugs.includes(t.slug) &&
          progress[t.slug]?.status !== "done"
      )
      .slice(0, 8);
  }, [allTopics, topicQuery, todayList.slugs, progress]);

  async function completeTodo(id: string) {
    mutateTodos(
      pending.filter((t) => t.id !== id),
      false
    );
    await patch(`/todos/${id}`, { status: "done" });
    invalidate("/todos");
    invalidate("/twelve-week");
  }

  async function toggleMit(item: Extract<PlanItem, { source: "todo" }>) {
    await patch(`/todos/${item.id}`, { focus_date: item.isMit ? null : today });
    invalidate("/todos");
    invalidate("/twelve-week");
  }

  async function toggleLead(id: string, done: boolean) {
    await patch(`/twelve-week/lead-actions/${id}`, { done });
    invalidate("/twelve-week");
  }

  async function addTodo() {
    const title = newTitle.trim();
    if (!title) return;
    setNewTitle("");
    await post("/todos", { title, due_date: today });
    invalidate("/todos");
  }

  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
        Today&apos;s plan
      </h2>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-400 dark:border-zinc-700">
          Nothing queued for today. Add a task below.
        </p>
      ) : (
        <ul className="space-y-0.5">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              {/* checkbox */}
              {item.source === "todo" ? (
                <button
                  onClick={() => completeTodo(item.id)}
                  aria-label="Complete"
                  className="pressable mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-300 hover:border-emerald-400 dark:border-zinc-600"
                />
              ) : item.source === "lead_action" && !item.auto ? (
                <button
                  onClick={() => toggleLead(item.id, true)}
                  aria-label="Complete"
                  className="pressable mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-300 hover:border-emerald-400 dark:border-zinc-600"
                />
              ) : (
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-zinc-300 dark:border-zinc-600" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {"href" in item && item.href ? (
                    <Link href={item.href} className="min-w-0 truncate text-sm hover:underline">
                      {item.title}
                    </Link>
                  ) : (
                    <span className="min-w-0 truncate text-sm">{item.title}</span>
                  )}
                  {item.source === "todo" && item.overdue && (
                    <span className="shrink-0 text-xs font-medium text-rose-500">
                      overdue
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <SourceTag source={item.source} />
                  {item.source === "lead_action" && item.auto && (
                    <span className="text-[10px] text-zinc-400">auto</span>
                  )}
                </div>
              </div>

              {/* MIT star (todos only) */}
              {item.source === "todo" && (
                <button
                  onClick={() => toggleMit(item)}
                  aria-label={item.isMit ? "Unset MIT" : "Set as today's MIT"}
                  className={`pressable shrink-0 text-sm ${
                    item.isMit ? "text-amber-400" : "text-zinc-300 dark:text-zinc-600"
                  }`}
                >
                  ★
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* inline add todo */}
      <div className="mt-3 flex gap-2">
        <input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          placeholder="Add a task for today…"
          className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800"
        />
        {newTitle.trim() && (
          <button
            onClick={addTodo}
            className="pressable shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Add
          </button>
        )}
      </div>

      {/* add a focus topic to today */}
      {picking ? (
        <div className="mt-2 rounded-xl border border-zinc-200 p-2 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <input
              autoFocus
              value={topicQuery}
              onChange={(e) => setTopicQuery(e.target.value)}
              placeholder="Search topics…"
              className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-transparent px-2 py-1.5 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800"
            />
            <button
              onClick={() => {
                setPicking(false);
                setTopicQuery("");
              }}
              className="pressable ml-2 shrink-0 text-xs text-zinc-400"
            >
              Close
            </button>
          </div>
          {topicMatches.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {topicMatches.map((t) => (
                <li key={t.slug}>
                  <button
                    onClick={() => {
                      todayList.add(t.slug);
                      setTopicQuery("");
                    }}
                    className="pressable flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <span className="min-w-0 truncate text-sm">{t.title}</span>
                    <span className="shrink-0 text-[11px] text-zinc-400">{t.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <button
          onClick={() => setPicking(true)}
          className="pressable mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400"
        >
          + Add a focus topic
        </button>
      )}
    </section>
  );
}
