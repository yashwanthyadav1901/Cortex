"use client";

import { put } from "./api";
import { invalidate, mutate, useApiQuery } from "./useApi";
import type { FeatureFlags } from "@/types";

export const FEATURES_KEY = "/settings/features";

/** Optional features are off until turned on in /settings. */
export const FEATURE_DEFAULTS: FeatureFlags = {
  twelve_week: false,
  seventy_five_hard: false,
  gym: false,
};

export const FEATURE_META = [
  {
    key: "twelve_week" as const,
    label: "12 Week Year",
    icon: "🎯",
    blurb:
      "Treat 12 weeks as a year: an identity statement, 1–3 goals, weekly lead actions, and a daily journal.",
    wipes:
      "Deletes every cycle, goal, week plan, lead action and journal entry. Your todos stay — they just lose their goal link.",
  },
  {
    key: "seventy_five_hard" as const,
    label: "75 Hard",
    icon: "💪",
    blurb: "A 75-day streak of seven daily non-negotiables, with levels and milestones.",
    wipes: "Deletes every logged challenge day, so the streak restarts at day 1.",
  },
  {
    key: "gym" as const,
    label: "Gym",
    icon: "🏋️",
    blurb:
      "Build a routine, log every set against it, and track lift progression, bodyweight and protein.",
    wipes:
      "Deletes every routine, logged session and set, plus your bodyweight, protein and skip history.",
  },
];

/**
 * Feature flags, server-stored so the same state follows you across devices.
 * `ready` is false until the first fetch lands — gate destructive or
 * redirecting UI on it so a disabled feature doesn't flash before the
 * flags arrive (and an enabled one doesn't get redirected away).
 *
 * Pass `enabled: false` where there is no session yet (the login route) —
 * an unauthenticated fetch bounces to /login, which reloads that page.
 */
export function useFeatures(enabled = true) {
  const { data, error, isLoading } = useApiQuery<FeatureFlags>(
    enabled ? FEATURES_KEY : null,
    { revalidateOnFocus: false }
  );
  return {
    features: data ?? FEATURE_DEFAULTS,
    ready: Boolean(data) || Boolean(error),
    isLoading,
  };
}

/**
 * Flip one flag. Enabling wipes that feature's data server-side, so the
 * caller must confirm with the user first. Cached feature data is dropped
 * afterwards to keep deleted rows from lingering in the SWR cache.
 */
export async function setFeature(key: keyof FeatureFlags, enabled: boolean) {
  const next = await put<FeatureFlags>(FEATURES_KEY, { [key]: enabled });
  await mutate(FEATURES_KEY, next, { revalidate: false });
  if (enabled) {
    if (key === "twelve_week") await invalidate("/twelve-week");
    if (key === "seventy_five_hard") {
      clearChallengeConfettiGuards();
      await invalidate("/challenge");
    }
    if (key === "gym") await invalidate("/gym");
    await invalidate("/todos");
  }
  return next;
}

/** The 75 Hard "all tasks done" confetti fires once per day number and
 *  remembers that in localStorage — clear it so a fresh run celebrates again. */
function clearChallengeConfettiGuards() {
  try {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith("cortex:75hard-confetti:")) localStorage.removeItem(k);
    }
  } catch {}
}
