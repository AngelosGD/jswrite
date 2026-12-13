"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { getNoteTags, type Notebook, type Note } from "@/lib/notebooks";

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("es", {
    day: "numeric",
    month: "short",
  });

export default function NotebookHome({
  notebook,
  query,
  view,
  onViewChange,
  activeTag,
  onAddNote,
  onOpenNote,
  onToggleNotePin,
  onOpenSearch,
  onSelectTag,
  onTogglePin,
  onToggleStar,
  onReorderNotes,
}: {
  notebook: Notebook;
  query: string;
  view: "grid" | "list";
  onViewChange: (view: "grid" | "list") => void;
  activeTag: string | null;
  onAddNote: () => void;
  onOpenNote: (noteId: string) => void;
  onToggleNotePin: (noteId: string) => void;
  onOpenSearch: () => void;
  onSelectTag: (tag: string | null) => void;
  onTogglePin: () => void;
  onToggleStar: () => void;
  onReorderNotes: (orderedIds: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [draggedNoteId, setDraggedNoteId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const hasCustomOrder = notebook.notes.some(
    (note) => typeof note.order === "number",
  );
  const orderedNotes = [...notebook.notes].sort((a, b) => {
    if (hasCustomOrder) {
      const aOrder = a.order ?? Number.MAX_SAFE_INTEGER;
      const bOrder = b.order ?? Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;
    }
    return (
      Number(b.pinned) - Number(a.pinned) ||
      b.updatedAt.localeCompare(a.updatedAt)
    );
  });

  const q = (search.trim() || query.trim()).toLowerCase();
  const matches = (note: Note) =>
    (!q ||
      note.title.toLowerCase().includes(q) ||
      stripHtml(note.content).toLowerCase().includes(q)) &&
    (!pinnedOnly || note.pinned) &&
    (!activeTag ||
      getNoteTags(note).some(
        (tag) => tag.label.toLowerCase() === activeTag.toLowerCase(),
      ));

  const visible = orderedNotes.filter(matches);
  const pinnedCount = notebook.notes.filter((note) => note.pinned).length;

  const tags = [
    ...new Map(
      notebook.notes
        .flatMap((note) => getNoteTags(note))
        .map((tag) => [tag.label.toLowerCase(), tag]),
    ).values(),
  ];
  const tagCounts = new Map<string, number>();
  for (const note of notebook.notes) {
    for (const tag of getNoteTags(note)) {
      const key = tag.label.toLowerCase();
      tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
    }
  }

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setSearch("");
      return;
    }
    setSearchOpen(true);
    requestAnimationFrame(() => searchRef.current?.focus());
  };

  const handleNoteDragOver =
    (targetId: string) => (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!draggedNoteId || draggedNoteId === targetId) return;
      const ids = orderedNotes.map((note) => note.id);
      const from = ids.indexOf(draggedNoteId);
      const to = ids.indexOf(targetId);
      if (from < 0 || to < 0) return;
      const next = [...ids];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      onReorderNotes(next);
    };

  return (
    <div className="mx-auto w-full max-w-6xl px-8 py-10">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className="mt-1 grid size-12 shrink-0 place-items-center rounded-2xl"
            style={{ backgroundColor: `${notebook.color}1a` }}
          >
            <span
              className="size-3 rounded-full"
              style={{ backgroundColor: notebook.color }}
            />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-text-3">
              Stack
            </p>
            <h1 className="mt-1 truncate font-serif text-4xl leading-none text-text">
              {notebook.name}
            </h1>
            <p className="mt-2 text-sm text-text-2">
              {notebook.notes.length === 0
                ? "Todavía no hay notas en este stack"
                : `${notebook.notes.length} nota${notebook.notes.length === 1 ? "" : "s"} · ${pinnedCount} fijada${pinnedCount === 1 ? "" : "s"}`}
            </p>
            {tags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1">
                {tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag.label}
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: `${tag.color}1a`,
                      color: tag.color,
                    }}
                  >
                    #{tag.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-2xl border border-border bg-surface p-1 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Buscar notas"
              title="Buscar (/)"
              className="grid size-9 place-items-center rounded-xl text-text-3 transition hover:bg-surface-2 hover:text-text"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                className="size-4"
              >
                <path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </button>

            <span className="mx-0.5 h-5 w-px bg-border" />

            <button
              type="button"
              onClick={onToggleStar}
              aria-label={
                notebook.starred ? "Quitar de favoritos" : "Marcar favorito"
              }
              title={notebook.starred ? "Quitar favorito" : "Favorito"}
              className={`grid size-9 place-items-center rounded-xl transition hover:bg-surface-2 ${
                notebook.starred ? "text-gold-ink" : "text-text-3 hover:text-text"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill={notebook.starred ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.1-5.5-2.9-5.5 2.9 1.1-6.1L3.1 9.5l6.2-.9L12 3Z" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onTogglePin}
              aria-label={notebook.pinned ? "Desfijar stack" : "Fijar stack"}
              title={notebook.pinned ? "Desfijar" : "Fijar"}
              className={`grid size-9 place-items-center rounded-xl transition hover:bg-surface-2 ${
                notebook.pinned ? "text-blue-ink" : "text-text-3 hover:text-text"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
                <path d="M12 14v7" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            onClick={onAddNote}
            className="flex h-11 items-center gap-2 rounded-2xl bg-text px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(28,25,23,0.18)] transition hover:bg-text-2 active:scale-[0.98]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Añadir nota
          </button>
        </div>
      </header>

      {notebook.notes.length === 0 ? (
        <button
          type="button"
          onClick={onAddNote}
          className="mt-10 flex w-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border-strong bg-surface/60 px-6 py-14 text-center transition hover:border-brand hover:bg-blue-bg/30"
        >
          <span
            className="grid size-12 place-items-center rounded-2xl"
            style={{ backgroundColor: `${notebook.color}1a` }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
              style={{ color: notebook.color }}
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
              <path d="M14 3v5h5M9 13h6M12 10v6" />
            </svg>
          </span>
          <span className="text-sm font-semibold text-text">
            Crea la primera nota
          </span>
          <span className="max-w-xs text-xs text-text-3">
            Escribe una idea, una tarea o lo que necesites guardar en este
            stack.
          </span>
        </button>
      ) : (
        <section className="mt-10">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-text">
                Notas{" "}
                <span className="text-sm font-normal text-text-3">
                  ({notebook.notes.length})
                </span>
              </h2>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectTag(null);
                    setPinnedOnly(false);
                  }}
                  aria-pressed={!activeTag && !pinnedOnly}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition active:scale-95 ${
                    !activeTag && !pinnedOnly
                      ? "border-text bg-text text-white shadow-sm"
                      : "border-border bg-surface text-text-2 hover:border-border-strong hover:bg-surface-2 hover:text-text"
                  }`}
                >
                  Todas
                  <span
                    className={`rounded-full px-1.5 py-px text-[9px] ${
                      !activeTag && !pinnedOnly
                        ? "bg-white/20 text-white"
                        : "bg-surface-2 text-text-3"
                    }`}
                  >
                    {notebook.notes.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPinnedOnly(true);
                    onSelectTag(null);
                  }}
                  aria-pressed={pinnedOnly}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition active:scale-95 ${
                    pinnedOnly
                      ? "border-text bg-text text-white shadow-sm"
                      : "border-border bg-surface text-text-2 hover:border-border-strong hover:bg-surface-2 hover:text-text"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-3"
                  >
                    <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
                    <path d="M12 14v7" />
                  </svg>
                  Fijadas
                  <span
                    className={`rounded-full px-1.5 py-px text-[9px] ${
                      pinnedOnly
                        ? "bg-white/20 text-white"
                        : "bg-surface-2 text-text-3"
                    }`}
                  >
                    {pinnedCount}
                  </span>
                </button>

                {tags.length > 0 && (
                  <span className="mx-0.5 h-4 w-px bg-border" />
                )}

                {tags.map((tag) => {
                  const active =
                    activeTag?.toLowerCase() === tag.label.toLowerCase();
                  const count =
                    tagCounts.get(tag.label.toLowerCase()) ?? 0;

                  return (
                    <button
                      key={tag.label}
                      type="button"
                      onClick={() => {
                        onSelectTag(active ? null : tag.label);
                        setPinnedOnly(false);
                      }}
                      aria-pressed={active}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition hover:brightness-[0.98] active:scale-95"
                      style={
                        active
                          ? {
                              backgroundColor: tag.color,
                              borderColor: tag.color,
                              color: "#fff",
                            }
                          : {
                              backgroundColor: `${tag.color}12`,
                              borderColor: `${tag.color}30`,
                              color: tag.color,
                            }
                      }
                    >
                      <span
                        className={
                          active
                            ? "size-1.5 rounded-full bg-white/80"
                            : "size-1.5 rounded-full"
                        }
                        style={
                          active ? undefined : { backgroundColor: tag.color }
                        }
                      />
                      #{tag.label}
                      <span
                        className={`rounded-full px-1.5 py-px text-[9px] ${
                          active ? "bg-white/20 text-white" : "bg-white/60"
                        }`}
                        style={active ? undefined : { color: tag.color }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div
                className={`flex h-9 items-center overflow-hidden rounded-xl border bg-surface transition-[width] duration-300 ease-out ${
                  searchOpen
                    ? "w-56 border-border-strong"
                    : "w-9 border-border"
                }`}
              >
                <button
                  type="button"
                  onClick={toggleSearch}
                  aria-label={searchOpen ? "Cerrar búsqueda" : "Buscar notas"}
                  title={searchOpen ? "Cerrar búsqueda" : "Buscar notas"}
                  className="grid size-9 shrink-0 place-items-center text-text-3 transition hover:bg-surface-2 hover:text-text"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    className="size-4"
                  >
                    <path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
                </button>
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSearch("");
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Buscar notas..."
                  className={`min-w-0 flex-1 bg-transparent pr-2 text-sm text-text outline-none placeholder:text-text-3 transition-opacity duration-200 ${
                    searchOpen
                      ? "opacity-100"
                      : "pointer-events-none opacity-0"
                  }`}
                />
              </div>

              <div className="flex items-center rounded-xl border border-border bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => onViewChange("grid")}
                  aria-label="Vista de cuadrícula"
                  title="Vista de cuadrícula"
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    view === "grid"
                      ? "bg-text text-white"
                      : "text-text-3 hover:bg-surface-2 hover:text-text"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                  >
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onViewChange("list")}
                  aria-label="Vista de lista"
                  title="Vista de lista"
                  className={`grid size-8 place-items-center rounded-lg transition ${
                    view === "list"
                      ? "bg-text text-white"
                      : "text-text-3 hover:bg-surface-2 hover:text-text"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    className="size-4"
                  >
                    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-border bg-surface-2/40 px-4 py-8 text-center text-sm text-text-3">
              {q
                ? `Sin resultados para “${search.trim() || query.trim()}”`
                : activeTag
                  ? `Sin notas con #${activeTag}`
                  : pinnedOnly
                    ? "No hay notas fijadas"
                    : "Sin notas"}
            </p>
          ) : view === "grid" ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((note) => (
                <motion.div
                  key={note.id}
                  layout
                  draggable
                  onDragStartCapture={(event) => {
                    setDraggedNoteId(note.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", note.id);
                  }}
                  onDragOver={handleNoteDragOver(note.id)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDraggedNoteId(null);
                  }}
                  onDragEndCapture={() => setDraggedNoteId(null)}
                  transition={{ type: "spring", stiffness: 450, damping: 38 }}
                  className={`h-full min-w-0 cursor-grab active:cursor-grabbing ${
                    draggedNoteId === note.id ? "opacity-40" : ""
                  }`}
                >
                  <NoteCard
                    note={note}
                    color={notebook.color}
                    onOpen={() => onOpenNote(note.id)}
                    onTogglePin={() => onToggleNotePin(note.id)}
                  />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="mt-5 flex flex-col gap-2">
              {visible.map((note) => (
                <motion.div
                  key={note.id}
                  layout
                  draggable
                  onDragStartCapture={(event) => {
                    setDraggedNoteId(note.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", note.id);
                  }}
                  onDragOver={handleNoteDragOver(note.id)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDraggedNoteId(null);
                  }}
                  onDragEndCapture={() => setDraggedNoteId(null)}
                  transition={{ type: "spring", stiffness: 450, damping: 38 }}
                  className={`min-w-0 cursor-grab active:cursor-grabbing ${
                    draggedNoteId === note.id ? "opacity-40" : ""
                  }`}
                >
                  <NoteRow
                    note={note}
                    color={notebook.color}
                    onOpen={() => onOpenNote(note.id)}
                    onTogglePin={() => onToggleNotePin(note.id)}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function NoteCard({
  note,
  color,
  onOpen,
  onTogglePin,
}: {
  note: Note;
  color: string;
  onOpen: () => void;
  onTogglePin: () => void;
}) {
  const tags = getNoteTags(note).slice(0, 2);
  const preview = stripHtml(note.content);

  return (
    <div className="group relative flex h-full min-h-[172px] overflow-hidden rounded-2xl border border-border bg-surface transition duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[0_14px_34px_rgba(28,25,23,0.07)]">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full w-full flex-col p-4 text-left"
      >
        <span className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: `${color}1a`,
              color,
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-[18px]"
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
              <path d="M14 3v5h5M9 12h6M9 16h4" />
            </svg>
          </span>

          <span className="min-w-0 flex-1 pr-8">
            <span className="block truncate text-sm font-semibold text-text">
              {note.title || "Sin título"}
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-[10px] text-text-3">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {formatDate(note.updatedAt)}
              <span className="text-text-3/40">·</span>
              <span>{note.type === "quick" ? "Rápida" : "Nota"}</span>
            </span>
          </span>
        </span>

        <span className="mt-3 block rounded-xl bg-surface-2/70 px-3 py-2.5">
          <span className="line-clamp-2 block text-xs leading-relaxed text-text-2/90">
            {preview || "Nota vacía"}
          </span>
        </span>

        <span className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="flex min-w-0 flex-wrap gap-1">
            {tags.length === 0 ? (
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium text-text-3">
                Sin etiquetas
              </span>
            ) : (
              tags.map((tag) => (
                <span
                  key={tag.label}
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: `${tag.color}1a`,
                    color: tag.color,
                  }}
                >
                  #{tag.label}
                </span>
              ))
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-blue-ink">
            Abrir
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3 transition group-hover:translate-x-0.5"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={onTogglePin}
        aria-label={note.pinned ? "Desfijar nota" : "Fijar nota"}
        title={note.pinned ? "Desfijar" : "Fijar"}
        className={`absolute right-3 top-3 grid size-7 place-items-center rounded-full border bg-surface/90 backdrop-blur transition hover:bg-surface-2 ${
          note.pinned
            ? "border-blue-border text-blue-ink"
            : "border-border text-text-3 hover:text-text-2"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-3.5"
        >
          <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
          <path d="M12 14v7" />
        </svg>
      </button>
    </div>
  );
}

function NoteRow({
  note,
  color,
  onOpen,
  onTogglePin,
}: {
  note: Note;
  color: string;
  onOpen: () => void;
  onTogglePin: () => void;
}) {
  const tags = getNoteTags(note).slice(0, 3);
  const preview = stripHtml(note.content);

  return (
    <div className="group relative flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition hover:border-border-strong hover:shadow-[0_8px_22px_rgba(28,25,23,0.05)]">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-xl"
        style={{ backgroundColor: `${color}1a`, color }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
          <path d="M14 3v5h5M9 12h6M9 16h4" />
        </svg>
      </span>

      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-text">
              {note.title || "Sin título"}
            </span>
            {note.pinned && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3 shrink-0 text-blue-ink"
              >
                <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
                <path d="M12 14v7" />
              </svg>
            )}
          </span>
          <span className="mt-0.5 block truncate text-xs text-text-3">
            {preview || "Nota vacía"}
          </span>
        </span>

        <span className="hidden shrink-0 items-center gap-1 md:flex">
          {tags.length === 0 ? (
            <span className="text-[10px] text-text-3/70">Sin etiquetas</span>
          ) : (
            tags.map((tag) => (
              <span
                key={tag.label}
                className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: `${tag.color}1a`,
                  color: tag.color,
                }}
              >
                #{tag.label}
              </span>
            ))
          )}
        </span>

        <span className="shrink-0 text-[10px] text-text-3">
          {formatDate(note.updatedAt)}
        </span>
      </button>

      <button
        type="button"
        onClick={onTogglePin}
        aria-label={note.pinned ? "Desfijar nota" : "Fijar nota"}
        title={note.pinned ? "Desfijar" : "Fijar"}
        className={`grid size-7 shrink-0 place-items-center rounded-full border transition hover:bg-surface-2 ${
          note.pinned
            ? "border-blue-border text-blue-ink"
            : "border-border text-text-3 hover:text-text-2"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-3.5"
        >
          <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
          <path d="M12 14v7" />
        </svg>
      </button>

      <button
        type="button"
        onClick={onOpen}
        aria-label="Abrir nota"
        title="Abrir nota"
        className="grid size-7 shrink-0 place-items-center rounded-full text-text-3 transition hover:bg-surface-2 hover:text-text"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-3.5"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}
