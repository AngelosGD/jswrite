"use client";

/* eslint-disable @next/next/no-img-element */

import type { CanvasNode } from "@/lib/canvas";

type CanvasNodeCardProps = {
  node: CanvasNode;
  selected: boolean;
  isConnectTarget: boolean;
  onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
  onStartConnection: () => void;
};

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
  onPointerDown,
  onDoubleClick,
  onStartConnection,
}: CanvasNodeCardProps) {
  const accent = node.color ?? "#3b5bdb";
  const cardClass =
    node.type === "text"
      ? "rounded-xl border border-transparent bg-transparent"
      : "rounded-2xl border border-border bg-surface shadow-[0_12px_32px_rgba(28,25,23,0.08)]";

  return (
    <div
      className={`group absolute select-none ${cardClass} transition-shadow ${
        selected
          ? "border-brand ring-2 ring-brand/25"
          : isConnectTarget
            ? "border-brand ring-2 ring-brand/35"
            : "hover:border-border-strong"
      }`}
      style={{
        left: node.x,
        top: node.y,
        width: node.width,
        zIndex: selected ? 20 : 1,
      }}
      onPointerDown={onPointerDown}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onDoubleClick();
      }}
    >
      <div className="relative overflow-hidden rounded-[inherit]">
        {node.type === "text" ? (
          <div
            className="min-h-10 whitespace-pre-wrap p-2 leading-relaxed"
            style={{
              color: node.color ?? "#1c1917",
              fontSize: node.fontSize ?? 16,
            }}
          >
            {node.content || "Doble clic para editar"}
          </div>
        ) : (
          <>
            <NodeHeader node={node} accent={accent} />
            <NodeBody node={node} />
          </>
        )}
      </div>

      <ConnectionHandle
        side="left"
        selected={selected}
        onStart={onStartConnection}
      />
      <ConnectionHandle
        side="right"
        selected={selected}
        onStart={onStartConnection}
      />
    </div>
  );
}

function NodeHeader({ node, accent }: { node: CanvasNode; accent: string }) {
  const Icon =
    node.type === "image" || node.type === "moodboard"
      ? ImageIcon
      : node.type === "link"
        ? LinkIcon
        : NoteIcon;

  return (
    <div className="flex items-start gap-2.5 border-b border-border/70 px-4 py-3">
      <span
        className="grid size-8 shrink-0 place-items-center rounded-lg"
        style={{ backgroundColor: `${accent}16`, color: accent }}
      >
        <Icon />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-text">
          {node.title || "Sin título"}
        </p>
        <p className="mt-0.5 text-[10px] capitalize text-text-3">
          {node.type === "moodboard" ? "Moodboard" : node.type}
        </p>
      </div>
    </div>
  );
}

function NodeBody({ node }: { node: CanvasNode }) {
  if (node.type === "list") {
    return (
      <div className="space-y-1.5 px-4 py-3.5">
        {(node.items ?? []).filter(Boolean).length === 0 ? (
          <p className="text-xs text-text-3">Lista vacía</p>
        ) : (
          (node.items ?? [])
            .filter(Boolean)
            .map((item, index) => (
              <div
                key={`${node.id}-${index}`}
                className="flex items-start gap-2 text-xs leading-relaxed text-text-2"
              >
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-text-3" />
                <span className="line-clamp-2">{item}</span>
              </div>
            ))
        )}
      </div>
    );
  }

  if (node.type === "image") {
    return (
      <div className="p-3">
        {node.images?.[0] ? (
          <img
            src={node.images[0]}
            alt={node.title}
            draggable={false}
            className="h-40 w-full rounded-xl object-cover"
          />
        ) : (
          <div className="grid h-40 place-items-center rounded-xl bg-surface-2 text-text-3">
            <ImageIcon className="size-6" />
          </div>
        )}
        {node.comment && (
          <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-text-2">
            {node.comment}
          </p>
        )}
      </div>
    );
  }

  if (node.type === "moodboard") {
    const images = node.images ?? [];
    return (
      <div className="grid grid-cols-3 gap-1.5 p-3">
        {Array.from({ length: 6 }).map((_, index) => {
          const image = images[index];
          return image ? (
            <img
              key={index}
              src={image}
              alt=""
              draggable={false}
              className="aspect-square w-full rounded-lg object-cover"
            />
          ) : (
            <div
              key={index}
              className="grid aspect-square w-full place-items-center rounded-lg bg-surface-2 text-text-3/50"
            >
              <ImageIcon className="size-4" />
            </div>
          );
        })}
        {node.comment && (
          <p className="col-span-3 mt-1 line-clamp-2 text-xs text-text-2">
            {node.comment}
          </p>
        )}
      </div>
    );
  }

  if (node.type === "link") {
    return (
      <div
        className="space-y-1 p-2.5"
        onPointerDown={(event) => event.stopPropagation()}
      >
        {(node.links ?? []).filter((link) => link.url).length === 0 ? (
          <p className="px-2 py-1 text-xs text-text-3">Sin enlaces</p>
        ) : (
          (node.links ?? [])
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
      </div>
    );
  }

  return (
    <div className="px-4 py-3.5">
      <p
        className="line-clamp-6 whitespace-pre-wrap leading-relaxed text-text-2"
        style={{ fontSize: node.fontSize ?? 12 }}
      >
        {node.content || "Doble clic para editar"}
      </p>
    </div>
  );
}

function ConnectionHandle({
  side,
  selected,
  onStart,
}: {
  side: "left" | "right";
  selected: boolean;
  onStart: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Conectar por el lado ${side === "left" ? "izquierdo" : "derecho"}`}
      title="Conectar con otra tarjeta"
      onPointerDown={(event) => {
        event.stopPropagation();
        event.preventDefault();
        onStart();
      }}
      className={`absolute top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-full border-2 border-surface bg-brand text-white shadow-[0_2px_8px_rgba(28,25,23,0.22)] transition hover:scale-110 ${
        side === "left" ? "-left-2.5" : "-right-2.5"
      } ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="size-3"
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
