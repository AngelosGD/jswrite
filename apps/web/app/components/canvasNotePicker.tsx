"use client";

import { useMemo, useState } from "react";
import {
  loadNotebooks,
  type Notebook,
  type Note,
} from "@/lib/notebooks";

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export default function CanvasNotePicker({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (notebook: Notebook, note: Note) => void;
}) {
  const [notebooks] = useState<Notebook[]>(() => loadNotebooks());
  const [query, setQuery] = useState("");

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notebooks.flatMap((notebook) =>
      notebook.notes
        .filter(
          (note) =>
            !q ||
            note.title.toLowerCase().includes(q) ||
            stripHtml(note.content).toLowerCase().includes(q),
        )
        .map((note) => ({ notebook, note })),
    );
  }, [notebooks, query]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-text/25 p-4 backdrop-blur-sm">
      <div className="flex max-h-[84vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_28px_80px_rgba(28,25,23,0.25)]">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
              Desde Lyno
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-text">
              Añadir una nota al canvas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:text-text"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4">
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="border-b border-border px-5 py-3">
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-3"
            >
              <path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por título o contenido..."
              className="w-full rounded-xl border border-border bg-surface-2 py-2 pl-9 pr-3 text-sm text-text outline-none placeholder:text-text-3 focus:border-border-strong focus:bg-surface"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {entries.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-text-3">
              No hay notas que coincidan.
            </p>
          ) : (
            entries.map(({ notebook, note }) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onSelect(notebook, note)}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface-2"
              >
                <span
                  className="mt-1 size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: notebook.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text">
                    {note.title || "Sin título"}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-text-3">
                    {stripHtml(note.content) || "Nota vacía"}
                  </span>
                </span>
                <span className="shrink-0 text-[10px] text-text-3">
                  {notebook.name}
                </span>
              </button>
            ))
          )}
        </div>

        <footer className="border-t border-border px-5 py-3 text-[10px] text-text-3">
          La nota se añadirá como una tarjeta con su contenido.
        </footer>
      </div>
    </div>
  );
}
