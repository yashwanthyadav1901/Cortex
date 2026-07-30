import { paceStatus, scorePct } from "@/lib/cycle";

const FILL: Record<string, string> = {
  on_track: "bg-emerald-500",
  at_risk: "bg-amber-400",
  behind: "bg-rose-500",
};

/** Slim execution-score bar. `score` is a fraction 0..1 (or null = nothing planned). */
export default function CyclePaceBar({
  score,
  showLabel = false,
  className = "",
}: {
  score: number | null;
  showLabel?: boolean;
  className?: string;
}) {
  const pct = scorePct(score);
  const status = paceStatus(score);
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${FILL[status]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="w-9 shrink-0 text-right text-xs font-semibold tabular-nums text-zinc-500 dark:text-zinc-400">
          {score === null ? "—" : `${pct}%`}
        </span>
      )}
    </div>
  );
}
