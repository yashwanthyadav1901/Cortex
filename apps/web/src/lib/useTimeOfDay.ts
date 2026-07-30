"use client";

import { useEffect, useState } from "react";

export type TimeOfDay = "morning" | "evening";

/**
 * Morning before 12:00 local, evening after — for the daily journal slot.
 * SSR-safe: renders a deterministic "morning" until mounted (no hydration
 * mismatch), then reflects real local time. `setManual` lets the user view
 * the other card whenever they want.
 */
export function useTimeOfDay() {
  const [mounted, setMounted] = useState(false);
  const [manual, setManual] = useState<TimeOfDay | null>(null);
  // Defer into a rAF callback so it isn't a synchronous setState in the effect
  // body (flips to real local time after first paint; avoids hydration mismatch).
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const auto: TimeOfDay =
    mounted && new Date().getHours() >= 12 ? "evening" : "morning";

  return {
    slot: manual ?? auto,
    setManual,
    isOverridden: manual !== null,
    mounted,
  };
}
