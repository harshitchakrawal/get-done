"use client";

import { useState } from "react";

type DayStatus = { total: number; done: number };

type Props = {
  selected: string; // "YYYY-MM-DD"
  today: string;
  onSelect: (key: string) => void;
  status: (key: string) => DayStatus;
};

// How the day went, by % of tasks done
type Grade = "bad" | "ok" | "good";
const GRADE: Record<Grade, { cell: string; swatch: string; label: string }> = {
  bad: { cell: "bg-red-400/80 text-white hover:bg-red-500", swatch: "bg-red-400", label: "≤33%" },
  ok: { cell: "bg-amber text-ink hover:brightness-95", swatch: "bg-amber", label: "≤66%" },
  good: { cell: "bg-emerald-600 text-white hover:bg-emerald-700", swatch: "bg-emerald-600", label: ">66%" },
};
function gradeFor(pct: number): Grade {
  if (pct <= 33) return "bad";
  if (pct <= 66) return "ok";
  return "good";
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function key(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function MonthCalendar({ selected, today, onSelect, status }: Props) {
  // Month being viewed; follows the selected day when it moves to another month
  const [sy, sm] = selected.split("-").map(Number);
  const [view, setView] = useState({ y: sy, m: sm - 1 });
  const [lastSelected, setLastSelected] = useState(selected);
  if (selected !== lastSelected) {
    setLastSelected(selected);
    setView({ y: sy, m: sm - 1 });
  }

  const first = new Date(view.y, view.m, 1);
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // Monday-first
  const cells: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7) cells.push(null);

  const monthName = first.toLocaleDateString(undefined, { month: "long" });

  // Month summary
  let monthTotal = 0;
  let monthDone = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const s = status(key(view.y, view.m, d));
    monthTotal += s.total;
    monthDone += s.done;
  }

  function shift(delta: number) {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  }

  const arrow =
    "grid h-8 w-8 place-items-center rounded-full border border-ink/20 text-sm hover:bg-ink hover:text-paper transition-colors";

  return (
    <div className="relative">
      <div className="absolute -right-3 -top-3 h-24 w-1/2 bg-amber" />
      <div className="relative rounded-sm bg-card p-5 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-3xl leading-none">{monthName}</p>
            <p className="mt-1 text-sm font-medium text-muted">{view.y}</p>
          </div>
          <div className="flex gap-1.5">
            <button onClick={() => shift(-1)} className={arrow} aria-label="Previous month">
              ←
            </button>
            <button onClick={() => shift(1)} className={arrow} aria-label="Next month">
              →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-muted">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1">
          {cells.map((d, i) => {
            if (d === null) return <span key={i} />;
            const k = key(view.y, view.m, d);
            const s = status(k);
            const isSel = k === selected;
            const isToday = k === today;
            const isPast = k < today; // keys are YYYY-MM-DD, so string compare works
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
            const grade = isPast && s.total > 0 ? gradeFor(pct) : null;
            const dateText = new Date(view.y, view.m, d).toLocaleDateString(undefined, {
              weekday: "short",
              day: "numeric",
              month: "short",
            });
            const title = `${dateText} · ${s.total > 0 ? `${s.done}/${s.total} done (${pct}%)` : "No tasks"}`;
            // Each state sets its own background, text AND hover colour,
            // so the number always stays readable on hover.
            const look = grade
              ? GRADE[grade].cell
              : isSel
                ? "bg-ink text-paper hover:bg-ink/85"
                : "text-ink hover:bg-ink/10";
            return (
              <button
                key={i}
                onClick={() => onSelect(k)}
                title={title}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-full text-sm font-semibold transition-colors ${look} ${
                  isToday ? "ring-2 ring-amber" : ""
                } ${isSel && grade ? "outline-2 outline-offset-2 outline-ink" : ""}`}
              >
                {d}
                {/* today / future days with tasks: small dot */}
                {!grade && s.total > 0 && (
                  <span
                    className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${
                      isSel ? "bg-amber" : "bg-ink/40"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink/60">
          <span className="flex items-center gap-3">
            {(["bad", "ok", "good"] as const).map((g) => (
              <span key={g} className="flex items-center gap-1">
                <span className={`h-2.5 w-2.5 rounded-full ${GRADE[g].swatch}`} /> {GRADE[g].label}
              </span>
            ))}
          </span>
          <span className="font-semibold text-ink">
            {monthDone}/{monthTotal} this month
          </span>
        </div>
      </div>
    </div>
  );
}
