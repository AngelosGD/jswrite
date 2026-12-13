"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import type { CanvasNode, CanvasSide } from "@/lib/canvas";

type CanvasNodeCardProps = {
  node: CanvasNode;
  selected: boolean;
  isConnectTarget: boolean;
  zoom: number;
  connecting: boolean;
  autoEdit: boolean;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onStartConnection: (side: CanvasSide) => void;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
  onMeasure: (nodeId: string, height: number) => void;
};

const MAX_IMAGE_BYTES = 2.5 * 1024 * 1024;

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });
}

const NoteIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5M9 12h6M9 16h4" />
  </svg>
);

const LinkIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
  </svg>
);

const ImageIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="m21 15-5-5L5 21" />
  </svg>
);

export default function CanvasNodeCard({
  node,
  selected,
  isConnectTarget,
  zoom,
  connecting,
  autoEdit,
  onPointerDown,
  onStartConnection,
  onUpdateNode,
  onMeasure,
}: CanvasNodeCardProps) {
  const accent = node.color ?? "#3b5bdb";
  const [listEditing, setListEditing] = useState(false);
  const [noteEditing, setNoteEditing] = useState(false);
  const [textEditing, setTextEditing] = useState(
    autoEdit && node.type === "text",
  );
  const [linkEditing, setLinkEditing] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [resize, setResize] = useState<{ width: number; height?: number } | null>(
    null,
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const width = resize?.width ?? node.width;
  const imageHeight = resize?.height ?? node.height ?? 180;
  const isImage = node.type === "image" || node.type === "moodboard";


  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;

    const report = () => onMeasure(node.id, element.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [node.id, onMeasure]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const accepted: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > MAX_IMAGE_BYTES) continue;
      try {
        accepted.push(await readFile(file));
      } catch {
        // Ignora archivos que no se puedan leer.
      }
    }
    if (accepted.length === 0) return;

    if (node.type === "moodboard") {
      onUpdateNode({
        images: [...(node.images ?? []), ...accepted].slice(0, 6),
      });
    } else {
      const name = files[0].name.replace(/\.[^.]+$/, "");
      onUpdateNode({
        images: [accepted[0]],
        title: node.title === "Imagen" ? name : node.title,
      });
    }
  };

  const addUrl = () => {
    const url = urlValue.trim();
    if (!url) return;
    onUpdateNode({
      images:
        node.type === "moodboard"
          ? [...(node.images ?? []), url].slice(0, 6)
          : [url],
    });
    setUrlValue("");
    setUrlOpen(false);
  };

  const updateItems = (items: string[]) => onUpdateNode({ items });

  const addItem = () => {
    updateItems([...(node.items ?? []), ""]);
    setListEditing(true);
  };

  const startResize = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = width;
    const startHeight = imageHeight;
    let latest = {
      width: startWidth,
      height: node.type === "image" ? startHeight : undefined,
    };

    const onMove = (moveEvent: PointerEvent) => {
      latest = {
        width: Math.max(220, startWidth + (moveEvent.clientX - startX) / zoom),
        height:
          node.type === "image"
            ? Math.max(100, startHeight + (moveEvent.clientY - startY) / zoom)
            : undefined,
      };
      setResize(latest);
    };

    const onUp = () => {
      onUpdateNode(latest);
      setResize(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (connecting) return;
    if (node.type === "list") {
      setListEditing(true);
      return;
    }
    if (node.type === "note") {
      setNoteEditing(true);
      return;
    }
    if (node.type === "text") {
      setTextEditing(true);
      return;
    }
    if (node.type === "link") {
      setLinkEditing(true);
      return;
    }
    if (isImage) fileRef.current?.click();
  };

  return (
    <div
      ref={rootRef}
      data-node-id={node.id}
      className={`group absolute select-none ${
        node.type === "text"
          ? "rounded-xl border border-transparent bg-transparent"
          : "rounded-2xl border border-border bg-surface shadow-[0_12px_32px_rgba(28,25,23,0.08)]"
      } transition-shadow ${
        selected
          ? "border-brand ring-2 ring-brand/25"
          : isConnectTarget
            ? "border-brand ring-2 ring-brand/35"
            : "hover:border-border-strong"
      }`}
      style={{ left: node.x, top: node.y, width, zIndex: selected ? 20 : 1 }}
      onPointerDown={onPointerDown}
      onDoubleClick={handleDoubleClick}
    >
      <div
        className={`relative overflow-hidden rounded-[inherit] ${
          connecting ? "pointer-events-none" : ""
        }`}
      >
        {node.type === "text" ? (
          <TextBody
            node={node}
            editing={textEditing}
            onEditingChange={setTextEditing}
            onUpdateNode={onUpdateNode}
          />
        ) : (
          <>
            <NodeHeader
              node={node}
              accent={accent}
              editing={
                (node.type === "list" && listEditing) ||
                (node.type === "note" && noteEditing) ||
                (node.type === "link" && linkEditing)
              }
              onUpdateNode={onUpdateNode}
            />
            {node.type === "note" ? (
              <NoteBody
                node={node}
                editing={noteEditing}
                onEditingChange={setNoteEditing}
                onUpdateNode={onUpdateNode}
              />
            ) : node.type === "list" ? (
              <ListBody
                node={node}
                editing={listEditing}
                onEditingChange={setListEditing}
                onUpdateItems={updateItems}
                onAddItem={addItem}
              />
            ) : node.type === "image" ? (
              <ImageBody
                image={node.images?.[0]}
                height={imageHeight}
                comment={node.comment}
                selected={selected}
                urlOpen={urlOpen}
                urlValue={urlValue}
                onUrlValueChange={setUrlValue}
                onToggleUrl={() => setUrlOpen((value) => !value)}
                onAddUrl={addUrl}
                onPick={() => fileRef.current?.click()}
                onCommentChange={(comment) => onUpdateNode({ comment })}
              />
            ) : node.type === "moodboard" ? (
              <MoodboardBody
                images={node.images ?? []}
                comment={node.comment}
                selected={selected}
                urlOpen={urlOpen}
                urlValue={urlValue}
                onUrlValueChange={setUrlValue}
                onToggleUrl={() => setUrlOpen((value) => !value)}
                onAddUrl={addUrl}
                onPick={() => fileRef.current?.click()}
                onCommentChange={(comment) => onUpdateNode({ comment })}
                onRemove={(index) =>
                  onUpdateNode({
                    images: (node.images ?? []).filter((_, i) => i !== index),
                  })
                }
              />
            ) : node.type === "link" ? (
              <LinkBody
                node={node}
                editing={linkEditing}
                onEditingChange={setLinkEditing}
                onUpdateNode={onUpdateNode}
              />
            ) : null}
          </>
        )}
      </div>

      {isImage && (
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple={node.type === "moodboard"}
          className="hidden"
          onChange={(event) => {
            void handleFiles(event.target.files);
            event.target.value = "";
          }}
        />
      )}

      {selected && node.type === "text" && !textEditing && !connecting && (
        <TextToolbar node={node} onUpdateNode={onUpdateNode} />
      )}

      <ConnectionHandle side="left" selected={selected} onStart={onStartConnection} />
      <ConnectionHandle side="right" selected={selected} onStart={onStartConnection} />
      <ConnectionHandle side="top" selected={selected} onStart={onStartConnection} />
      <ConnectionHandle side="bottom" selected={selected} onStart={onStartConnection} />

      {isImage && !connecting && (
        <button
          type="button"
          aria-label="Redimensionar tarjeta"
          title="Arrastra para redimensionar"
          onPointerDown={startResize}
          className={`absolute -bottom-1.5 -right-1.5 z-30 grid size-4 cursor-nwse-resize place-items-center rounded-full border border-border bg-surface text-text-3 shadow-sm transition ${
            selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-2.5">
            <path d="m7 17 10-10M13 17h4v-4" />
          </svg>
        </button>
      )}
    </div>
  );
}

function NodeHeader({
  node,
  accent,
  editing,
  onUpdateNode,
}: {
  node: CanvasNode;
  accent: string;
  editing: boolean;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
}) {
  const Icon =
    node.type === "image" || node.type === "moodboard"
      ? ImageIcon
      : node.type === "link"
        ? LinkIcon
        : NoteIcon;
  const titleEditable =
    editing || node.type === "image" || node.type === "moodboard";

  return (
    <div className="flex items-start gap-2.5 border-b border-border/70 px-4 py-3">
      <span
        className="grid size-8 shrink-0 place-items-center rounded-lg"
        style={{ backgroundColor: `${accent}16`, color: accent }}
      >
        <Icon />
      </span>
      <div className="min-w-0 flex-1">
        {titleEditable ? (
          <input
            value={node.title}
            onChange={(event) => onUpdateNode({ title: event.target.value })}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            placeholder="Sin título"
            className={`w-full text-[13px] font-semibold text-text outline-none placeholder:text-text-3 ${
              editing
                ? "rounded-md border border-border bg-surface px-1.5 py-0.5 focus:border-border-strong"
                : "rounded-md border border-transparent bg-transparent px-0.5 py-0.5 hover:border-border focus:border-border-strong"
            }`}
          />
        ) : (
          <p className="truncate text-[13px] font-semibold text-text">
            {node.title || "Sin título"}
          </p>
        )}
        <p className="mt-0.5 text-[10px] capitalize text-text-3">
          {node.type === "moodboard" ? "Moodboard" : node.type}
        </p>
      </div>
    </div>
  );
}

function ListBody({
  node,
  editing,
  onEditingChange,
  onUpdateItems,
  onAddItem,
}: {
  node: CanvasNode;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onUpdateItems: (items: string[]) => void;
  onAddItem: () => void;
}) {
  const items = node.items ?? [];

  if (!editing) {
    return (
      <div className="px-3 py-3">
        <div className="space-y-1.5">
          {items.filter(Boolean).length === 0 ? (
            <p className="text-xs text-text-3">Lista vacía</p>
          ) : (
            items
              .filter(Boolean)
              .map((item, index) => (
                <div
                  key={`${node.id}-${index}`}
                  className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-surface-2/40 px-2.5 py-2 transition hover:border-border hover:bg-surface-2/70"
                >
                  <span className="mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full border border-border-strong bg-surface">
                    <span className="size-1.5 rounded-full bg-blue-ink/60" />
                  </span>
                  <span className="line-clamp-2 text-xs leading-relaxed text-text-2">
                    {item}
                  </span>
                </div>
              ))
          )}
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2">
          <button
            type="button"
            onClick={onAddItem}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="text-[10px] font-medium text-blue-ink hover:underline"
          >
            + Elemento
          </button>
          <button
            type="button"
            onClick={() => onEditingChange(true)}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="text-[10px] text-text-3 hover:text-text"
          >
            Editar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-1.5 px-3 py-3"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {items.map((item, index) => (
        <div
          key={index}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-surface px-1.5 py-1"
        >
          <span className="grid size-3.5 shrink-0 place-items-center rounded-full border border-border-strong bg-surface">
            <span className="size-1.5 rounded-full bg-blue-ink/60" />
          </span>
          <input
            autoFocus={index === items.length - 1}
            value={item}
            onChange={(event) =>
              onUpdateItems(
                items.map((value, i) =>
                  i === index ? event.target.value : value,
                ),
              )
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onAddItem();
              }
            }}
            className="min-w-0 flex-1 border-none bg-transparent px-1 py-1 text-xs text-text outline-none"
            placeholder="Escribe un elemento..."
          />
          <button
            type="button"
            onClick={() =>
              onUpdateItems(
                items.length === 1
                  ? []
                  : items.filter((_, i) => i !== index),
              )
            }
            aria-label="Quitar elemento"
            className="grid size-6 shrink-0 place-items-center rounded-md text-text-3 hover:bg-surface-2 hover:text-error-ink"
          >
            ×
          </button>
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-border/60 pt-2">
        <button
          type="button"
          onClick={onAddItem}
          className="text-[10px] font-medium text-blue-ink hover:underline"
        >
          + Elemento
        </button>
        <button
          type="button"
          onClick={() => onEditingChange(false)}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          Listo
        </button>
      </div>
    </div>
  );
}

function NoteBody({
  node,
  editing,
  onEditingChange,
  onUpdateNode,
}: {
  node: CanvasNode;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
}) {
  if (!editing) {
    return (
      <div className="px-4 py-3.5">
        <p className="line-clamp-6 whitespace-pre-wrap text-xs leading-relaxed text-text-2">
          {node.content || "Nota vacía"}
        </p>
        <div className="mt-2 flex justify-end border-t border-border/60 pt-2">
          <button
            type="button"
            onClick={() => onEditingChange(true)}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="text-[10px] text-text-3 hover:text-text"
          >
            Editar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="px-4 py-3"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <textarea
        autoFocus
        value={node.content ?? ""}
        onChange={(event) =>
          onUpdateNode({ content: event.target.value.slice(0, 100) })
        }
        rows={4}
        maxLength={100}
        placeholder="Escribe una idea corta..."
        className="w-full resize-none rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text outline-none focus:border-border-strong"
      />
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[9px] text-text-3">
          {(node.content ?? "").length}/100
        </span>
        <button
          type="button"
          onClick={() => onEditingChange(false)}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          Listo
        </button>
      </div>
    </div>
  );
}

function TextBody({
  node,
  editing,
  onEditingChange,
  onUpdateNode,
}: {
  node: CanvasNode;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
}) {
  const textStyle: React.CSSProperties = {
    color: node.color ?? "#1c1917",
    fontSize: node.fontSize ?? 16,
    fontFamily: node.fontFamily ?? "var(--font-sans)",
  };

  if (!editing) {
    return (
      <div
        className="min-h-10 max-w-full whitespace-pre-wrap p-2 leading-relaxed"
        style={textStyle}
      >
        {node.content || "Doble clic para editar"}
      </div>
    );
  }

  return (
    <textarea
      autoFocus
      value={node.content ?? ""}
      onChange={(event) => onUpdateNode({ content: event.target.value })}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={() => onEditingChange(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") onEditingChange(false);
      }}
      rows={1}
      placeholder="Escribe algo..."
      className="block min-h-10 w-full resize-none overflow-hidden bg-transparent p-2 leading-relaxed caret-black outline-none placeholder:text-text-3/50"
      style={textStyle}
      onInput={(event) => {
        const element = event.currentTarget;
        element.style.height = "auto";
        element.style.height = `${element.scrollHeight}px`;
      }}
    />
  );
}

function ImageBody({
  image,
  height,
  comment,
  selected,
  urlOpen,
  urlValue,
  onUrlValueChange,
  onToggleUrl,
  onAddUrl,
  onPick,
  onCommentChange,
}: {
  image?: string;
  height: number;
  comment?: string;
  selected: boolean;
  urlOpen: boolean;
  urlValue: string;
  onUrlValueChange: (value: string) => void;
  onToggleUrl: () => void;
  onAddUrl: () => void;
  onPick: () => void;
  onCommentChange: (value: string) => void;
}) {
  return (
    <div className="p-3">
      {image ? (
        <img
          src={image}
          alt=""
          draggable={false}
          className="w-full rounded-xl object-cover"
          style={{ height }}
        />
      ) : (
        <button
          type="button"
          onClick={onPick}
          onPointerDown={(event) => event.stopPropagation()}
          onDoubleClick={(event) => event.stopPropagation()}
          className="grid w-full place-items-center rounded-xl bg-surface-2 text-text-3 transition hover:bg-surface-2/70 hover:text-text"
          style={{ height }}
        >
          <span className="text-center">
            <ImageIcon className="mx-auto size-6" />
            <span className="mt-2 block text-[11px]">
              Doble clic o toca para elegir una imagen
            </span>
          </span>
        </button>
      )}
      <div
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        className={`mt-2 flex items-center gap-1 transition ${
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onPick}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          {image ? "Cambiar" : "Subir"}
        </button>
        <button
          type="button"
          onClick={onToggleUrl}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          URL
        </button>
      </div>
      {urlOpen && (
        <UrlRow
          value={urlValue}
          onChange={onUrlValueChange}
          onAdd={onAddUrl}
        />
      )}
      <input
        value={comment ?? ""}
        onChange={(event) => onCommentChange(event.target.value)}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        placeholder="Añadir comentario..."
        className="mt-2 w-full rounded-md border border-transparent bg-transparent px-0.5 py-1 text-[10px] text-text-2 outline-none placeholder:text-text-3/60 hover:border-border focus:border-border-strong"
      />
    </div>
  );
}

function MoodboardBody({
  images,
  comment,
  selected,
  urlOpen,
  urlValue,
  onUrlValueChange,
  onToggleUrl,
  onAddUrl,
  onPick,
  onCommentChange,
  onRemove,
}: {
  images: string[];
  comment?: string;
  selected: boolean;
  urlOpen: boolean;
  urlValue: string;
  onUrlValueChange: (value: string) => void;
  onToggleUrl: () => void;
  onAddUrl: () => void;
  onPick: () => void;
  onCommentChange: (value: string) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="p-3">
      <div className="grid grid-cols-3 gap-1.5">
        {images.map((image, index) => (
          <div key={`${image.slice(0, 20)}-${index}`} className="group/image relative">
            <img
              src={image}
              alt=""
              draggable={false}
              className="aspect-square w-full rounded-lg object-cover"
            />
            <button
              type="button"
              onClick={() => onRemove(index)}
              onPointerDown={(event) => event.stopPropagation()}
              onDoubleClick={(event) => event.stopPropagation()}
              aria-label="Quitar imagen"
              className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-text/80 text-[11px] text-white opacity-0 transition group-hover/image:opacity-100"
            >
              ×
            </button>
          </div>
        ))}
        {images.length < 6 && (
          <button
            type="button"
            onClick={onPick}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="grid aspect-square w-full place-items-center rounded-lg border border-dashed border-border bg-surface-2/40 text-text-3 transition hover:border-border-strong hover:text-text"
            title="Añadir imagen"
          >
            <span className="text-lg leading-none">+</span>
          </button>
        )}
      </div>
      <div
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        className={`mt-2 flex items-center gap-1 transition ${
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={onPick}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          Añadir
        </button>
        <button
          type="button"
          onClick={onToggleUrl}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          URL
        </button>
        <span className="ml-auto text-[9px] text-text-3">
          {images.length}/6
        </span>
      </div>
      {urlOpen && (
        <UrlRow
          value={urlValue}
          onChange={onUrlValueChange}
          onAdd={onAddUrl}
        />
      )}
      <input
        value={comment ?? ""}
        onChange={(event) => onCommentChange(event.target.value)}
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        placeholder="Nota del moodboard..."
        className="mt-2 w-full rounded-md border border-transparent bg-transparent px-0.5 py-1 text-[10px] text-text-2 outline-none placeholder:text-text-3/60 hover:border-border focus:border-border-strong"
      />
    </div>
  );
}

function UrlRow({
  value,
  onChange,
  onAdd,
}: {
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
}) {
  return (
    <div
      className="mt-1.5 flex gap-1"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onAdd();
        }}
        placeholder="https://..."
        className="min-w-0 flex-1 rounded-md border border-border bg-surface px-2 py-1 text-[10px] text-text outline-none focus:border-border-strong"
      />
      <button
        type="button"
        onClick={onAdd}
        className="rounded-md bg-text px-2 text-[10px] font-medium text-white"
      >
        Usar
      </button>
    </div>
  );
}

function LinkBody({
  node,
  editing,
  onEditingChange,
  onUpdateNode,
}: {
  node: CanvasNode;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
}) {
  const links = node.links ?? [];

  if (!editing) {
    return (
      <div
        className="space-y-1 p-2.5"
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        {links.filter((link) => link.url).length === 0 ? (
          <p className="px-2 py-1 text-xs text-text-3">Sin enlaces</p>
        ) : (
          links
            .filter((link) => link.url)
            .map((link) => (
              <a
                key={link.id}
                href={normalizeUrl(link.url)}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs text-text-2 transition hover:bg-surface-2 hover:text-text"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-surface-2 text-text-3">
                  <LinkIcon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {link.label || link.url}
                </span>
                <span className="text-text-3">↗</span>
              </a>
            ))
        )}
        <div className="flex justify-end border-t border-border/60 pt-2">
          <button
            type="button"
            onClick={() => onEditingChange(true)}
            className="text-[10px] text-text-3 hover:text-text"
          >
            Editar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-2 p-2.5"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {links.map((link) => (
        <div key={link.id} className="rounded-lg border border-border p-2">
          <div className="flex gap-1.5">
            <input
              value={link.label}
              onChange={(event) =>
                onUpdateNode({
                  links: links.map((item) =>
                    item.id === link.id
                      ? { ...item, label: event.target.value }
                      : item,
                  ),
                })
              }
              placeholder="Nombre"
              className="min-w-0 flex-1 rounded-md border border-border px-2 py-1 text-[10px] outline-none focus:border-border-strong"
            />
            <button
              type="button"
              onClick={() =>
                onUpdateNode({
                  links: links.filter((item) => item.id !== link.id),
                })
              }
              aria-label="Quitar enlace"
              className="grid size-6 place-items-center rounded-md text-text-3 hover:bg-surface-2 hover:text-error-ink"
            >
              ×
            </button>
          </div>
          <input
            value={link.url}
            onChange={(event) =>
              onUpdateNode({
                links: links.map((item) =>
                  item.id === link.id
                    ? { ...item, url: event.target.value }
                    : item,
                ),
              })
            }
            placeholder="https://..."
            className="mt-1.5 w-full rounded-md border border-border px-2 py-1 text-[10px] outline-none focus:border-border-strong"
          />
        </div>
      ))}
      <div className="flex items-center justify-between border-t border-border/60 pt-2">
        <button
          type="button"
          onClick={() =>
            onUpdateNode({
              links: [
                ...links,
                { id: crypto.randomUUID(), label: "", url: "" },
              ],
            })
          }
          className="text-[10px] font-medium text-blue-ink hover:underline"
        >
          + Enlace
        </button>
        <button
          type="button"
          onClick={() => onEditingChange(false)}
          className="rounded-md bg-surface-2 px-2 py-1 text-[10px] font-medium text-text-2 hover:text-text"
        >
          Listo
        </button>
      </div>
    </div>
  );
}

const TEXT_COLORS = [
  "#1c1917",
  "#3b5bdb",
  "#b83280",
  "#266b41",
  "#a24a14",
  "#6b47c2",
];

const TEXT_FONTS = [
  { label: "Aa", value: "var(--font-sans)", className: "font-sans" },
  { label: "Aa", value: "var(--font-serif)", className: "font-serif" },
  { label: "Aa", value: "var(--font-mono)", className: "font-mono" },
];

function TextToolbar({
  node,
  onUpdateNode,
}: {
  node: CanvasNode;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
}) {
  const size = node.fontSize ?? 16;

  return (
    <div
      className="absolute -top-11 left-0 z-50 flex items-center gap-1 rounded-xl border border-border bg-surface px-1.5 py-1 shadow-[0_10px_28px_rgba(28,25,23,0.16)]"
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onUpdateNode({ fontSize: Math.max(10, size - 2) })}
        title="Reducir texto"
        className="grid size-6 place-items-center rounded-md text-[11px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text"
      >
        A−
      </button>
      <button
        type="button"
        onClick={() => onUpdateNode({ fontSize: Math.min(72, size + 2) })}
        title="Aumentar texto"
        className="grid size-6 place-items-center rounded-md text-[11px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text"
      >
        A+
      </button>

      <span className="mx-0.5 h-4 w-px bg-border" />

      {TEXT_FONTS.map((font) => (
        <button
          key={font.value}
          type="button"
          onClick={() => onUpdateNode({ fontFamily: font.value })}
          title={font.value.split(",")[0]}
          className={`grid size-6 place-items-center rounded-md text-[11px] text-text-2 hover:bg-surface-2 hover:text-text ${font.className} ${
            (node.fontFamily ?? "var(--font-sans)") === font.value
              ? "bg-surface-2 text-text"
              : ""
          }`}
        >
          {font.label}
        </button>
      ))}

      <span className="mx-0.5 h-4 w-px bg-border" />

      {TEXT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => onUpdateNode({ color })}
          aria-label={`Color ${color}`}
          className={`size-4 rounded-full border-2 transition hover:scale-110 ${
            (node.color ?? "#1c1917") === color
              ? "border-text"
              : "border-transparent"
          }`}
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

const HANDLE_POSITIONS: Record<CanvasSide, string> = {
  left: "top-1/2 -left-2.5 -translate-y-1/2",
  right: "top-1/2 -right-2.5 -translate-y-1/2",
  top: "left-1/2 -top-2.5 -translate-x-1/2",
  bottom: "left-1/2 -bottom-2.5 -translate-x-1/2",
};

function ConnectionHandle({
  side,
  selected,
  onStart,
}: {
  side: CanvasSide;
  selected: boolean;
  onStart: (side: CanvasSide) => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Conectar por ${
        side === "top"
          ? "arriba"
          : side === "bottom"
            ? "abajo"
            : side === "left"
              ? "la izquierda"
              : "la derecha"
      }`}
      title="Conectar con otra tarjeta"
      onPointerDown={(event) => {
        event.stopPropagation();
        event.preventDefault();
        onStart(side);
      }}
      className={`absolute ${HANDLE_POSITIONS[side]} grid size-4 place-items-center rounded-full border border-brand/40 bg-surface/95 text-brand/60 shadow-[0_1px_4px_rgba(28,25,23,0.12)] transition hover:scale-110 hover:border-brand hover:bg-brand/10 hover:text-brand ${
        selected ? "opacity-80" : "opacity-0 group-hover:opacity-80"
      }`}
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
    </button>
  );
}

function normalizeUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}
