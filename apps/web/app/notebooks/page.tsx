"use client";
import {
  useNotebooks,
  createNoteTitle,
  addNote,
  updaetNote,
  deleteNotebook,
  reorderNotebooks,
  reorderNotes,
  saveNotebooks,
  deleteNote,
  updateNotebook,
  Note,
  NoteComment,
  DevPanelId,
  Tag,
  getNoteTags,
  useQuickNotes,
  saveQuickNotes,
  addQuickNote,
  deleteQuickNote,
  moveQuickNoteToNotebook,
  loadQuickNotes,
} from "@/lib/notebooks";
import NewNotebookModal from "@/app/components/newNotebookModal";
import QuickNoteModal from "@/app/components/quickNoteModal";
import TemplateModal from "@/app/components/templateModal";
import DashboardHome from "@/app/components/dashboardHome";
import NotebookHome from "@/app/components/notebookHome";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";

import ContextMenu from "../components/contextMenu";
import NoteEditor from "../components/noteEditor";
import EditNotebookModal from "../components/editNotebookModal";
import SidebarFooter from "../components/sidebarFooter";
import SearchModal from "../components/searchModal";
import SidebarNoteTags from "../components/sidebarNoteTags";

export default function NotebooksPage() {
  const notebooks = useNotebooks();
  const [showNotebookModal, setShowNotebookModal] = useState(false);
  const [showQuickNoteModal, setShowQuickNoteModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  // estado para hacer cliqueable la card del notebook y abrir sus notas
  const [openNotebookId, setOpenNotebookId] = useState<string | null>(null);

  // abrir notebook/nota desde query param (?open=<id>&note=<id>)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nbId = params.get("open");
    const noteId = params.get("note");
    const quickId = params.get("quick");
    if (nbId) {
      setOpenNotebookId(nbId);
      if (noteId) {
        setSelectedNote({ notebookId: nbId, noteId });
      }
    }
    if (quickId) {
      const allQuick = loadQuickNotes();
      const found = allQuick.find((n) => n.id === quickId);
      if (found) {
        setSelectedQuickNote(found);
        setShowQuickNotes(true);
      }
    }
  }, []);

  const [query, setQuery] = useState("");
  const [noteQuery, setNoteQuery] = useState("");
  const [noteView, setNoteView] = useState<"grid" | "list">("grid");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const [expandedNotebooks, setExpandedNotebooks] = useState<Set<string>>(
    () => new Set(),
  );

  // estados para la nota
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    notebookId: string;
  } | null>(null);

  const [editingNotebookId, setEditingNotebookId] = useState<string | null>(
    null,
  );

  const [selectedNote, setSelectedNote] = useState<{
    notebookId: string;
    noteId: string;
  } | null>(null);

  // estado para arrastrar una nota entre notebooks
  const [dragItem, setDragItem] = useState<{
    fromNotebookId: string;
    noteId: string;
  } | null>(null);

  const [dragQuickNoteId, setDragQuickNoteId] = useState<string | null>(null);
  const [disintegratingId, setDisintegratingId] = useState<string | null>(null);

  const quickNotes = useQuickNotes();
  const [showQuickNotes, setShowQuickNotes] = useState(false);
  const [showHomeActions, setShowHomeActions] = useState(true);
  const [showStacksSection, setShowStacksSection] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(288);
  const [resizingSidebar, setResizingSidebar] = useState(false);

  // ? todas las etiquetas existentes (notebooks + rápidas), sin duplicados
  const allTags = useMemo(() => {
    const seen = new Map<string, Tag>();
    const collect = (notes: Note[]) => {
      for (const note of notes) {
        for (const tag of getNoteTags(note)) {
          const key = tag.label.toLowerCase();
          if (!seen.has(key)) seen.set(key, tag);
        }
      }
    };
    collect(quickNotes);
    for (const nb of notebooks) collect(nb.notes);
    return [...seen.values()];
  }, [notebooks, quickNotes]);

  const matchesTag = (note: Note) =>
    !activeTag ||
    getNoteTags(note).some(
      (t) => t.label.toLowerCase() === activeTag.toLowerCase(),
    );

  const visibleQuickNotes = quickNotes.filter(matchesTag);
  const [quickContextMenu, setQuickContextMenu] = useState<{
    x: number;
    y: number;
    noteId: string;
  } | null>(null);

  // ! Funciones para las quicknotes
  function handleAddQuickNote() {
    const result = addQuickNote(quickNotes);
    saveQuickNotes(result.quickNotes);
    setSelectedNote(null);
    setSelectedQuickNote(result.note);
    setShowQuickNotes(true);
  }

  function handleQuickNoteCreated(noteId: string) {
    const found = loadQuickNotes().find((note) => note.id === noteId);
    if (!found) return;
    setSelectedNote(null);
    setSelectedQuickNote(found);
    setShowQuickNotes(true);
  }

  function handleDeleteQuickNote(noteId: string) {
    saveQuickNotes(deleteQuickNote(quickNotes, noteId));
  }
  const [selectedQuickNote, setSelectedQuickNote] = useState<Note | null>(null);

  function handleClickQuickNote(note: Note) {
    setSelectedNote(null);
    setSelectedQuickNote(note);
  }

  function handleDisintegrateQuickNote(noteId: string) {
    setDisintegratingId(noteId);
    setTimeout(() => {
      saveQuickNotes(deleteQuickNote(quickNotes, noteId));
      setDisintegratingId(null);
      setSelectedQuickNote((prev) => (prev && prev.id === noteId ? null : prev));
    }, 350);
  }

  function handleChangeQuickNoteTitle(noteId: string, title: string) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, title, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, title } : prev,
    );
  }

  function handleChangeQuickNoteContent(noteId: string, content: string) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, content, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, content } : prev,
    );
  }

  function handleChangeQuickNoteTags(noteId: string, tags: Tag[]) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, tags, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, tags } : prev,
    );
  }

  function handleChangeQuickNoteDevMode(noteId: string, devMode: boolean) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, devMode, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, devMode } : prev,
    );
  }

  function handleChangeQuickNoteCode(noteId: string, code: string) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, code, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, code } : prev,
    );
  }

  function handleChangeQuickNotePanelOrder(
    noteId: string,
    devPanelOrder: DevPanelId[],
  ) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, devPanelOrder, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, devPanelOrder } : prev,
    );
  }

  function handleChangeQuickNoteComments(
    noteId: string,
    comments: NoteComment[],
  ) {
    saveQuickNotes(
      quickNotes.map((n) =>
        n.id === noteId
          ? { ...n, comments, updatedAt: new Date().toISOString() }
          : n,
      ),
    );
    setSelectedQuickNote((prev) =>
      prev && prev.id === noteId ? { ...prev, comments } : prev,
    );
  }

  function handleDeleteQuickNoteAndClose(noteId: string) {
    saveQuickNotes(deleteQuickNote(quickNotes, noteId));
    setSelectedQuickNote(null);
    setFocusMode(false);
  }

  function handleMoveQuickNoteToNotebook(noteId: string, notebookId: string) {
    const result = moveQuickNoteToNotebook(
      quickNotes,
      notebooks,
      noteId,
      notebookId,
    );

    saveQuickNotes(result.quickNotes);
    saveNotebooks(result.notebooks);
  }

  const [showNotebookPicker, setShowNotebookPicker] = useState<{
    x: number;
    y: number;
    noteId: string;
  } | null>(null);

  const [noteContextMenu, setNoteContextMenu] = useState<{
    x: number;
    y: number;
    notebookId: string;
    noteId: string;
  } | null>(null);

  const [dragOverNotebookId, setDragOverNotebookId] = useState<string | null>(
    null,
  );

  const [showSearch, setShowSearch] = useState(false);

  // ? atajo "/" para abrir la búsqueda (si no se está escribiendo)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setShowSearch(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleOpenSearchNote(notebookId: string, noteId: string) {
    setSelectedQuickNote(null);
    setOpenNotebookId(notebookId);
    setExpandedNotebooks((prev) => new Set(prev).add(notebookId));
    setSelectedNote({ notebookId, noteId });
  }

  function handleOpenSearchQuickNote(note: Note) {
    setSelectedNote(null);
    setSelectedQuickNote(note);
    setShowQuickNotes(true);
  }

  function handleMoveNote(targetNotebookId: string) {
    if (!dragItem || dragItem.fromNotebookId === targetNotebookId) return;
    const source = notebooks.find((n) => n.id === dragItem.fromNotebookId);
    const note = source?.notes.find((nt) => nt.id === dragItem.noteId);
    if (!source || !note) return;

    const updated = notebooks.map((n) => {
      if (n.id === dragItem.fromNotebookId) {
        return {
          ...n,
          notes: n.notes.filter((nt) => nt.id !== dragItem.noteId),
        };
      }
      if (n.id === targetNotebookId) {
        return { ...n, notes: [...n.notes, note] };
      }
      return n;
    });
    saveNotebooks(updated);
    setExpandedNotebooks((prev) => new Set(prev).add(targetNotebookId));
    setDragItem(null);
    setDragOverNotebookId(null);
  }

  function toggleNotebook(id: string) {
    setExpandedNotebooks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const filterNotebooks = notebooks
    .filter((n) => n.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((n) => !activeTag || n.notes.some(matchesTag))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const handleAddNote = (notebookId: string) => {
    const result = addNote(notebooks, notebookId, createNoteTitle(), "");
    saveNotebooks(result.notebooks);
    setSelectedQuickNote(null);
    setOpenNotebookId(notebookId);
    setExpandedNotebooks((prev) => new Set(prev).add(notebookId));
    setSelectedNote({ notebookId, noteId: result.note.id });
  };

  function handleOpenNotebook(notebookId: string) {
    setSelectedNote(null);
    setSelectedQuickNote(null);
    setNoteQuery("");
    setActiveTag(null);
    setOpenNotebookId(notebookId);
  }

  function handleOpenNote(notebookId: string, noteId: string) {
    setSelectedQuickNote(null);
    setOpenNotebookId(notebookId);
    setExpandedNotebooks((prev) => new Set(prev).add(notebookId));
    setSelectedNote({ notebookId, noteId });
  }

  function handleToggleStar(notebookId: string) {
    const nb = notebooks.find((n) => n.id === notebookId);
    if (!nb) return;
    saveNotebooks(
      updateNotebook(notebooks, notebookId, { starred: !nb.starred }),
    );
  }
  function handleDeleteNotebook(notebookId: string) {
    saveNotebooks(deleteNotebook(notebooks, notebookId));
    setSelectedNote((prev) =>
      prev && prev.notebookId === notebookId ? null : prev,
    );
  }

  function handleTogglePin(notebookId: string) {
    const nb = notebooks.find((n) => n.id === notebookId);
    if (!nb) return;
    saveNotebooks(
      updateNotebook(notebooks, notebookId, { pinned: !nb.pinned }),
    );
  }

  function handleEditNotebook(id: string, name: string, color: string) {
    saveNotebooks(updateNotebook(notebooks, id, { name, color }));
  }

  function handleReorderStacks(orderedIds: string[]) {
    saveNotebooks(reorderNotebooks(notebooks, orderedIds));
  }

  function handleReorderNotes(notebookId: string, orderedIds: string[]) {
    saveNotebooks(reorderNotes(notebooks, notebookId, orderedIds));
  }

  // todo: funcion para eliminar la nota
  const handleDeleteNote = (notebookId: string, noteId: string) => {
    saveNotebooks(deleteNote(notebooks, notebookId, noteId));
    if (selectedNote?.noteId === noteId) {
      setSelectedNote(null);
      setFocusMode(false);
    }
  };

  function handleChangeTitle(noteId: string, title: string) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { title }),
    );
  }

  function handleChangeContent(noteId: string, content: string) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { content }),
    );
  }

  function handleChangeTags(noteId: string, tags: Tag[]) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { tags }),
    );
  }

  function handleChangeDevMode(noteId: string, devMode: boolean) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { devMode }),
    );
  }

  function handleChangeCode(noteId: string, code: string) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { code }),
    );
  }

  function handleChangePanelOrder(noteId: string, devPanelOrder: DevPanelId[]) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, {
        devPanelOrder,
      }),
    );
  }

  function handleChangeComments(noteId: string, comments: NoteComment[]) {
    if (!selectedNote) return;
    saveNotebooks(
      updaetNote(notebooks, selectedNote.notebookId, noteId, { comments }),
    );
  }

  function handleToggleNotePin(notebookId: string, noteId: string) {
    const nb = notebooks.find((n) => n.id === notebookId);
    const note = nb?.notes.find((nt) => nt.id === noteId);
    if (!note) return;
    saveNotebooks(
      updaetNote(notebooks, notebookId, noteId, {
        pinned: !note.pinned,
      }),
    );
  }

  function startSidebarResize(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = sidebarWidth;

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const next = Math.min(
        440,
        Math.max(232, startWidth + moveEvent.clientX - startX),
      );
      setSidebarWidth(next);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setResizingSidebar(false);
    };

    setResizingSidebar(true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return (
    <div className="flex h-screen bg-bg">
      {!focusMode && (
        <aside
          style={{ width: sidebarCollapsed ? 56 : sidebarWidth }}
          className={`relative flex shrink-0 flex-col overflow-hidden border-r border-border bg-surface/70 backdrop-blur-xl ${
            sidebarCollapsed ? "p-2" : "p-4"
          }`}
        >
          {sidebarCollapsed ? (
            <div className="flex h-full flex-col items-center gap-3 pt-1">
              <Link
                href="/"
                className="grid size-9 place-items-center"
                aria-label="Volver al inicio"
              >
                <Image
                  src="/icon.svg"
                  alt="Lyno"
                  width={28}
                  height={28}
                  priority
                  className="size-7 rounded-lg"
                />
              </Link>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Mostrar barra lateral"
                title="Mostrar barra lateral"
                className="grid size-8 place-items-center rounded-lg border border-border text-text-3 transition hover:border-border-strong hover:bg-surface-2 hover:text-text"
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
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M9 4v16M13 9l3 3-3 3" />
                </svg>
              </button>
            </div>
          ) : (
            <>
        {openNotebookId ? (
          (() => {
            const openNb = notebooks.find((n) => n.id === openNotebookId);
            if (!openNb) return null;
            return (
              <>
                <div className="flex items-center justify-between px-1">
                  <Link
                    href="/"
                    className="group flex items-center gap-2.5"
                    aria-label="Volver al inicio"
                  >
                    <Image
                      src="/icon.svg"
                      alt="Lyno"
                      width={28}
                      height={28}
                      priority
                      className="size-7 rounded-lg"
                    />
                    <span className="text-[17px] font-bold tracking-tight text-text">
                      <span className="text-blue-ink">L</span>yno
                      <span className="text-purple-ink">.</span>
                    </span>
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setShowNotebookModal(true)}
                      className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:bg-surface-2 hover:text-text active:scale-95"
                      aria-label="Nuevo notebook"
                    >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.8"
                      stroke="currentColor"
                      className="size-4"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4.5v15m7.5-7.5h-15"
                      />
                    </svg>
                  </button>
                    <button
                      type="button"
                      onClick={() => setSidebarCollapsed(true)}
                      aria-label="Ocultar barra lateral"
                      title="Ocultar barra lateral"
                      className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:bg-surface-2 hover:text-text active:scale-95"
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
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <path d="M9 4v16M16 9l-3 3 3 3" />
                      </svg>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpenNotebookId(null);
                    setSelectedNote(null);
                    setNoteQuery("");
                    setActiveTag(null);
                  }}
                  className="mt-4 flex items-center gap-1.5 px-1 text-xs font-medium text-text-3 transition hover:text-text"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className="size-3.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 19.5 8.25 12l7.5-7.5"
                    />
                  </svg>
                  Volver a stacks
                </button>

                <div className="mt-2 rounded-2xl border border-border bg-surface p-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-xl"
                      style={{ backgroundColor: `${openNb.color}1a` }}
                    >
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: openNb.color }}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">
                        {openNb.name}
                      </p>
                      <p className="text-[11px] text-text-3">
                        {openNb.notes.length} nota
                        {openNb.notes.length === 1 ? "" : "s"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePin(openNb.id)}
                      aria-label={
                        openNb.pinned ? "Desfijar stack" : "Fijar stack"
                      }
                      title={openNb.pinned ? "Desfijar" : "Fijar"}
                      className={`grid size-7 place-items-center rounded-lg transition hover:bg-surface-2 ${
                        openNb.pinned
                          ? "text-blue-ink"
                          : "text-text-3/60 hover:text-text-2"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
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
                      onClick={() => handleToggleStar(openNb.id)}
                      aria-label={
                        openNb.starred ? "Quitar favorito" : "Marcar favorito"
                      }
                      title={openNb.starred ? "Quitar favorito" : "Favorito"}
                      className={`grid size-7 place-items-center rounded-lg transition hover:bg-surface-2 ${
                        openNb.starred
                          ? "text-gold-ink"
                          : "text-text-3/60 hover:text-text-2"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill={openNb.starred ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-3.5"
                      >
                        <path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.1-5.5-2.9-5.5 2.9 1.1-6.1L3.1 9.5l6.2-.9L12 3Z" />
                      </svg>
                    </button>
                  </div>
                  {openNb.tags && openNb.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {openNb.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag.label}
                          className="rounded-full px-1.5 py-px text-[10px] font-medium"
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

                <div className="mt-5 flex items-center justify-between px-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
                    Notas
                  </p>
                  <button
                    type="button"
                    onClick={() => handleAddNote(openNb.id)}
                    aria-label="Añadir nota"
                    title="Añadir nota"
                    className="grid size-6 place-items-center rounded-lg text-text-3 transition hover:bg-surface-2 hover:text-text"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="size-3.5"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </button>
                </div>

                <div className="relative mt-1.5">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-text-3"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                    />
                  </svg>
                  <input
                    value={noteQuery}
                    onChange={(e) => setNoteQuery(e.target.value)}
                    type="text"
                    placeholder="Buscar nota..."
                    className="w-full rounded-xl border border-transparent bg-surface-2 py-2 pr-3 pl-8 text-sm text-text placeholder:text-text-3 transition focus:border-border-strong focus:bg-surface focus:outline-none"
                  />
                </div>

                {(() => {
                  const tags = [
                    ...new Map(
                      openNb.notes
                        .flatMap((note) => getNoteTags(note))
                        .map((tag) => [tag.label.toLowerCase(), tag]),
                    ).values(),
                  ];
                  if (tags.length === 0) return null;
                  return (
                    <div className="mt-2 flex flex-wrap gap-1 px-0.5">
                      {tags.map((tag) => {
                        const active =
                          activeTag?.toLowerCase() === tag.label.toLowerCase();
                        return (
                          <button
                            key={tag.label}
                            type="button"
                            onClick={() =>
                              setActiveTag(active ? null : tag.label)
                            }
                            className="rounded-full px-2 py-0.5 text-[10px] font-medium transition active:scale-95"
                            style={
                              active
                                ? { backgroundColor: tag.color, color: "#fff" }
                                : {
                                    backgroundColor: `${tag.color}1a`,
                                    color: tag.color,
                                  }
                            }
                          >
                            #{tag.label}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                <nav className="mt-2 flex flex-1 flex-col gap-0.5 overflow-y-auto pr-1">
                  {(() => {
                    const q = noteQuery.trim().toLowerCase();
                    const visible = openNb.notes
                      .filter(matchesTag)
                      .filter((note) => !q || note.title.toLowerCase().includes(q));
                    if (visible.length === 0) {
                      return (
                        <p className="px-2 py-2 text-sm text-text-3">
                          {openNb.notes.length === 0
                            ? "Sin notas"
                            : q
                              ? `Sin resultados para “${noteQuery.trim()}”`
                              : `Sin notas con #${activeTag}`}
                        </p>
                      );
                    }
                    return [...visible]
                      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                      .map((note) => (
                        <div
                          key={note.id}
                          className={`group flex items-center gap-1 rounded-xl pr-1 transition duration-100 ease ${
                            selectedNote?.notebookId === openNb.id &&
                            selectedNote.noteId === note.id
                              ? "bg-blue-bg/60"
                              : "hover:bg-surface-2"
                          }`}
                        >
                          <button
                            onClick={() => handleOpenNote(openNb.id, note.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm text-text-2 transition duration-100 ease group-hover:text-text"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="size-3.5 shrink-0 text-text-3/60"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M9 12h6m-6 4h6M10 3.75H6.375A2.625 2.625 0 0 0 3.75 6.375v11.25A2.625 2.625 0 0 0 6.375 20.25h11.25A2.625 2.625 0 0 0 20.25 17.625V6.375A2.625 2.625 0 0 0 17.625 3.75H14M9 3.75a1.5 1.5 0 0 1 3 0h.25A1.5 1.5 0 0 0 15 3.15v.832A1.5 1.5 0 0 0 15 5.25V6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-.75a1.5 1.5 0 0 0 0-.9V3.75Z"
                              />
                            </svg>
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate">{note.title}</span>
                              <SidebarNoteTags note={note} />
                            </span>
                          </button>
                          <button
                            onClick={() =>
                              handleToggleNotePin(openNb.id, note.id)
                            }
                            aria-label={
                              note.pinned ? "Desfijar nota" : "Fijar nota"
                            }
                            title={note.pinned ? "Desfijar" : "Fijar"}
                            className={`shrink-0 rounded-md p-1 transition ${
                              note.pinned
                                ? "text-blue-ink"
                                : "text-text-3/60 hover:text-text-2"
                            }`}
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="size-3.5"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z"
                              />
                            </svg>
                          </button>
                        </div>
                      ))
                  })()}

                  <button
                    type="button"
                    onClick={() => handleAddNote(openNb.id)}
                    className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-2 py-2 text-sm font-medium text-text-3 transition duration-100 ease hover:border-border-strong hover:bg-surface-2 hover:text-text-2"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="2"
                      stroke="currentColor"
                      className="size-4"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4.5v15m7.5-7.5h-15"
                      />
                    </svg>
                    Añadir nota
                  </button>
                </nav>
                <SidebarFooter onOpenSearch={() => setShowSearch(true)} />
              </>
            );
          })()
        ) : (
          <>
            <div className="flex items-center justify-between px-1">
              <Link
                href="/"
                className="group flex items-center gap-2.5"
                aria-label="Volver al inicio"
              >
                <Image
                  src="/icon.svg"
                  alt="Lyno"
                  width={28}
                  height={28}
                  priority
                  className="size-7 rounded-lg"
                />
                <span className="text-[17px] font-bold tracking-tight text-text">
                  <span className="text-blue-ink">L</span>yno
                  <span className="text-purple-ink">.</span>
                </span>
              </Link>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowNotebookModal(true)}
                  className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:bg-surface-2 hover:text-text active:scale-95"
                  aria-label="Nuevo notebook"
                >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.8"
                  stroke="currentColor"
                  className="size-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4.5v15m7.5-7.5h-15"
                  />
                </svg>
              </button>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  aria-label="Ocultar barra lateral"
                  title="Ocultar barra lateral"
                  className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:bg-surface-2 hover:text-text active:scale-95"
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
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M9 4v16M16 9l-3 3 3 3" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-border bg-surface p-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-text-3">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                  >
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20c.7-3.4 3.4-5.5 7-5.5s6.3 2.1 7 5.5" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-text">
                    Inicia sesión
                  </p>
                  <p className="truncate text-[11px] text-text-3">
                    para trabajar en equipo
                  </p>
                </div>
                <span className="rounded-full border border-border px-1.5 py-px text-[10px] font-medium text-text-3">
                  pronto
                </span>
              </div>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setShowHomeActions((v) => !v)}
                aria-expanded={showHomeActions}
                className="flex w-full items-center gap-2 px-1 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3 transition hover:text-text-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`size-3 transition-transform duration-200 ${
                    showHomeActions ? "" : "-rotate-90"
                  }`}
                >
                  <path d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
                Home
                <span className="ml-auto text-[10px] font-medium normal-case tracking-normal text-text-3/70">
                  4
                </span>
              </button>

              {showHomeActions && (
                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setShowNotebookModal(true)}
                    title="Nuevo notebook"
                    className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-text-2 transition hover:bg-surface-2 hover:text-text"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-md bg-blue-bg text-blue-ink">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="size-3"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                    Nuevo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickNoteModal(true)}
                    title="Nota rápida"
                    className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-text-2 transition hover:bg-surface-2 hover:text-text"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-md bg-gold-bg text-gold-ink">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-3"
                      >
                        <path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z" />
                      </svg>
                    </span>
                    Rápida
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTemplateModal(true)}
                    title="Plantillas"
                    className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-text-2 transition hover:bg-surface-2 hover:text-text"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-md bg-purple-bg text-purple-ink">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-3"
                      >
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <path d="M3 9h18M9 21V9" />
                      </svg>
                    </span>
                    Plantillas
                  </button>
                  <button
                    type="button"
                    disabled
                    title="Canvas llegará pronto"
                    className="flex min-w-0 cursor-not-allowed items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] text-text-3 opacity-60"
                  >
                    <span className="grid size-5 shrink-0 place-items-center rounded-md bg-rose-bg text-rose-ink">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-3"
                      >
                        <path d="M12 19l7-7a4.2 4.2 0 0 0-6-6l-7 7v6h6Z" />
                        <path d="m15 5 4 4" />
                      </svg>
                    </span>
                    Canvas
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center gap-1 px-1">
              <button
                type="button"
                onClick={() => setShowStacksSection((v) => !v)}
                aria-expanded={showStacksSection}
                className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3 transition hover:text-text-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`size-3 transition-transform duration-200 ${
                    showStacksSection ? "" : "-rotate-90"
                  }`}
                >
                  <path d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
                Stacks
                <span className="ml-auto text-[10px] font-medium normal-case tracking-normal text-text-3/70">
                  {notebooks.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                aria-label="Buscar notas"
                title="Buscar notas (/)"
                className="grid size-6 shrink-0 place-items-center rounded-lg text-text-3 transition hover:bg-surface-2 hover:text-text"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="size-3.5"
                >
                  <path d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </button>
            </div>

            {showStacksSection && (
              <>
                <div className="relative mt-1.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
                className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-text-3"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="text"
                placeholder="Buscar stack..."
                className="w-full rounded-xl border border-transparent bg-surface-2 py-2 pr-3 pl-8 text-sm text-text placeholder:text-text-3 transition focus:border-border-strong focus:bg-surface focus:outline-none"
              />
            </div>

            {/* filtro por etiquetas */}
            {allTags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1 px-0.5">
                {allTags.map((tag) => {
                  const active =
                    activeTag?.toLowerCase() === tag.label.toLowerCase();
                  return (
                    <button
                      key={tag.label}
                      type="button"
                      onClick={() =>
                        setActiveTag(active ? null : tag.label)
                      }
                      title={
                        active
                          ? "Quitar filtro"
                          : `Filtrar por #${tag.label}`
                      }
                      className="rounded-full px-2 py-0.5 text-[11px] font-medium transition active:scale-95"
                      style={
                        active
                          ? { backgroundColor: tag.color, color: "#fff" }
                          : {
                              backgroundColor: `${tag.color}1a`,
                              color: tag.color,
                            }
                      }
                    >
                      #{tag.label}
                    </button>
                  );
                })}
              </div>
            )}
              </>
            )}

            <nav className="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto pr-1">
              {showStacksSection && (
                <>
                  {filterNotebooks.length === 0 && (
                <p className="px-2 py-2 text-sm text-text-3">
                  {notebooks.length === 0
                    ? "Sin notebooks aún"
                    : "Sin resultados"}
                </p>
              )}

              {filterNotebooks.map((n) => {
                const isOpen = expandedNotebooks.has(n.id);
                return (
                  <div
                    key={n.id}
                    className={`rounded-xl transition-colors duration-100 ${
                      dragOverNotebookId === n.id
                        ? "bg-blue-bg/60 ring-2 ring-blue-border"
                        : ""
                    }`}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({
                        x: e.clientX,
                        y: e.clientY,
                        notebookId: n.id,
                      });
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverNotebookId(n.id);
                    }}
                    onDragLeave={() =>
                      setDragOverNotebookId((prev) =>
                        prev === n.id ? null : prev,
                      )
                    }
                    // ? modificacion para editar para hacer posible el dragAnDrop de las rapidas
                    onDrop={(e) => {
                      e.preventDefault();
                      if(dragQuickNoteId){
                        handleMoveQuickNoteToNotebook(dragQuickNoteId, n.id)
                        setDragQuickNoteId(null)
                      } else {  
                        handleMoveNote(n.id)
                      }
                    }}
                  >
                    <div className="group flex items-center gap-1 rounded-xl border border-transparent bg-surface p-1 transition duration-100 ease hover:border-border hover:shadow-[0_4px_14px_rgba(28,25,23,0.05)]">
                      <button
                        onClick={() => handleOpenNotebook(n.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left"
                      >
                        <span
                          className="flex size-6 shrink-0 items-center justify-center rounded-lg"
                          style={{ backgroundColor: n.color + "1a" }}
                        >
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: n.color }}
                          />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-2 group-hover:text-text">
                          {n.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-text-3/70">
                          {n.notes.length}
                        </span>
                      </button>

                      <button
                        onClick={() => handleToggleStar(n.id)}
                        aria-label={
                          n.starred ? "Quitar de favoritos" : "Marcar favorito"
                        }
                        title={n.starred ? "Quitar favorito" : "Favorito"}
                        className={`shrink-0 rounded-md p-1 transition ${
                          n.starred
                            ? "text-gold-ink"
                            : "text-text-3/60 hover:text-text-2"
                        }`}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill={n.starred ? "currentColor" : "none"}
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-3.5"
                        >
                          <path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.1-5.5-2.9-5.5 2.9 1.1-6.1L3.1 9.5l6.2-.9L12 3Z" />
                        </svg>
                      </button>

                      <button
                        onClick={() => handleTogglePin(n.id)}
                        aria-label={
                          n.pinned ? "Desfijar notebook" : "Fijar notebook"
                        }
                        title={n.pinned ? "Desfijar" : "Fijar"}
                        className={`shrink-0 rounded-md p-1 transition ${
                          n.pinned
                            ? "text-blue-ink"
                            : "text-text-3/60 hover:text-text-2"
                        }`}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-3.5"
                        >
                          <path d="M9 3h6l-.75 5.25L18 12v2H6v-2l3.75-3.75L9 3Z" />
                          <path d="M12 14v7" />
                        </svg>
                      </button>

                      <button
                        onClick={() => toggleNotebook(n.id)}
                        aria-label="Expandir notas"
                        className={`shrink-0 rounded-md p-1 text-text-3/60 transition-transform duration-200 hover:text-text-2 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth="2"
                          stroke="currentColor"
                          className="size-3.5"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m19.5 8.25-7.5 7.5-7.5-7.5"
                          />
                        </svg>
                      </button>
                    </div>

                    {isOpen && (
                      <div className="animate-notes-expand mt-1 ml-3 flex flex-col gap-0.5 border-l border-border pl-3">
                      {(() => {
                        const visible = n.notes.filter(matchesTag);
                        if (visible.length === 0) {
                          return (
                            <p className="px-2 py-1 text-sm text-text-3">
                              {n.notes.length === 0
                                ? "Sin notas"
                                : `Sin notas con #${activeTag}`}
                            </p>
                          );
                        }
                        return [...visible]
                          .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                          .map((note) => (
                              <div
                                key={note.id}
                                className="group flex items-center gap-1 rounded-lg transition duration-100 ease hover:bg-surface-2"
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setNoteContextMenu({
                                    x: e.clientX,
                                    y: e.clientY,
                                    notebookId: n.id,
                                    noteId: note.id,
                                  });
                                }}
                              >
                                <button
                                  draggable
                                  onDragStart={() =>
                                    setDragItem({
                                      fromNotebookId: n.id,
                                      noteId: note.id,
                                    })
                                  }
                                  onDragEnd={() => {
                                    setDragItem(null);
                                    setDragOverNotebookId(null);
                                  }}
                                  onClick={() => handleOpenNote(n.id, note.id)}
                                  className="flex min-w-0 flex-1 cursor-grab items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-text-2 transition duration-100 ease group-hover:text-text active:cursor-grabbing"
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1.5"
                                    stroke="currentColor"
                                    className="size-3.5 shrink-0 text-text-3/60"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="M9 12h6m-6 4h6M10 3.75H6.375A2.625 2.625 0 0 0 3.75 6.375v11.25A2.625 2.625 0 0 0 6.375 20.25h11.25A2.625 2.625 0 0 0 20.25 17.625V6.375A2.625 2.625 0 0 0 17.625 3.75H14M9 3.75a1.5 1.5 0 0 1 3 0h.25A1.5 1.5 0 0 0 15 3.15v.832A1.5 1.5 0 0 0 15 5.25V6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-.75a1.5 1.5 0 0 0 0-.9V3.75Z"
                                    />
                                  </svg>
                                  <span className="flex min-w-0 flex-1 flex-col">
                                    <span className="truncate">
                                      {note.title}
                                    </span>
                                    <SidebarNoteTags note={note} />
                                  </span>
                                </button>
                                <button
                                  onClick={() =>
                                    handleToggleNotePin(n.id, note.id)
                                  }
                                  aria-label={
                                    note.pinned ? "Desfijar nota" : "Fijar nota"
                                  }
                                  title={note.pinned ? "Desfijar" : "Fijar"}
                                  className={`shrink-0 rounded-md p-1 transition ${
                                    note.pinned
                                      ? "text-blue-ink"
                                      : "text-text-3/60 hover:text-text-2"
                                  }`}
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth="1.5"
                                    stroke="currentColor"
                                    className="size-3.5"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10"
                                    />
                                  </svg>
                                </button>
                              </div>
                            ))
                      })()}
                      </div>
                    )}
                  </div>
                );
              })}
                </>
              )}
              <div className="mt-4 border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setShowQuickNotes((v) => !v)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className={`size-3.5 transition-transform duration-200 ${showQuickNotes ? "rotate-180" : ""}`}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m19.5 8.25-7.5 7.5-7.5-7.5"
                    />
                  </svg>
                  Notas rápidas
                  <span className="ml-auto text-[11px] text-text-3/70">
                    {quickNotes.length}
                  </span>
                </button>

                {showQuickNotes && (
                  <div className="mt-1 ml-3 flex flex-col gap-0.5 border-l border-border pl-3">
                    {visibleQuickNotes.length === 0 ? (
                      <p className="px-2 py-1 text-sm text-text-3">
                        {quickNotes.length === 0
                          ? "Sin notas rápidas"
                          : `Sin notas rápidas con #${activeTag}`}
                      </p>
                    ) : (
                      visibleQuickNotes.map((note) => (
                        <div
                          key={note.id}
                          className={`group flex items-center gap-1 rounded-lg transition duration-100 ease hover:bg-surface-2 ${disintegratingId === note.id ? "animate-disintegrate" : ""}`}
                        >
                          <button
                            draggable
                            onDragStart={() => setDragQuickNoteId(note.id)}
                            onDragEnd={() => setDragQuickNoteId(null)}
                            onClick={() => handleClickQuickNote(note)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setQuickContextMenu({
                                x: e.clientX,
                                y: e.clientY,
                                noteId: note.id,
                              });
                            }}
                            className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-text-2 transition duration-100 ease group-hover:text-text"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              className="size-3.5 shrink-0 text-yellow-400"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18"
                              />
                            </svg>
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate">{note.title}</span>
                              <SidebarNoteTags note={note} />
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisintegrateQuickNote(note.id)}
                            className="shrink-0 rounded p-1 text-text-3/60 opacity-0 transition-all duration-150 hover:text-error-ink group-hover:opacity-100"
                            aria-label="Eliminar nota rápida"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="2"
                              stroke="currentColor"
                              className="size-3"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18 18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>
                      ))
                    )}

                    <button
                      type="button"
                      onClick={handleAddQuickNote}
                      className="mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-text-3 transition duration-100 ease hover:bg-surface-2 hover:text-text-2"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="2"
                        stroke="currentColor"
                        className="size-3.5"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 4.5v15m7.5-7.5h-15"
                        />
                      </svg>
                      Nueva nota rápida
                    </button>
                  </div>
                )}
              </div>
            </nav>
            <SidebarFooter onOpenSearch={() => setShowSearch(true)} />
          </>
        )}
            </>
          )}

          {!sidebarCollapsed && (
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Ajustar ancho de la barra lateral"
              title="Arrastra para ajustar el ancho"
              onPointerDown={startSidebarResize}
              className="absolute right-0 top-0 z-30 hidden h-full w-2 translate-x-1/2 cursor-col-resize touch-none md:block"
            >
              <span className="mx-auto h-full w-px bg-transparent transition hover:bg-brand/50" />
            </div>
          )}
        </aside>
      )}

      {resizingSidebar && (
        <div className="fixed inset-0 z-[100] cursor-col-resize select-none" />
      )}

      <main className="flex-1 overflow-y-auto bg-bg">
        {selectedQuickNote ? (
          <NoteEditor
            key={selectedQuickNote.id}
            note={selectedQuickNote}
            onChangeTitle={(t) =>
              handleChangeQuickNoteTitle(selectedQuickNote.id, t)
            }
            onChangeContent={(c) =>
              handleChangeQuickNoteContent(selectedQuickNote.id, c)
            }
            onChangeTags={(tags) =>
              handleChangeQuickNoteTags(selectedQuickNote.id, tags)
            }
            onChangeDevMode={(devMode) =>
              handleChangeQuickNoteDevMode(selectedQuickNote.id, devMode)
            }
            onChangeCode={(code) =>
              handleChangeQuickNoteCode(selectedQuickNote.id, code)
            }
            onChangePanelOrder={(order) =>
              handleChangeQuickNotePanelOrder(selectedQuickNote.id, order)
            }
            onChangeComments={(comments) =>
              handleChangeQuickNoteComments(selectedQuickNote.id, comments)
            }
            focusMode={focusMode}
            onToggleFocusMode={() => setFocusMode((v) => !v)}
            onClose={() => {
              setSelectedQuickNote(null);
              setFocusMode(false);
            }}
            onDelete={() => handleDeleteQuickNoteAndClose(selectedQuickNote.id)}
          />
        ) : selectedNote ? (
          (() => {
            const nb = notebooks.find((n) => n.id === selectedNote.notebookId);
            const note = nb?.notes.find((nt) => nt.id === selectedNote.noteId);
            if (!nb || !note) return null;
            return (
              <NoteEditor
                key={note.id}
                onDelete={() => handleDeleteNote(nb.id, note.id)}
                notebook={nb}
                note={note}
                onChangeTitle={(t) => handleChangeTitle(note.id, t)}
                onChangeContent={(c) => handleChangeContent(note.id, c)}
                onChangeTags={(tags) => handleChangeTags(note.id, tags)}
                onChangeDevMode={(devMode) =>
                  handleChangeDevMode(note.id, devMode)
                }
                onChangeCode={(code) => handleChangeCode(note.id, code)}
                onChangePanelOrder={(order) =>
                  handleChangePanelOrder(note.id, order)
                }
                onChangeComments={(comments) =>
                  handleChangeComments(note.id, comments)
                }
                focusMode={focusMode}
                onToggleFocusMode={() => setFocusMode((v) => !v)}
                onClose={() => {
                  setSelectedNote(null);
                  setFocusMode(false);
                }}
              />
            );
          })()
        ) : openNotebookId ? (
          (() => {
            const openNb = notebooks.find((n) => n.id === openNotebookId);
            if (!openNb) return null;
            return (
              <NotebookHome
                notebook={openNb}
                query={noteQuery}
                view={noteView}
                onViewChange={setNoteView}
                activeTag={activeTag}
                onAddNote={() => handleAddNote(openNb.id)}
                onOpenNote={(noteId) => handleOpenNote(openNb.id, noteId)}
                onToggleNotePin={(noteId) =>
                  handleToggleNotePin(openNb.id, noteId)
                }
                onOpenSearch={() => setShowSearch(true)}
                onSelectTag={setActiveTag}
                onTogglePin={() => handleTogglePin(openNb.id)}
                onToggleStar={() => handleToggleStar(openNb.id)}
                onReorderNotes={(orderedIds) =>
                  handleReorderNotes(openNb.id, orderedIds)
                }
              />
            );
          })()
        ) : (
          <DashboardHome
            notebooks={notebooks}
            onNewNotebook={() => setShowNotebookModal(true)}
            onNewQuickNote={() => setShowQuickNoteModal(true)}
            onOpenTemplates={() => setShowTemplateModal(true)}
            onOpenSearch={() => setShowSearch(true)}
            onOpenNotebook={handleOpenNotebook}
            onOpenNote={handleOpenNote}
            onAddNote={handleAddNote}
            onTogglePin={handleTogglePin}
            onToggleStar={handleToggleStar}
            onReorderStacks={handleReorderStacks}
          />
        )}
      </main>

      <NewNotebookModal
        isOpen={showNotebookModal}
        onClose={() => setShowNotebookModal(false)}
      />

      <QuickNoteModal
        isOpen={showQuickNoteModal}
        onClose={() => setShowQuickNoteModal(false)}
        onCreated={handleQuickNoteCreated}
      />

      <TemplateModal
        isOpen={showTemplateModal}
        onClose={() => setShowTemplateModal(false)}
        onCreated={handleQuickNoteCreated}
      />

      <EditNotebookModal
        isOpen={editingNotebookId !== null}
        notebook={notebooks.find((n) => n.id === editingNotebookId) ?? null}
        onSave={handleEditNotebook}
        onClose={() => setEditingNotebookId(null)}
      />

      <SearchModal
        isOpen={showSearch}
        onClose={() => setShowSearch(false)}
        notebooks={notebooks}
        quickNotes={quickNotes}
        onOpenNote={handleOpenSearchNote}
        onOpenQuickNote={handleOpenSearchQuickNote}
      />

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          pinned={
            notebooks.find((n) => n.id === contextMenu.notebookId)?.pinned ??
            false
          }
          onTogglePin={() => handleTogglePin(contextMenu.notebookId)}
          onEditNotebook={() => setEditingNotebookId(contextMenu.notebookId)}
          onAddNote={() => handleAddNote(contextMenu.notebookId)}
          onDeleteNotebook={() => handleDeleteNotebook(contextMenu.notebookId)}
          onClose={() => setContextMenu(null)}
        />
      )}

      {quickContextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setQuickContextMenu(null)}
          />
          <div
            className="fixed z-50 flex w-48 flex-col rounded-xl border border-border bg-surface py-1 shadow-lg"
            style={{ left: quickContextMenu.x, top: quickContextMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setShowNotebookPicker({
                  x: quickContextMenu.x,
                  y: quickContextMenu.y,
                  noteId: quickContextMenu.noteId,
                });
                setQuickContextMenu(null);
              }}
              className="px-4 py-2 text-left text-sm text-text-2 hover:bg-surface-2"
            >
              Agregar a notebook
            </button>
            <button
              type="button"
              onClick={() => {
                handleDeleteQuickNote(quickContextMenu.noteId);
                setQuickContextMenu(null);
              }}
              className="px-4 py-2 text-left text-sm text-error-ink hover:bg-error-bg"
            >
              Eliminar nota
            </button>
          </div>
        </>
      )}

      {noteContextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setNoteContextMenu(null)}
          />
          <div
            className="fixed z-50 flex w-48 flex-col rounded-xl border border-border bg-surface py-1 shadow-lg"
            style={{ left: noteContextMenu.x, top: noteContextMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                handleToggleNotePin(
                  noteContextMenu.notebookId,
                  noteContextMenu.noteId,
                );
                setNoteContextMenu(null);
              }}
              className="px-4 py-2 text-left text-sm text-text-2 hover:bg-surface-2"
            >
              {notebooks
                .find((n) => n.id === noteContextMenu.notebookId)
                ?.notes.find((nt) => nt.id === noteContextMenu.noteId)?.pinned
                ? "Desfijar nota"
                : "Fijar nota"}
            </button>
            <button
              type="button"
              onClick={() => {
                handleDeleteNote(
                  noteContextMenu.notebookId,
                  noteContextMenu.noteId,
                );
                setNoteContextMenu(null);
              }}
              className="px-4 py-2 text-left text-sm text-error-ink hover:bg-error-bg"
            >
              Eliminar nota
            </button>
          </div>
        </>
      )}

      {showNotebookPicker && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowNotebookPicker(null)}
          />
          <div
            className="fixed z-50 flex w-52 flex-col rounded-xl border border-border bg-surface py-1 shadow-lg"
            style={{ left: showNotebookPicker.x, top: showNotebookPicker.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="px-4 py-1.5 text-xs font-medium text-text-3">
              Selecciona un notebook
            </p>
            {notebooks.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  handleMoveQuickNoteToNotebook(
                    showNotebookPicker.noteId,
                    n.id,
                  );
                  setShowNotebookPicker(null);
                }}
                className="flex items-center gap-2 px-4 py-2 text-left text-sm text-text-2 hover:bg-surface-2"
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: n.color }}
                />
                {n.name}
              </button>
            ))}
            {notebooks.length === 0 && (
              <p className="px-4 py-2 text-sm text-text-3">Sin notebooks</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
