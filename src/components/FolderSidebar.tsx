"use client";

import { useState } from "react";

export type Folder = { id: string; name: string };

type Props = {
  title: string; // "Folders" / "Subjects"
  addPlaceholder: string;
  folders: Folder[];
  counts: Record<string, number>;
  selected: string | null;
  onSelect: (id: string) => void;
  onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
};

export default function FolderSidebar({
  title,
  addPlaceholder,
  folders,
  counts,
  selected,
  onSelect,
  onAdd,
  onRename,
  onDelete,
}: Props) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    onAdd(n);
    setName("");
  }

  function saveRename() {
    if (editingId && editName.trim()) onRename(editingId, editName.trim());
    setEditingId(null);
  }

  return (
    <div className="relative">
      <div className="absolute -left-3 -top-3 h-24 w-2/3 bg-ink" />
      <div className="relative rounded-sm bg-card p-4 shadow-[0_18px_40px_-18px_rgba(15,59,50,0.35)]">
        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-[0.2em] text-ink/60">{title}</p>

        <ul className="space-y-1">
          {folders.map((f) => {
            const active = f.id === selected;
            return (
              <li key={f.id} className="group">
                {editingId === f.id ? (
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={saveRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRename();
                      if (e.key === "Escape") setEditingId(null);
                    }}
                    className="w-full rounded-full border-2 border-amber bg-transparent px-3 py-1.5 text-sm font-semibold outline-none"
                    autoFocus
                  />
                ) : (
                  <div
                    className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
                      active ? "bg-ink text-paper" : "text-ink hover:bg-ink/5"
                    }`}
                  >
                    <button
                      onClick={() => onSelect(f.id)}
                      onDoubleClick={() => {
                        setEditingId(f.id);
                        setEditName(f.name);
                      }}
                      title="Double-click to rename"
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className={`h-2 w-2 shrink-0 ${active ? "bg-amber" : "bg-ink/30"}`} />
                      <span className="truncate">{f.name}</span>
                    </button>
                    <span className={`text-xs ${active ? "text-amber" : "text-muted"}`}>{counts[f.id] ?? 0}</span>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${f.name}" and everything in it?`)) onDelete(f.id);
                      }}
                      aria-label={`Delete ${f.name}`}
                      className={`text-xs opacity-0 group-hover:opacity-100 focus:opacity-100 ${
                        active ? "text-paper/60 hover:text-red-300" : "text-muted hover:text-red-600"
                      }`}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <form onSubmit={submit} className="mt-3 flex items-center gap-2 border-t border-line pt-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={addPlaceholder}
            className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            aria-label="Add"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-ink text-3xl leading-none hover:bg-ink hover:text-card"
          >
            +
          </button>
        </form>
      </div>
    </div>
  );
}
