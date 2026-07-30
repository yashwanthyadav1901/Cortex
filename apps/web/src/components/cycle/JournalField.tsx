"use client";

import { useState } from "react";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-transparent px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none dark:border-zinc-800";

/** Autosaving journal textarea — saves onBlur when the value changed. */
export default function JournalField({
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
  onSave: (v: string | null) => void;
}) {
  const [text, setText] = useState(value ?? "");
  // Reset the field when the underlying server value changes (e.g. switching
  // day/week) — render-phase sync, per React's "adjusting state on prop change".
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(value ?? "");
  }
  return (
    <div>
      <label className="mb-1 block text-xs font-semibold tracking-wide text-zinc-400 uppercase">
        {label}
      </label>
      <textarea
        className={inputCls}
        rows={rows}
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== (value ?? "")) onSave(text || null);
        }}
      />
    </div>
  );
}
