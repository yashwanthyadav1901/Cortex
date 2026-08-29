"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import PageSkeleton from "@/components/ui/PageSkeleton";
import { FEATURE_META, setFeature, useFeatures } from "@/lib/features";
import type { FeatureFlags } from "@/types";

type Pending = (typeof FEATURE_META)[number];

export default function SettingsPage() {
  const { features, ready, isLoading } = useFeatures();
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState<keyof FeatureFlags | null>(null);

  async function toggle(meta: Pending, next: boolean) {
    // Enabling wipes the feature's data, so it goes through the dialog.
    // Disabling only hides it, and is reversible — no confirmation needed.
    if (next) {
      setPending(meta);
      return;
    }
    setBusy(meta.key);
    try {
      await setFeature(meta.key, false);
    } finally {
      setBusy(null);
    }
  }

  async function confirmEnable() {
    if (!pending) return;
    setBusy(pending.key);
    try {
      await setFeature(pending.key, true);
      setPending(null);
    } finally {
      setBusy(null);
    }
  }

  if (isLoading && !ready) return <PageSkeleton variant="detail" />;

  return (
    <div className="stagger-children space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Turn optional features on when you want them.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          Features
        </h2>
        {FEATURE_META.map((meta) => {
          const on = features[meta.key];
          return (
            <div
              key={meta.key}
              className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex items-start gap-3">
                <span className="text-xl leading-none">{meta.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{meta.label}</p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    {meta.blurb}
                  </p>
                </div>
                <button
                  role="switch"
                  aria-checked={on}
                  aria-label={`${on ? "Disable" : "Enable"} ${meta.label}`}
                  disabled={busy === meta.key}
                  onClick={() => toggle(meta, !on)}
                  className={`pressable relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50 ${
                    on ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-700"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                      on ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {!on && (
                <p className="mt-3 border-t border-zinc-100 pt-3 text-xs text-amber-600 dark:border-zinc-800 dark:text-amber-500">
                  Turning this on starts fresh — {meta.wipes.toLowerCase()}
                </p>
              )}
            </div>
          );
        })}
      </section>

      {pending && (
        <ConfirmEnable
          meta={pending}
          busy={busy === pending.key}
          onCancel={() => setPending(null)}
          onConfirm={confirmEnable}
        />
      )}
    </div>
  );
}

function ConfirmEnable({
  meta,
  busy,
  onCancel,
  onConfirm,
}: {
  meta: Pending;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  // Portalled to <body> for the same reason as TodoSheet: the page's
  // view-transition subtree would otherwise trap it under the bottom nav.
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-toast-in relative w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <h2 className="text-base font-semibold">
          Enable {meta.icon} {meta.label}?
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          It starts as if you&apos;ve never used it. {meta.wipes}
        </p>
        <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
          This can&apos;t be undone.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="pressable flex-1 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="pressable flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? "Clearing…" : "Clear & enable"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
