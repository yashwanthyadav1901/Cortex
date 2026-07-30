"use client";

import Link from "next/link";
import { findNodeGlobal, pillarToSlug } from "@/content";
import type { LeadAction } from "@/types";

function CheckBox({
  checked,
  onClick,
  readOnly,
}: {
  checked: boolean;
  onClick?: () => void;
  readOnly?: boolean;
}) {
  const base =
    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-white transition";
  const cls = checked
    ? "border-emerald-500 bg-emerald-500"
    : "border-zinc-300 dark:border-zinc-600";
  return (
    <button
      onClick={readOnly ? undefined : onClick}
      aria-checked={checked}
      role="checkbox"
      disabled={readOnly}
      className={`${base} ${cls} ${readOnly ? "cursor-default opacity-90" : "pressable"}`}
    >
      {checked && (
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.3 3.3 6.8-6.8a1 1 0 011.4 0z"
            clipRule="evenodd"
          />
        </svg>
      )}
    </button>
  );
}

export default function LeadActionRow({
  leadAction: la,
  onToggle,
  onDelete,
}: {
  leadAction: LeadAction;
  onToggle: (done: boolean) => void;
  onDelete: () => void;
}) {
  const auto = la.kind === "topic" || la.kind === "project";

  let href: string | null = null;
  if (la.kind === "project" && la.target_slug) {
    href = `/projects/${la.target_slug}`;
  } else if (la.kind === "topic" && la.target_slug) {
    const found = findNodeGlobal(la.target_slug);
    if (found) href = `/roadmap/${pillarToSlug(found.pillar)}/${la.target_slug}`;
  }

  return (
    <li className="flex items-start gap-3 rounded-lg px-2 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-900">
      <CheckBox
        checked={la.is_done}
        readOnly={auto}
        onClick={() => onToggle(!la.done)}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {href ? (
            <Link
              href={href}
              className={`min-w-0 truncate text-sm hover:underline ${
                la.is_done ? "text-zinc-400 line-through" : ""
              }`}
            >
              {la.title}
            </Link>
          ) : (
            <span
              className={`min-w-0 truncate text-sm ${
                la.is_done ? "text-zinc-400 line-through" : ""
              }`}
            >
              {la.title}
            </span>
          )}
        </div>
        {auto && (
          <span className="text-[11px] text-zinc-400">
            {la.kind} · auto from progress
          </span>
        )}
      </div>
      <button
        onClick={onDelete}
        className="pressable shrink-0 rounded-md px-1.5 text-xs text-zinc-300 hover:text-rose-500 dark:text-zinc-600"
        aria-label="Delete lead action"
      >
        ✕
      </button>
    </li>
  );
}
