"use client";

import { useState } from "react";
import FolderSidebar, { type Folder } from "@/components/FolderSidebar";
import { newId, useSyncedState } from "@/lib/storage";

type Status = "todo" | "learning" | "done";
type Topic = {
  id: string;
  subjectId?: string;
  name: string;
  details: string;
  status: Status;
  important?: boolean;
};

const STATUS: Record<Status, { label: string; cls: string }> = {
  todo: { label: "To learn", cls: "border-ink/30 text-ink/60" },
  learning: { label: "In progress", cls: "border-amber bg-amber text-ink" },
  done: { label: "Done", cls: "border-ink bg-ink text-amber" },
};
const NEXT: Record<Status, Status> = { todo: "learning", learning: "done", done: "todo" };

const DEFAULT_SUBJECT = "general";
const subjectOf = (t: Topic) => t.subjectId ?? DEFAULT_SUBJECT; // older topics had no subject

export default function TopicsApp() {
  const [subjects, setSubjects] = useSyncedState<Folder[]>("day-todo:subjects", [
    { id: DEFAULT_SUBJECT, name: "General" },
  ]);
  const [topics, setTopics] = useSyncedState<Topic[]>("day-todo:topics", []);
  const [chosenSubjectId, setSubjectId] = useState<string | null>(subjects[0]?.id ?? null);
  // If the chosen subject isn't in this account (e.g. data just loaded on a new device), use the first one
  const subjectId = subjects.some((x) => x.id === chosenSubjectId) ? chosenSubjectId : (subjects[0]?.id ?? null);
  const [name, setName] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [onlyImportant, setOnlyImportant] = useState(false);

  const counts: Record<string, number> = {};
  for (const t of topics) counts[subjectOf(t)] = (counts[subjectOf(t)] ?? 0) + 1;

  const all = topics.filter((t) => subjectOf(t) === subjectId);
  const list = onlyImportant ? all.filter((t) => t.important) : all;
  const done = all.filter((t) => t.status === "done").length;
  const importantCount = all.filter((t) => t.important).length;
  const subjectName = subjects.find((s) => s.id === subjectId)?.name;

  // ----- subjects -----
  function addSubject(n: string) {
    const id = newId();
    setSubjects((l) => [...l, { id, name: n }]);
    setSubjectId(id);
  }
  function renameSubject(id: string, n: string) {
    setSubjects((l) => l.map((s) => (s.id === id ? { ...s, name: n } : s)));
  }
  function deleteSubject(id: string) {
    const rest = subjects.filter((s) => s.id !== id);
    setSubjects(rest);
    setTopics((l) => l.filter((t) => subjectOf(t) !== id));
    if (subjectId === id) setSubjectId(rest[0]?.id ?? null);
  }

  // ----- topics -----
  function add(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n || !subjectId) return;
    const id = newId();
    setTopics((l) => [...l, { id, subjectId, name: n, details: "", status: "todo", important: false }]);
    setName("");
  }
  function update(id: string, patch: Partial<Topic>) {
    setTopics((l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }
  function remove(id: string) {
    setTopics((l) => l.filter((t) => t.id !== id));
  }

  return (
    <main className="min-h-screen px-5 py-12 text-ink">
      <div className="mx-auto w-full max-w-6xl">
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-ink/70">
          <span className="h-[3px] w-8 rounded-full bg-amber" />
          Topics
        </p>
        <h1 className="font-display text-5xl font-semibold sm:text-7xl leading-[0.98]">
          Every subject.
          <br />
          Every <span className="text-amber">important</span> topic.
        </h1>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
          <FolderSidebar
            title="Subjects"
            addPlaceholder="New subject…"
            folders={subjects}
            counts={counts}
            selected={subjectId}
            onSelect={(id) => {
              setSubjectId(id);
              setOpen(null);
            }}
            onAdd={addSubject}
            onRename={renameSubject}
            onDelete={deleteSubject}
          />

          <div className="min-w-0">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-3xl font-semibold">{subjectName ?? "No subject"}</p>
              <div className="flex gap-2 text-xs font-semibold uppercase tracking-wider">
                <button
                  onClick={() => setOnlyImportant(false)}
                  className={`rounded-full px-3 py-1 ${!onlyImportant ? "bg-ink text-card" : "text-ink/50 hover:text-ink"}`}
                >
                  All
                </button>
                <button
                  onClick={() => setOnlyImportant(true)}
                  className={`rounded-full px-3 py-1 ${onlyImportant ? "bg-ink text-amber" : "text-ink/50 hover:text-ink"}`}
                >
                  ★ Important ({importantCount})
                </button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -left-4 -top-4 h-40 w-2/3 bg-ink" />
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

              <section className="relative z-10 rotate-[0.4deg] overflow-hidden rounded-sm bg-card px-4 pb-14 pt-6 sm:px-6 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]">
                <div className="relative">
                <form onSubmit={add} className="flex items-center gap-3 border-b border-line pb-5">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={subjectId ? `Add a topic to ${subjectName}…` : "Create a subject first"}
                    disabled={!subjectId}
                    className="flex-1 bg-transparent text-lg font-medium outline-none placeholder:text-muted"
                  />
                  <button
                    type="submit"
                    aria-label="Add topic"
                    disabled={!subjectId}
                    className="grid h-12 w-12 place-items-center rounded-full border-2 border-ink text-3xl leading-none hover:bg-ink hover:text-card disabled:opacity-40"
                  >
                    +
                  </button>
                </form>

                {list.length === 0 ? (
                  <p className="py-10 text-center text-muted">
                    {onlyImportant && all.length > 0 ? "No topics marked ★ important yet." : "No topics yet."}
                  </p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {list.map((t) => {
                      const isOpen = open === t.id;
                      const num = String(all.indexOf(t) + 1).padStart(2, "0");
                      return (
                        <li
                          key={t.id}
                          className={`rounded-2xl border px-3 backdrop-blur-xl sm:px-5 backdrop-saturate-150 transition-colors shadow-[0_10px_30px_-14px_rgba(15,59,50,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] ${
                            t.status === "done"
                              ? "border-white/40 bg-white/20"
                              : "border-white/70 bg-white/40 hover:bg-white/55"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 py-3 sm:gap-4 sm:py-4">
                            <span
                              className={`font-display w-9 shrink-0 text-3xl font-light sm:w-14 sm:text-5xl ${
                                t.status === "done" ? "text-amber" : "text-muted"
                              }`}
                            >
                              {num}
                            </span>
                            <span className="hidden h-10 w-px shrink-0 bg-ink/15 sm:block" />
                            <button
                              onClick={() => update(t.id, { important: !t.important })}
                              aria-label={t.important ? "Unmark important" : "Mark important"}
                              title={t.important ? "Important" : "Mark as important"}
                              className={`shrink-0 text-xl leading-none ${
                                t.important ? "text-amber" : "text-ink/20 hover:text-amber"
                              }`}
                            >
                              ★
                            </button>
                            <button
                              onClick={() => setOpen(isOpen ? null : t.id)}
                              className={`min-w-0 flex-1 break-words text-left text-lg leading-snug ${
                                t.important ? "font-bold" : "font-medium"
                              }`}
                            >
                              {t.name}
                            </button>
                            <button
                              onClick={() => update(t.id, { status: NEXT[t.status] })}
                              title="Click to change status"
                              className={`hidden shrink-0 rounded-full border px-3 py-1 text-xs font-bold sm:block ${STATUS[t.status].cls}`}
                            >
                              {STATUS[t.status].label}
                            </button>
                            <button
                              onClick={() => setOpen(isOpen ? null : t.id)}
                              aria-label={isOpen ? "Collapse" : "Expand"}
                              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 sm:h-12 sm:w-12 border-ink/70 text-3xl leading-none hover:bg-ink/5"
                            >
                              {isOpen ? "−" : "+"}
                            </button>
                          </div>

                          {isOpen && (
                            <div className="pb-4 sm:pb-5 sm:pl-[5.5rem]">
                              <button
                                onClick={() => update(t.id, { status: NEXT[t.status] })}
                                className={`mb-3 rounded-full border px-3 py-1 text-xs font-bold sm:hidden ${STATUS[t.status].cls}`}
                              >
                                {STATUS[t.status].label}
                              </button>
                              <textarea
                                value={t.details}
                                onChange={(e) => update(t.id, { details: e.target.value })}
                                placeholder="Key points, formulas, links, what to revise…"
                                rows={5}
                                className="w-full resize-y rounded-xl border border-white/70 bg-white/50 p-3 text-sm leading-relaxed outline-none focus:border-amber"
                              />
                              <button
                                onClick={() => remove(t.id)}
                                className="mt-2 text-xs font-semibold uppercase tracking-wider text-ink/50 hover:text-red-600"
                              >
                                Delete topic
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                </div>
              </section>

              <div className="relative z-20 -mt-8 ml-8 inline-block -rotate-1 bg-amber px-5 py-3 shadow-md">
                <p className="font-extrabold">
                  {all.length === 0
                    ? "Add the important topics for this subject."
                    : `${done} of ${all.length} topics done · ${importantCount} ★ important`}
                </p>
                <p className="text-sm">Tap ★ to mark important. Tap the status to move it forward.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
