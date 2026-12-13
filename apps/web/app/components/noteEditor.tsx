"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { TextStyle } from "@tiptap/extension-text-style";
import {
  Notebook,
  Note,
  NoteComment,
  DevPanelId,
  Tag,
  getNoteTags,
  createTag,
  createNoteComment,
} from "@/lib/notebooks";
import {
  copyToClipboard,
  exportDocx,
  exportMd,
  exportPdf,
  exportTxt,
} from "@/lib/export-note";
import FormatToolbar from "./formatToolbar";

type EditorNodeProps = {
  notebook?: Notebook;
  note: Note;
  onChangeTitle: (title: string) => void;
  onChangeContent: (content: string) => void;
  onChangeTags: (tags: Tag[]) => void;
  onChangeDevMode?: (devMode: boolean) => void;
  onChangeCode?: (code: string) => void;
  onChangePanelOrder?: (order: DevPanelId[]) => void;
  onChangeComments?: (comments: NoteComment[]) => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  onClose: () => void;
  onDelete: () => void;
};

const formatDate = (iso: string, withSeconds: boolean) =>
  new Date(iso).toLocaleString("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" as const } : {}),
  });

const formatCommentDate = (iso: string) =>
  new Date(iso).toLocaleString("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const plainText = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();

const DEFAULT_DEV_PANELS: DevPanelId[] = ["notes", "code", "console"];

const resolvePanelOrder = (order?: DevPanelId[]): DevPanelId[] => {
  const valid = (order ?? []).filter((id) =>
    DEFAULT_DEV_PANELS.includes(id),
  );
  const missing = DEFAULT_DEV_PANELS.filter((id) => !valid.includes(id));
  return [...valid, ...missing];
};

export default function NoteEditor({
  notebook,
  note,
  onChangeTitle,
  onChangeContent,
  onChangeTags,
  onChangeDevMode,
  onChangeCode,
  onChangePanelOrder,
  onChangeComments,
  focusMode = false,
  onToggleFocusMode,
  onClose,
  onDelete,
}: EditorNodeProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(note.title);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showTagInput, setShowTagInput] = useState(false);
  const [draftTag, setDraftTag] = useState("");
  const [draftComment, setDraftComment] = useState("");
  const [consoleOutput, setConsoleOutput] = useState<string | null>(null);
  const [draggingPanel, setDraggingPanel] = useState<DevPanelId | null>(null);
  const [dragOverPanel, setDragOverPanel] = useState<DevPanelId | null>(null);
  const [panelWidths, setPanelWidths] = useState<Record<DevPanelId, number>>({
    notes: 1,
    code: 1,
    console: 1,
  });
  const [resizingPanels, setResizingPanels] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);

  const tags = getNoteTags(note);
  const comments = note.comments ?? [];
  const devMode = note.devMode ?? false;
  const panelOrder = resolvePanelOrder(note.devPanelOrder);

  const commitTag = () => {
    const tag = createTag(tags, draftTag);
    if (tag) onChangeTags([...tags, tag]);
    setDraftTag("");
    setShowTagInput(false);
  };

  const removeTag = (label: string) => {
    onChangeTags(
      tags.filter((t) => t.label.toLowerCase() !== label.toLowerCase()),
    );
  };

  const extensions = useMemo(
    () => [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Color,
      TextStyle,
      Highlight.configure({ multicolor: true }),
      Image.configure({ allowBase64: true }),
    ],
    [],
  );

  const editor = useEditor({
    extensions,
    content: note.content,
    onUpdate: ({ editor }) => {
      onChangeContent(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!showExportMenu && !showTagInput) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowExportMenu(false);
        setShowTagInput(false);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false);
      }
      if (tagRef.current && !tagRef.current.contains(e.target as Node)) {
        setShowTagInput(false);
      }
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);

    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [showExportMenu, showTagInput]);

  const commitTitle = () => {
    onChangeTitle(draftTitle.trim());
    setEditingTitle(false);
  };

  const handleExport = (fn: () => void) => {
    fn();
    setShowExportMenu(false);
  };

  const insertImageFiles = (files: File[]) => {
    const images = files.filter((file) => file.type.startsWith("image/"));
    images.forEach((file) => {
      if (file.size > 4 * 1024 * 1024) {
        window.alert("La imagen debe pesar menos de 4 MB");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        editor
          ?.chain()
          .focus()
          .setImage({ src: reader.result as string, alt: file.name })
          .run();
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLDivElement>) => {
    const images = Array.from(event.clipboardData.items)
      .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);

    if (images.length === 0) return;
    event.preventDefault();
    insertImageFiles(images);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    const images = Array.from(event.dataTransfer.files).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (images.length === 0) return;
    event.preventDefault();
    insertImageFiles(images);
  };

  const commitComment = () => {
    const content = draftComment.trim();
    if (!content) return;
    onChangeComments?.([...comments, createNoteComment(content)]);
    setDraftComment("");
  };

  const removeComment = (commentId: string) => {
    onChangeComments?.(comments.filter((comment) => comment.id !== commentId));
  };

  const wordCount = useMemo(() => {
    const text = plainText(note.content);
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  }, [note.content]);

  const panelStyle = (id: DevPanelId): React.CSSProperties | undefined =>
    devMode
      ? {
          order: panelOrder.indexOf(id) * 2,
          flexGrow: panelWidths[id],
          flexBasis: 0,
          flexShrink: 1,
          minWidth: 0,
        }
      : undefined;

  const startPanelResize = (
    index: number,
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const left = panelOrder[index];
    const right = panelOrder[index + 1];
    const container = panelsRef.current;
    if (!left || !right || !container) return;

    event.preventDefault();
    const startX = event.clientX;
    const leftWidth = panelWidths[left];
    const rightWidth = panelWidths[right];
    const totalWeight = panelOrder.reduce(
      (sum, id) => sum + panelWidths[id],
      0,
    );
    const usableWidth = Math.max(container.clientWidth - 32, 1);
    const pxPerUnit = usableWidth / totalWeight;

    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const delta = (moveEvent.clientX - startX) / pxPerUnit;
      const pairTotal = leftWidth + rightWidth;
      const nextLeft = Math.min(
        Math.max(leftWidth + delta, 0.55),
        pairTotal - 0.55,
      );
      const nextRight = pairTotal - nextLeft;
      setPanelWidths((prev) => ({
        ...prev,
        [left]: nextLeft,
        [right]: nextRight,
      }));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setResizingPanels(false);
    };

    setResizingPanels(true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const movePanel = (from: DevPanelId, to: DevPanelId) => {
    if (from === to) return;
    const next = panelOrder.filter((id) => id !== from);
    const index = next.indexOf(to);
    next.splice(index < 0 ? next.length : index, 0, from);
    onChangePanelOrder?.(next);
  };

  const handlePanelDragStart =
    (id: DevPanelId) => (event: React.DragEvent<HTMLButtonElement>) => {
      setDraggingPanel(id);
      event.dataTransfer.effectAllowed = "move";
    };

  const handlePanelDragOver =
    (id: DevPanelId) => (event: React.DragEvent<HTMLElement>) => {
      if (!draggingPanel) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      setDragOverPanel(id);
    };

  const handlePanelDragLeave =
    (id: DevPanelId) => (event: React.DragEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget as Node)) return;
      setDragOverPanel((prev) => (prev === id ? null : prev));
    };

  const handlePanelDrop = (target: DevPanelId) => {
    if (draggingPanel) movePanel(draggingPanel, target);
    setDraggingPanel(null);
    setDragOverPanel(null);
  };

  const resetPanelDrag = () => {
    setDraggingPanel(null);
    setDragOverPanel(null);
  };

  const renderGrip = (id: DevPanelId, dark = false) => (
    <button
      type="button"
      draggable
      onDragStart={handlePanelDragStart(id)}
      onDragEnd={resetPanelDrag}
      title="Arrastrar para mover este panel"
      aria-label="Mover panel"
      className={`grid size-6 shrink-0 cursor-grab place-items-center rounded-md transition active:cursor-grabbing ${
        dark
          ? "text-white/35 hover:bg-white/10 hover:text-white/70"
          : "text-text-3 hover:bg-surface-2 hover:text-text-2"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="size-3.5"
      >
        <circle cx="9" cy="6" r="1.5" />
        <circle cx="15" cy="6" r="1.5" />
        <circle cx="9" cy="12" r="1.5" />
        <circle cx="15" cy="12" r="1.5" />
        <circle cx="9" cy="18" r="1.5" />
        <circle cx="15" cy="18" r="1.5" />
      </svg>
    </button>
  );

  return (
    <div className="flex h-full flex-col bg-bg">
      <header
        className={`flex shrink-0 items-center justify-between gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur-xl sm:px-6 ${
          focusMode ? "py-2" : "py-3"
        }`}
      >
        {!focusMode && (
          <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-surface text-text-3 transition hover:border-border-strong hover:text-text active:scale-95"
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
              <path d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </button>

          <div className="flex min-w-0 items-center gap-2 text-xs">
            {notebook ? (
              <>
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: notebook.color }}
                />
                <span className="max-w-32 truncate font-medium text-text-2">
                  {notebook.name}
                </span>
              </>
            ) : (
              <span className="font-medium text-text-2">Nota rápida</span>
            )}
            <span className="text-text-3/50">/</span>
            <span className="truncate text-text-3">{note.title}</span>
          </div>
        </div>
        )}

        <div
          className={`flex shrink-0 items-center gap-1.5 ${
            focusMode ? "ml-auto" : ""
          }`}
        >
          <button
            type="button"
            onClick={onToggleFocusMode}
            aria-label={
              focusMode ? "Salir de pantalla completa" : "Pantalla completa"
            }
            title={
              focusMode ? "Salir de pantalla completa" : "Pantalla completa"
            }
            className={`grid place-items-center rounded-full border border-border bg-surface text-text-3 transition hover:border-border-strong hover:text-text active:scale-95 ${
              focusMode ? "size-8" : "size-9"
            }`}
          >
            {focusMode ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6" />
              </svg>
            )}
          </button>

          {!focusMode && (
            <button
              type="button"
              disabled
              aria-label="Nota por voz"
              title="Nota por voz de hasta 10 s — próximamente"
              className="relative grid size-9 cursor-not-allowed place-items-center rounded-full border border-border bg-surface text-text-3 opacity-55"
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
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8" />
            </svg>
            <span className="absolute -right-1 -top-1 rounded-full border border-border bg-surface-2 px-1 text-[8px] font-semibold text-text-3">
              10s
            </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onChangeDevMode?.(!devMode)}
            aria-pressed={devMode}
            title="Alternar modo desarrollador"
            className={`flex items-center rounded-full border text-xs font-medium transition active:scale-[0.98] ${
              focusMode ? "h-8 gap-1.5 px-2" : "h-9 gap-2 px-2.5"
            } ${
              devMode
                ? "border-text bg-text text-white"
                : "border-border bg-surface text-text-2 hover:border-border-strong hover:text-text"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 5l-2 14" />
            </svg>
            <span className={focusMode ? "hidden" : "hidden md:inline"}>
              Modo dev
            </span>
            <span
              className={`relative h-3.5 w-6 rounded-full transition ${
                devMode ? "bg-white/25" : "bg-border"
              }`}
            >
              <span
                className={`absolute top-0.5 size-2.5 rounded-full transition ${
                  devMode ? "left-3 bg-white" : "left-0.5 bg-text-3"
                }`}
              />
            </span>
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setShowExportMenu((v) => !v)}
              aria-label="Exportar nota"
              className={`flex items-center gap-2 rounded-full border border-border bg-surface text-xs font-medium text-text-2 transition hover:border-border-strong hover:text-text active:scale-[0.98] ${
                focusMode ? "h-8 px-2.5" : "h-9 px-3"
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
                <path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              <span className={focusMode ? "hidden" : "hidden sm:inline"}>
                Exportar
              </span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-surface py-1 shadow-[0_18px_50px_rgba(28,25,23,0.16)]">
                <button
                  type="button"
                  onClick={() => handleExport(() => copyToClipboard(note))}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 text-text-3"
                  >
                    <rect width="8" height="4" x="8" y="2" rx="1" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                  </svg>
                  Copiar al portapapeles
                </button>

                <span className="mx-3 my-1 block h-px bg-border" />

                <button
                  type="button"
                  onClick={() => handleExport(() => exportTxt(note))}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <span className="grid size-4 place-items-center rounded border border-border text-[9px] font-semibold text-text-3">
                    T
                  </span>
                  Exportar como .txt
                </button>
                <button
                  type="button"
                  onClick={() => handleExport(() => exportMd(note))}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <span className="grid size-4 place-items-center rounded border border-border text-[9px] font-semibold text-text-3">
                    M
                  </span>
                  Exportar como .md
                </button>
                <button
                  type="button"
                  onClick={() => handleExport(() => exportPdf(note))}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <span className="grid size-4 place-items-center rounded border border-border text-[9px] font-semibold text-text-3">
                    P
                  </span>
                  Exportar como .pdf
                </button>
                <button
                  type="button"
                  onClick={() => handleExport(() => exportDocx(note))}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-text-2 transition hover:bg-surface-2 hover:text-text"
                >
                  <span className="grid size-4 place-items-center rounded border border-border text-[9px] font-semibold text-text-3">
                    W
                  </span>
                  Exportar como .docx
                </button>
              </div>
            )}
          </div>

          {!focusMode && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Eliminar nota"
              title="Eliminar nota"
            className="grid size-9 place-items-center rounded-full border border-border bg-surface text-text-3 transition hover:border-error-ink/30 hover:bg-error-bg hover:text-error-ink active:scale-95"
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
              <path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
            </svg>
            </button>
          )}
        </div>
      </header>

      <div
        className={`min-h-0 flex-1 px-3 py-3 sm:px-4 ${
          devMode
            ? "overflow-y-auto xl:overflow-hidden"
            : "overflow-y-auto lg:overflow-hidden"
        }`}
      >
        <div
          ref={panelsRef}
          className={`grid min-h-0 gap-3 ${
            devMode
              ? "xl:flex xl:h-full xl:flex-row xl:items-stretch"
              : "lg:h-full lg:grid-cols-[minmax(0,1fr)_340px]"
          }`}
        >
          <section
            style={panelStyle("notes")}
            onDragOver={handlePanelDragOver("notes")}
            onDragLeave={handlePanelDragLeave("notes")}
            onDrop={() => handlePanelDrop("notes")}
            className={`flex min-h-[68vh] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_50px_rgba(28,25,23,0.05)] ${
              devMode ? "xl:min-h-0 xl:h-full" : "lg:min-h-0 lg:h-full"
            } ${dragOverPanel === "notes" ? "ring-2 ring-brand/50" : ""}`}
          >
            <div className="relative border-b border-border px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
              {devMode && (
                <span className="absolute right-4 top-4">
                  {renderGrip("notes")}
                </span>
              )}
              {editingTitle ? (
                <input
                  autoFocus
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={commitTitle}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitTitle();
                    if (e.key === "Escape") {
                      setDraftTitle(note.title);
                      setEditingTitle(false);
                    }
                  }}
                  placeholder="Sin título"
                  className="w-full bg-transparent pr-10 font-serif text-3xl leading-tight tracking-tight text-text outline-none placeholder:text-text-3/40 sm:text-4xl"
                />
              ) : (
                <h1
                  onClick={() => {
                    setDraftTitle(note.title);
                    setEditingTitle(true);
                  }}
                  className={`cursor-text pr-10 font-serif text-3xl leading-tight tracking-tight sm:text-4xl ${
                    note.title ? "text-text" : "text-text-3/50"
                  }`}
                  title="Clic para editar el título"
                >
                  {note.title || "Sin título"}
                </h1>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <p className="text-[11px] text-text-3">
                  Actualizado {formatDate(note.updatedAt, true)}
                </p>

                <span className="h-3 w-px bg-border" />

                {tags.map((tag) => (
                  <span
                    key={tag.label}
                    className="group/tag inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: `${tag.color}1a`,
                      color: tag.color,
                    }}
                  >
                    #{tag.label}
                    <button
                      type="button"
                      onClick={() => removeTag(tag.label)}
                      aria-label={`Quitar etiqueta ${tag.label}`}
                      className="rounded-full opacity-60 transition hover:opacity-100"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        className="size-2.5"
                      >
                        <path d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                ))}

                <div className="relative" ref={tagRef}>
                  <button
                    type="button"
                    onClick={() => setShowTagInput((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] font-medium text-text-3 transition hover:border-border-strong hover:text-text-2"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="size-2.5"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    Etiqueta
                  </button>

                  {showTagInput && (
                    <div className="absolute left-0 z-50 mt-2 w-56 rounded-2xl border border-border bg-surface p-3 shadow-[0_18px_50px_rgba(28,25,23,0.16)]">
                      <label className="text-[10px] font-semibold uppercase tracking-wide text-text-3">
                        Nueva etiqueta
                      </label>
                      <input
                        autoFocus
                        value={draftTag}
                        onChange={(e) => setDraftTag(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitTag();
                        }}
                        type="text"
                        placeholder="reunion, ideas..."
                        className="mt-1.5 w-full rounded-xl border border-border bg-surface px-2.5 py-1.5 text-sm text-text outline-none transition placeholder:text-text-3 focus:border-border-strong"
                      />
                      <p className="mt-1.5 text-[10px] text-text-3">
                        Enter para añadir
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <FormatToolbar editor={editor} />

            <div
              className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
              onPaste={handlePaste}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <EditorContent editor={editor} />
            </div>

            <div className="flex items-center justify-between border-t border-border bg-surface-2/40 px-4 py-2.5 text-[11px] text-text-3 sm:px-6">
              <span>
                {wordCount} palabra{wordCount === 1 ? "" : "s"}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-[#22c55e]" />
                Guardado en este dispositivo
              </span>
            </div>
          </section>

          {!devMode && (
            <aside className="flex min-h-[42vh] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(28,25,23,0.04),0_18px_50px_rgba(28,25,23,0.05)] lg:min-h-0 lg:h-full">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4 text-text-3"
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
                  </svg>
                  <h2 className="text-sm font-semibold text-text">
                    Comentarios
                  </h2>
                  <span className="rounded-full bg-surface-2 px-1.5 text-[10px] font-semibold text-text-3">
                    {comments.length}
                  </span>
                </div>
                <span className="text-[10px] text-text-3">Dudas y notas</span>
              </div>

              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
                {comments.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                    <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-text-3">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-5"
                      >
                        <path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" />
                      </svg>
                    </span>
                    <p className="mt-3 text-sm font-medium text-text-2">
                      Sin comentarios
                    </p>
                    <p className="mt-1 max-w-[180px] text-xs leading-relaxed text-text-3">
                      Añade dudas, ideas o recordatorios mientras escribes.
                    </p>
                  </div>
                ) : (
                  comments.map((comment) => (
                    <article
                      key={comment.id}
                      className="group rounded-xl border border-border bg-surface-2/50 p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-text text-[10px] font-semibold text-white">
                          T
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-text-2">
                              Tú
                            </span>
                            <span className="text-[10px] text-text-3">
                              {formatCommentDate(comment.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-text">
                            {comment.content}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeComment(comment.id)}
                          aria-label="Eliminar comentario"
                          className="grid size-6 shrink-0 place-items-center rounded-full text-text-3 opacity-0 transition hover:bg-surface hover:text-error-ink group-hover:opacity-100"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            className="size-3"
                          >
                            <path d="M6 18 18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>

              <div className="border-t border-border p-3">
                <div className="flex items-end gap-2 rounded-xl border border-border bg-surface-2/60 p-1.5 transition focus-within:border-border-strong">
                  <textarea
                    rows={2}
                    value={draftComment}
                    onChange={(e) => setDraftComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        commitComment();
                      }
                    }}
                    placeholder="Añadir comentario..."
                    className="max-h-28 min-h-8 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm leading-relaxed text-text outline-none placeholder:text-text-3"
                  />
                  <button
                    type="button"
                    onClick={commitComment}
                    disabled={!draftComment.trim()}
                    aria-label="Enviar comentario"
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-text text-white transition hover:opacity-90 disabled:pointer-events-none disabled:opacity-25"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4"
                    >
                      <path d="m22 2-7 20-4-9-9-4Z" />
                      <path d="M22 2 11 13" />
                    </svg>
                  </button>
                </div>
                <p className="mt-1.5 px-1 text-[10px] text-text-3">
                  Enter para enviar · Shift + Enter para salto de línea
                </p>
              </div>
            </aside>
          )}

          {devMode && (
            <>
              <section
                style={panelStyle("code")}
                onDragOver={handlePanelDragOver("code")}
                onDragLeave={handlePanelDragLeave("code")}
                onDrop={() => handlePanelDrop("code")}
                className={`flex min-h-[42vh] flex-col overflow-hidden rounded-2xl border border-[#2b2926] bg-[#1c1b19] text-[#f5f5f4] shadow-[0_18px_50px_rgba(28,25,23,0.14)] xl:min-h-0 xl:h-full ${
                  dragOverPanel === "code" ? "ring-2 ring-brand/60" : ""
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    {renderGrip("code", true)}
                    <span className="size-2 rounded-full bg-gold-border" />
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                      Code
                    </h2>
                  </div>
                  <span className="rounded-full border border-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/40">
                    JS
                  </span>
                </div>
                <textarea
                  value={note.code ?? ""}
                  onChange={(e) => onChangeCode?.(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Tab") return;
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const value = note.code ?? "";
                    onChangeCode?.(
                      `${value.slice(0, start)}  ${value.slice(end)}`,
                    );
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 2;
                    });
                  }}
                  spellCheck={false}
                  placeholder="// Escribe tu código aquí..."
                  className="min-h-0 flex-1 resize-none bg-transparent px-4 py-4 font-mono text-[13px] leading-relaxed text-[#e7e5e4] outline-none placeholder:text-white/25"
                />
                <div className="border-t border-white/5 px-4 py-2 text-[10px] text-white/30">
                  JavaScript · el editor se guarda con la nota
                </div>
              </section>

              <section
                style={panelStyle("console")}
                onDragOver={handlePanelDragOver("console")}
                onDragLeave={handlePanelDragLeave("console")}
                onDrop={() => handlePanelDrop("console")}
                className={`flex min-h-[32vh] flex-col overflow-hidden rounded-2xl border border-[#2b2926] bg-[#141311] text-[#f5f5f4] shadow-[0_18px_50px_rgba(28,25,23,0.14)] xl:min-h-0 xl:h-full ${
                  dragOverPanel === "console" ? "ring-2 ring-brand/60" : ""
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    {renderGrip("console", true)}
                    <span className="size-2 rounded-full bg-[#9fe870]" />
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                      Consola
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConsoleOutput(
                        "[lyno] La ejecución de código estará disponible en una próxima versión.",
                      )
                    }
                    className="flex h-7 items-center gap-1.5 rounded-full bg-gold-bg px-2.5 text-[11px] font-semibold text-gold-ink transition hover:brightness-105 active:scale-95"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="size-3"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Ejecutar
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed">
                  {consoleOutput ? (
                    <pre className="whitespace-pre-wrap break-words text-[#9fe870]">
                      {consoleOutput}
                    </pre>
                  ) : (
                    <p className="text-white/25">
                      $ La salida aparecerá aquí...
                    </p>
                  )}
                </div>
                <div className="border-t border-white/5 px-4 py-2 text-[10px] text-white/30">
                  Entorno local · próximamente
                </div>
              </section>

              {[0, 1].map((index) => (
                <div
                  key={index}
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Ajustar paneles"
                  title="Arrastra para ajustar el ancho"
                  onPointerDown={(e) => startPanelResize(index, e)}
                  style={{ order: index * 2 + 1 }}
                  className="group hidden w-2 shrink-0 cursor-col-resize touch-none items-center justify-center xl:flex"
                >
                  <span className="h-full w-px rounded-full bg-border transition group-hover:bg-brand/60 group-active:bg-brand" />
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      {resizingPanels && (
        <div className="fixed inset-0 z-[100] cursor-col-resize select-none" />
      )}
    </div>
  );
}
