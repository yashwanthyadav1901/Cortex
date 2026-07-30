"use client";

import { useState } from "react";
import CyclePaceBar from "@/components/cycle/CyclePaceBar";
import LeadActionRow from "@/components/cycle/LeadActionRow";
import LeadActionTargetPicker, {
  type TargetPick,
} from "@/components/cycle/LeadActionTargetPicker";
import StatusPill from "@/components/ui/StatusPill";
import { del, patch, post } from "@/lib/api";
import { paceStatus, scorePct } from "@/lib/cycle";
import type { Week } from "@/types";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800";
const labelCls =
  "mb-1 block text-xs font-semibold tracking-wide text-zinc-400 uppercase";

/** Textarea that saves onBlur when its value changed. */
function AutoField({
  label,
  value,
  placeholder,
  rows = 2,
  onSave,
}: {
  label: string;
  value: string | null;
  placeholder?: string;
  rows?: number;
  onSave: (v: string) => void;
}) {
  const [text, setText] = useState(value ?? "");
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(value ?? "");
  }
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <textarea
        className={inputCls}
        rows={rows}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== (value ?? "")) onSave(text);
        }}
      />
    </div>
  );
}

export default function WeekDetail({
  week,
  onChange,
}: {
  week: Week;
  onChange: () => void;
}) {
  const [newTitle, setNewTitle] = useState("");
  const [picking, setPicking] = useState(false);

  async function saveWeek(patchBody: Record<string, string | null>) {
    await patch(`/twelve-week/weeks/${week.id}`, patchBody);
    onChange();
  }

  async function addFreeform() {
    const title = newTitle.trim();
    if (!title) return;
    setNewTitle("");
    await post(`/twelve-week/weeks/${week.id}/lead-actions`, {
      kind: "freeform",
      title,
    });
    onChange();
  }

  async function addTarget(pick: TargetPick) {
    setPicking(false);
    await post(`/twelve-week/weeks/${week.id}/lead-actions`, {
      kind: pick.kind,
      title: pick.title,
      target_slug: pick.target_slug,
      target_title: pick.target_title,
    });
    onChange();
  }

  async function toggle(id: string, done: boolean) {
    await patch(`/twelve-week/lead-actions/${id}`, { done });
    onChange();
  }

  async function removeAction(id: string) {
    await del(`/twelve-week/lead-actions/${id}`);
    onChange();
  }

  return (
    <div className="stagger-children space-y-6">
      {/* Score */}
      <section className="rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
            Execution score
          </span>
          <StatusPill value={paceStatus(week.score)} />
        </div>
        <CyclePaceBar score={week.score} />
        <p className="mt-1.5 text-xs text-zinc-400">
          {week.planned === 0
            ? "Add lead actions to start scoring."
            : `${week.completed} of ${week.planned} lead actions · ${scorePct(week.score)}% (85% = on track)`}
        </p>
      </section>

      {/* Planning: objectives */}
      <section>
        <AutoField
          label="Objectives"
          value={week.objectives}
          rows={3}
          placeholder="What this week is about"
          onSave={(v) => saveWeek({ objectives: v || null })}
        />
      </section>

      {/* Planning: lead actions */}
      <section>
        <h2 className={labelCls}>Lead actions</h2>
        {week.lead_actions.length > 0 ? (
          <ul className="mb-2 space-y-0.5">
            {week.lead_actions.map((la) => (
              <LeadActionRow
                key={la.id}
                leadAction={la}
                onToggle={(done) => toggle(la.id, done)}
                onDelete={() => removeAction(la.id)}
              />
            ))}
          </ul>
        ) : (
          <p className="mb-2 rounded-xl border border-dashed border-zinc-300 p-4 text-center text-sm text-zinc-400 dark:border-zinc-700">
            No lead actions yet.
          </p>
        )}

        <div className="flex gap-2">
          <input
            className={inputCls}
            placeholder="Add a tactic…"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addFreeform()}
          />
          <button
            onClick={addFreeform}
            disabled={!newTitle.trim()}
            className="pressable shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Add
          </button>
        </div>
        {picking ? (
          <div className="mt-2">
            <LeadActionTargetPicker onPick={addTarget} onClose={() => setPicking(false)} />
          </div>
        ) : (
          <button
            onClick={() => setPicking(true)}
            className="pressable mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400"
          >
            + Add a roadmap topic or project target
          </button>
        )}
      </section>

      {/* Review */}
      <section className="space-y-3 rounded-xl border border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Weekly review
        </h2>
        <AutoField
          label="What worked well"
          value={week.what_worked}
          onSave={(v) => saveWeek({ what_worked: v || null })}
        />
        <AutoField
          label="What needs improvement"
          value={week.to_improve}
          onSave={(v) => saveWeek({ to_improve: v || null })}
        />
        <AutoField
          label="Biggest lesson"
          value={week.biggest_lesson}
          onSave={(v) => saveWeek({ biggest_lesson: v || null })}
        />
      </section>
    </div>
  );
}
