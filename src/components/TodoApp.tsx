"use client";

import { useMemo, useState } from "react";
import { newId, useSyncedState } from "@/lib/storage";
import MonthCalendar from "@/components/MonthCalendar";
import PencilCheckbox from "@/components/PencilCheckbox";

type Task = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

type TasksByDay = Record<string, Task[]>;

type Filter = "all" | "active" | "done";

const STORAGE_KEY = "day-todo:v1";

// Local-date key like "2026-12-22" (not UTC, so it matches the user's day)
function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function shiftDay(key: string, delta: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + delta);
  return toKey(d);
}

function dayLabel(key: string): string {
  const today = toKey(new Date());
  if (key === today) return "Today";
  if (key === shiftDay(today, -1)) return "Yesterday";
  if (key === shiftDay(today, 1)) return "Tomorrow";
  return fromKey(key).toLocaleDateString(undefined, { weekday: "long" });
}


export default function TodoApp() {
  const [tasks, setTasks] = useSyncedState<TasksByDay>(STORAGE_KEY, {});
  const [day, setDay] = useState<string>(() => toKey(new Date()));
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  // Edit mode: select tasks, then delete them together
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [selectDay, setSelectDay] = useState(day);
  if (selectDay !== day) {
    // leaving the day ends edit mode
    setSelectDay(day);
    setSelecting(false);
    setSelected(new Set());
  }

  const dayTasks = useMemo(() => tasks[day] ?? [], [tasks, day]);
  const doneCount = dayTasks.filter((t) => t.done).length;
  const progress = dayTasks.length ? Math.round((doneCount / dayTasks.length) * 100) : 0;

  const visible = useMemo(() => {
    if (filter === "active") return dayTasks.filter((t) => !t.done);
    if (filter === "done") return dayTasks.filter((t) => t.done);
    return dayTasks;
  }, [dayTasks, filter]);

  // Unfinished tasks from the previous day that could be carried over
  const prevKey = shiftDay(day, -1);
  const carryable = (tasks[prevKey] ?? []).filter(
    (t) => !t.done && !dayTasks.some((x) => x.text === t.text),
  );

  function updateDay(fn: (list: Task[]) => Task[]) {
    setTasks((prev) => {
      const next = fn(prev[day] ?? []);
      const copy = { ...prev };
      if (next.length) copy[day] = next;
      else delete copy[day];
      return copy;
    });
  }

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    updateDay((list) => [...list, { id: newId(), text, done: false, createdAt: Date.now() }]);
    setInput("");
  }

  function toggle(id: string) {
    updateDay((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function remove(id: string) {
    updateDay((list) => list.filter((t) => t.id !== id));
  }

  function startEdit(t: Task) {
    setEditingId(t.id);
    setEditText(t.text);
  }

  function saveEdit() {
    const text = editText.trim();
    if (editingId) {
      if (text) updateDay((list) => list.map((t) => (t.id === editingId ? { ...t, text } : t)));
      else remove(editingId);
    }
    setEditingId(null);
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  function deleteSelected() {
    updateDay((list) => list.filter((t) => !selected.has(t.id)));
    exitSelecting();
  }

  function clearDone() {
    updateDay((list) => list.filter((t) => !t.done));
  }

  function carryOver() {
    updateDay((list) => [
      ...list,
      ...carryable.map((t) => ({ id: newId(), text: t.text, done: false, createdAt: Date.now() })),
    ]);
  }


  const isToday = day === toKey(new Date());
  const fullDate = fromKey(day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const navBtn =
    "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/25 text-ink hover:bg-ink hover:text-paper transition-colors";

  return (
    <main className="relative min-h-screen overflow-x-clip px-5 py-12 text-ink">
      <div className="mx-auto grid w-full max-w-6xl items-start gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        {/* Eyebrow */}
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-ink/70">
          <span className="h-[3px] w-8 rounded-full bg-amber" />
          Daily / To-Do
        </p>

        {/* Headline */}
        <h1 className="font-display text-5xl font-semibold sm:text-7xl leading-[0.98]">
          Plan your day.
          <br />
          Get it <span className="text-amber">done.</span>
        </h1>

        {/* Day navigator */}
        <div className="mt-8 flex items-center gap-2 sm:gap-3">
          <button onClick={() => setDay(shiftDay(day, -1))} className={navBtn} aria-label="Previous day">
            ←
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-semibold leading-tight">{dayLabel(day)}</p>
            <p className="text-sm text-ink/60">{fullDate}</p>
          </div>
          <input
            type="date"
            value={day}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            className="hidden rounded-full border border-ink/25 bg-card px-3 py-2 text-sm sm:block"
          />
          <button onClick={() => setDay(shiftDay(day, 1))} className={navBtn} aria-label="Next day">
            →
          </button>
        </div>
        {!isToday && (
          <button
            onClick={() => setDay(toKey(new Date()))}
            className="mt-2 text-sm font-semibold text-ink underline decoration-amber decoration-2 underline-offset-4"
          >
            Back to today
          </button>
        )}

        {/* Card with dark-green block behind it */}
        <div className="relative mt-10">
          <div className="absolute -left-4 -top-4 h-40 w-2/3 rounded-sm bg-ink" />

          {/* Paperclip */}
          <svg
            className="absolute -top-8 right-20 z-20 h-16 w-8 text-ink/60"
            viewBox="0 0 24 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M16 14v22a6 6 0 0 1-12 0V10a4 4 0 0 1 8 0v24a2 2 0 0 1-4 0V14" />
          </svg>

          <section className="relative z-10 rotate-[0.6deg] overflow-hidden rounded-sm bg-card px-4 pb-16 pt-6 sm:px-6 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]">

            <div className="relative">
            {/* Add task */}
            <form onSubmit={addTask} className="flex items-center gap-3 border-b border-line pb-5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="What needs doing?"
                className="flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-muted"
                autoFocus
              />
              <button
                type="submit"
                aria-label="Add task"
                className="grid h-12 w-12 place-items-center rounded-full border-2 border-ink text-3xl leading-none hover:bg-ink hover:text-card"
              >
                +
              </button>
            </form>

            {/* Filters */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider">
              <div className="flex gap-2">
                {(["all", "active", "done"] as Filter[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setFilter(f);
                      setSelected(new Set()); // never delete tasks you can't see
                    }}
                    className={`rounded-full px-3 py-1 ${
                      filter === f ? "bg-ink text-card" : "text-ink/50 hover:text-ink"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Edit: select tasks, then delete */}
              {selecting ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setSelected(
                        selected.size === visible.length ? new Set() : new Set(visible.map((t) => t.id)),
                      )
                    }
                    className="rounded-full px-3 py-1 text-ink/60 hover:text-ink"
                  >
                    {selected.size === visible.length && visible.length > 0 ? "Select none" : "Select all"}
                  </button>
                  <button
                    onClick={deleteSelected}
                    disabled={selected.size === 0}
                    className="rounded-full bg-red-600 px-3 py-1 text-white hover:bg-red-700 disabled:bg-red-600/30"
                  >
                    Delete ({selected.size})
                  </button>
                  <button
                    onClick={exitSelecting}
                    className="rounded-full border border-ink/30 px-3 py-1 text-ink hover:bg-ink hover:text-card"
                  >
                    Done
                  </button>
                </div>
              ) : (
                dayTasks.length > 0 && (
                  <button
                    onClick={() => {
                      setSelecting(true);
                      setEditingId(null);
                    }}
                    className="rounded-full border border-ink/30 px-4 py-1 text-ink hover:bg-ink hover:text-card"
                  >
                    Edit
                  </button>
                )
              )}
            </div>

            {/* Carry over */}
            {carryable.length > 0 && (
              <div className="mt-4 flex items-center justify-between rounded-sm border border-dashed border-amber bg-amber/10 px-3 py-2 text-sm">
                <span>
                  {carryable.length} unfinished from the day before
                </span>
                <button onClick={carryOver} className="font-bold underline underline-offset-4">
                  Move here
                </button>
              </div>
            )}

            {/* Task list */}
            {visible.length === 0 ? (
              <p className="py-10 text-center text-muted">
                {dayTasks.length === 0 ? "No tasks for this day yet." : "Nothing here."}
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {visible.map((t) => {
                  const num = String(dayTasks.indexOf(t) + 1).padStart(2, "0");
                  return (
                    <li
                      key={t.id}
                      onClick={selecting ? () => toggleSelect(t.id) : undefined}
                      className={`group flex items-center gap-3 rounded-2xl border px-3 py-3 sm:gap-5 sm:px-5 sm:py-4 backdrop-blur-xl backdrop-saturate-150 transition-colors shadow-[0_10px_30px_-14px_rgba(15,59,50,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] ${
                        selecting && selected.has(t.id)
                          ? "cursor-pointer border-red-400 bg-red-50/70 ring-2 ring-red-400/60"
                          : selecting
                            ? "cursor-pointer border-white/70 bg-white/40 hover:bg-white/60"
                            : t.done
                              ? "border-white/40 bg-white/20"
                              : "border-white/70 bg-white/40 hover:bg-white/55"
                      }`}
                    >
                      <span
                        className={`font-display w-9 shrink-0 text-3xl font-light sm:w-14 sm:text-5xl ${
                          t.done ? "text-amber" : "text-muted"
                        }`}
                      >
                        {num}
                      </span>
                      <span className="hidden h-10 w-px shrink-0 bg-ink/15 sm:block" />

                      {editingId === t.id ? (
                        <input
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          onBlur={saveEdit}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit();
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="flex-1 border-b-2 border-amber bg-transparent py-1 text-lg outline-none"
                          autoFocus
                        />
                      ) : (
                        <span
                          onDoubleClick={selecting ? undefined : () => startEdit(t)}
                          title={selecting ? undefined : "Double-click to edit"}
                          className={`flex-1 break-words ${selecting ? "" : "cursor-text"} text-lg leading-snug ${
                            t.done ? "text-ink/40 line-through decoration-amber decoration-2" : ""
                          }`}
                        >
                          {t.text}
                        </span>
                      )}

                      {selecting ? (
                        <span
                          role="checkbox"
                          aria-checked={selected.has(t.id)}
                          aria-label={`Select "${t.text}"`}
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                            selected.has(t.id)
                              ? "border-red-600 bg-red-600 text-white"
                              : "border-ink/40 bg-white/60"
                          }`}
                        >
                          {selected.has(t.id) && (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 12.5l4.5 4.5L19 7.5" />
                            </svg>
                          )}
                        </span>
                      ) : (
                        <PencilCheckbox
                          checked={t.done}
                          onToggle={() => toggle(t.id)}
                          label={t.done ? "Mark as not done" : "Mark as done"}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {doneCount > 0 && !selecting && (
              <div className="mt-2 text-right">
                <button onClick={clearDone} className="text-xs font-semibold uppercase tracking-wider text-ink/50 hover:text-red-600">
                  Clear completed
                </button>
              </div>
            )}
            </div>
          </section>

          {/* Yellow sticky note with progress */}
          <div className="relative z-20 -mt-10 ml-8 flex items-end gap-4">
            <svg className="mb-2 h-8 w-8 shrink-0 text-ink" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 4c-2 10 2 18 18 18M19 17l5 5-5 5" />
            </svg>
            <div className="-rotate-1 bg-amber px-5 py-3 shadow-md">
              <p className="font-extrabold">
                {dayTasks.length === 0
                  ? "Nothing planned yet."
                  : doneCount === dayTasks.length
                    ? "All done. Nice work."
                    : `${doneCount} of ${dayTasks.length} done. ${progress}%.`}
              </p>
              <div className="mt-2 h-1.5 w-48 overflow-hidden rounded-full bg-ink/15">
                <div className="h-full rounded-full bg-ink transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>
        </div>

        <p className="mt-10 text-center text-xs text-ink/50">
          Synced to your account. Double-click a task to edit it.
        </p>
      </div>

      {/* Right side: month calendar */}
      <aside className="lg:sticky lg:top-24">
        <MonthCalendar
          selected={day}
          today={toKey(new Date())}
          onSelect={setDay}
          status={(k) => {
            const list = tasks[k] ?? [];
            return { total: list.length, done: list.filter((t) => t.done).length };
          }}
        />
      </aside>
      </div>
    </main>
  );
}
