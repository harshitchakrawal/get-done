"use client";

import { useState } from "react";
import FolderSidebar, { type Folder } from "@/components/FolderSidebar";
import { newId, useSyncedState } from "@/lib/storage";

type Note = { id: string; folderId?: string; title: string; body: string; updatedAt: number };

const DEFAULT_FOLDER = "general";
const folderOf = (n: Note) => n.folderId ?? DEFAULT_FOLDER; // older notes had no folder

export default function NotesApp() {
  const [folders, setFolders] = useSyncedState<Folder[]>("day-todo:note-folders", [
    { id: DEFAULT_FOLDER, name: "General" },
  ]);
  const [notes, setNotes] = useSyncedState<Note[]>("day-todo:notes", []);
  const [chosenFolderId, setFolderId] = useState<string | null>(folders[0]?.id ?? null);
  // If the chosen folder isn't in this account (e.g. data just loaded on a new device), use the first one
  const folderId = folders.some((f) => f.id === chosenFolderId) ? chosenFolderId : (folders[0]?.id ?? null);
  const [noteId, setNoteId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);

  const counts: Record<string, number> = {};
  for (const n of notes) counts[folderOf(n)] = (counts[folderOf(n)] ?? 0) + 1;

  const q = query.trim().toLowerCase();
  const inFolder = notes
    .filter((n) => folderOf(n) === folderId)
    .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const current = notes.find((n) => n.id === noteId && folderOf(n) === folderId) ?? null;
  const folderName = folders.find((f) => f.id === folderId)?.name;

  // ----- folders -----
  function addFolder(name: string) {
    const id = newId();
    setFolders((l) => [...l, { id, name }]);
    setFolderId(id);
    setNoteId(null);
  }
  function renameFolder(id: string, name: string) {
    setFolders((l) => l.map((f) => (f.id === id ? { ...f, name } : f)));
  }
  function deleteFolder(id: string) {
    const rest = folders.filter((f) => f.id !== id);
    setFolders(rest);
    setNotes((l) => l.filter((n) => folderOf(n) !== id));
    if (folderId === id) {
      setFolderId(rest[0]?.id ?? null);
      setNoteId(null);
    }
  }

  // ----- notes -----
  function newNote() {
    if (!folderId) return;
    const id = newId();
    setNotes((l) => [...l, { id, folderId, title: "", body: "", updatedAt: Date.now() }]);
    setNoteId(id);
    setQuery("");
  }
  function updateNote(patch: Partial<Note>) {
    if (!current) return;
    setNotes((l) => l.map((n) => (n.id === current.id ? { ...n, ...patch, updatedAt: Date.now() } : n)));
  }
  function deleteNote(id: string) {
    setNotes((l) => l.filter((n) => n.id !== id));
    if (noteId === id) setNoteId(null);
  }

  return (
    <main className="min-h-screen px-5 py-12 text-ink">
      {/* Delete confirmation */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5 backdrop-blur-[2px]"
          onClick={() => setPendingDelete(null)}
          onKeyDown={(e) => e.key === "Escape" && setPendingDelete(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm"
          >
            <div className="absolute -left-3 -top-3 h-20 w-2/3 bg-ink" />
            <div className="relative rounded-sm bg-card p-6 shadow-xl">
              <p id="delete-title" className="font-display text-2xl font-semibold">
                Delete this note?
              </p>
              <p className="mt-2 break-words text-sm text-ink/70">
                “{pendingDelete.title || "Untitled"}” will be deleted. This can’t be undone.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setPendingDelete(null)}
                  className="rounded-full border border-ink/25 px-4 py-2 text-sm font-semibold hover:bg-ink/5"
                  autoFocus
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    deleteNote(pendingDelete.id);
                    setPendingDelete(null);
                  }}
                  className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-6xl">
        <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-ink/70">
          <span className="h-[3px] w-8 rounded-full bg-amber" />
          Notes
        </p>
        <h1 className="font-display text-5xl font-semibold sm:text-7xl leading-[0.98]">
          Write it down.
          <br />
          Keep it <span className="text-amber">handy.</span>
        </h1>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-[230px_290px_minmax(0,1fr)]">
          {/* 1. Folders */}
          <FolderSidebar
            title="Folders"
            addPlaceholder="New folder…"
            folders={folders}
            counts={counts}
            selected={folderId}
            onSelect={(id) => {
              setFolderId(id);
              setNoteId(null);
            }}
            onAdd={addFolder}
            onRename={renameFolder}
            onDelete={deleteFolder}
          />

          {/* 2. Notes in folder */}
          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="font-display truncate text-2xl font-semibold">{folderName ?? "No folder"}</p>
              <button
                onClick={newNote}
                disabled={!folderId}
                className="shrink-0 bg-amber px-4 py-2 text-sm font-extrabold shadow-sm hover:brightness-95 disabled:opacity-40"
              >
                + New note
              </button>
            </div>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search in this folder…"
              className="mb-4 w-full rounded-full border border-ink/20 bg-card px-4 py-2 text-sm outline-none focus:border-ink"
            />

            {inFolder.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                {!folderId
                  ? "Create a folder to start."
                  : q
                    ? "No notes match."
                    : "No notes here yet."}
              </p>
            ) : (
              <ul className="space-y-2">
                {inFolder.map((n, i) => {
                  const active = n.id === current?.id;
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => setNoteId(n.id)}
                        className={`flex w-full items-start gap-3 rounded-sm p-3 text-left transition-colors ${
                          active
                            ? "bg-card shadow-[0_10px_25px_-15px_rgba(15,59,50,0.5)] ring-2 ring-amber"
                            : "bg-card/60 hover:bg-card"
                        }`}
                      >
                        <span className="font-display text-2xl font-light leading-none text-muted">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold">{n.title || "Untitled"}</span>
                          <span className="block truncate text-xs text-ink/60">{n.body || "Empty note"}</span>
                        </span>
                        <span className="shrink-0 text-[11px] text-muted">
                          {new Date(n.updatedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 3. Writing area */}
          <div className="relative min-w-0 lg:sticky lg:top-24">
            {current ? (
              <>
                <svg
                  className="absolute -top-8 right-8 z-20 h-16 w-8 text-ink/60"
                  viewBox="0 0 24 48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M16 14v22a6 6 0 0 1-12 0V10a4 4 0 0 1 8 0v24a2 2 0 0 1-4 0V14" />
                </svg>
                <div className="relative rounded-sm bg-card p-7 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]">
                  <input
                    value={current.title}
                    onChange={(e) => updateNote({ title: e.target.value })}
                    placeholder="Title"
                    className="w-full border-b border-line bg-transparent pb-3 font-display text-4xl font-semibold outline-none placeholder:text-muted"
                    autoFocus={!current.title}
                  />
                  <textarea
                    value={current.body}
                    onChange={(e) => updateNote({ body: e.target.value })}
                    placeholder="Start writing…"
                    className="mt-4 min-h-[50vh] w-full resize-y bg-transparent text-[17px] leading-relaxed outline-none placeholder:text-muted"
                  />
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs">
                    <span className="text-muted">
                      Saved automatically ·{" "}
                      {new Date(current.updatedAt).toLocaleString(undefined, {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                    <button
                      onClick={() => setPendingDelete(current)}
                      className="font-semibold uppercase tracking-wider text-ink/50 hover:text-red-600"
                    >
                      Delete note
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="hidden min-h-[40vh] place-items-center rounded-sm border-2 border-dashed lg:grid border-ink/15 p-8 text-center">
                <div>
                  <p className="text-lg font-bold">Pick a note or start a new one.</p>
                  <p className="mt-1 text-sm text-ink/60">Your writing space opens here.</p>
                  {folderId && (
                    <button
                      onClick={newNote}
                      className="mt-5 bg-amber px-5 py-2 font-extrabold shadow-sm hover:brightness-95"
                    >
                      + New note
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
