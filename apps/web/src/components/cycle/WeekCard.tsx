import Link from "next/link";
import CyclePaceBar from "@/components/cycle/CyclePaceBar";
import type { Week } from "@/types";

export default function WeekCard({
  week,
  isCurrent,
}: {
  week: Week;
  isCurrent: boolean;
}) {
  return (
    <Link
      href={`/cycle/week/${week.week_number}`}
      className={`card-lift block rounded-xl border px-3 py-3 transition ${
        isCurrent
          ? "border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30"
          : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Week {week.week_number}
        </span>
        {isCurrent && (
          <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            now
          </span>
        )}
      </div>
      <div className="mt-2">
        <CyclePaceBar score={week.score} showLabel />
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-400">
        {week.planned === 0
          ? "no lead actions"
          : `${week.completed}/${week.planned} done`}
      </p>
    </Link>
  );
}
