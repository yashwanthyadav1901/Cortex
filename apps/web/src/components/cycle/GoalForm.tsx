"use client";

import { useState } from "react";

export interface GoalDraft {
  title: string;
  why_it_matters: string;
  success_looks_like: string;
  deadline: string; // YYYY-MM-DD or ""
}

const EMPTY: GoalDraft = {
  title: "",
  why_it_matters: "",
  success_looks_like: "",
  deadline: "",
};

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800";
const labelCls =
  "mb-1 block text-xs font-semibold tracking-wide text-zinc-400 uppercase";

/** Controlled goal editor. Used by onboarding and inline goal edit. */
export default function GoalForm({
  initial,
  index,
  onChange,
  onSubmit,
  onCancel,
  submitLabel = "Save",
}: {
  initial?: Partial<GoalDraft>;
  index?: number;
  onChange?: (draft: GoalDraft) => void;
  onSubmit?: (draft: GoalDraft) => void | Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const [draft, setDraft] = useState<GoalDraft>({ ...EMPTY, ...initial });
  const [busy, setBusy] = useState(false);

  function set<K extends keyof GoalDraft>(key: K, value: GoalDraft[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    onChange?.(next);
  }

  async function submit() {
    if (!draft.title.trim() || !onSubmit) return;
    setBusy(true);
    try {
      await onSubmit(draft);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label className={labelCls}>
          {index != null ? `Goal ${index + 1}` : "Goal"}
        </label>
        <input
          className={inputCls}
          placeholder="What will you achieve?"
          value={draft.title}
          onChange={(e) => set("title", e.target.value)}
        />
      </div>
      <div>
        <label className={labelCls}>Why it matters</label>
        <textarea
          className={inputCls}
          rows={2}
          placeholder="The reason this is worth 12 weeks"
          value={draft.why_it_matters}
          onChange={(e) => set("why_it_matters", e.target.value)}
        />
      </div>
      <div>
        <label className={labelCls}>What success looks like</label>
        <textarea
          className={inputCls}
          rows={2}
          placeholder="How you'll know you hit it"
          value={draft.success_looks_like}
          onChange={(e) => set("success_looks_like", e.target.value)}
        />
      </div>
      <div>
        <label className={labelCls}>Deadline</label>
        <input
          type="date"
          className={inputCls}
          value={draft.deadline}
          onChange={(e) => set("deadline", e.target.value)}
        />
      </div>
      {onSubmit && (
        <div className="flex gap-2">
          <button
            onClick={submit}
            disabled={busy || !draft.title.trim()}
            className="pressable rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitLabel}
          </button>
          {onCancel && (
            <button
              onClick={onCancel}
              className="pressable rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
            >
              Cancel
            </button>
          )}
        </div>
      )}
    </div>
  );
}
