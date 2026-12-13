"use client";

import type {
  CanvasBackground,
  CanvasNode,
  CanvasNodeType,
  CanvasTool,
} from "@/lib/canvas";

const COLORS = [
  "#1c1917",
  "#3b5bdb",
  "#b83280",
  "#266b41",
  "#a24a14",
  "#6b47c2",
];

const TEMPLATES: {
  type: CanvasNodeType;
  title: string;
  subtitle: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    type: "note",
    title: "Nota",
    subtitle: "Título y cuerpo corto",
    color: "#dce6ff",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
      </svg>
    ),
  },
  {
    type: "list",
    title: "Listado",
    subtitle: "Bloques de tareas",
    color: "#ddf3e4",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
      </svg>
    ),
  },
  {
    type: "image",
    title: "Imagen",
    subtitle: "Foto, título y comentario",
    color: "#fce4ec",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    ),
  },
  {
    type: "moodboard",
    title: "Moodboard",
    subtitle: "Hasta 6 imágenes",
    color: "#fbefc8",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    type: "link",
    title: "Links",
    subtitle: "Enlaces navegables",
    color: "#e9e1fa",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
      </svg>
    ),
  },
];

const TOOLS: { id: CanvasTool; label: string; shortcut: string; icon: React.ReactNode }[] = [
  {
    id: "select",
    label: "Seleccionar",
    shortcut: "V",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="m5 3 14 7-6 2-2 6-6-15Z" />
      </svg>
    ),
  },
  {
    id: "hand",
    label: "Mover",
    shortcut: "H",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M7 11V6a2 2 0 0 1 4 0v5" />
        <path d="M11 11V4a2 2 0 0 1 4 0v7" />
        <path d="M15 11V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3.5L3 14a2 2 0 0 1 3.4-2l1.6 2" />
      </svg>
    ),
  },
  {
    id: "pen",
    label: "Pincel",
    shortcut: "P",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="m15 4 5 5-9.5 9.5a3 3 0 0 1-1.5.8L4 20l.7-5a3 3 0 0 1 .8-1.5L15 4Z" />
        <path d="m13 6 5 5" />
      </svg>
    ),
  },
  {
    id: "text",
    label: "Texto",
    shortcut: "T",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M5 6V4h14v2M12 4v16M9 20h6" />
      </svg>
    ),
  },
];

export default function CanvasSidebar({
  tool,
  onToolChange,
  background,
  onBackgroundChange,
  selectedNode,
  selectedCount,
  onUpdateSelected,
  onDeleteSelection,
  onAddTemplate,
  onImportNote,
}: {
  tool: CanvasTool;
  onToolChange: (tool: CanvasTool) => void;
  background: CanvasBackground;
  onBackgroundChange: (background: CanvasBackground) => void;
  selectedNode?: CanvasNode;
  selectedCount: number;
  onUpdateSelected: (patch: Partial<CanvasNode>) => void;
  onDeleteSelection: () => void;
  onAddTemplate: (type: CanvasNodeType) => void;
  onImportNote: () => void;
}) {
  return (
    <aside className="flex w-[286px] shrink-0 flex-col border-r border-border bg-surface/80 backdrop-blur-xl">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <section>
          <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
            Herramientas
          </p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {TOOLS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onToolChange(item.id)}
                title={`${item.label} (${item.shortcut})`}
                className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-medium transition active:scale-[0.98] ${
                  tool === item.id
                    ? "border-text bg-text text-white shadow-sm"
                    : "border-border bg-surface text-text-2 hover:border-border-strong hover:bg-surface-2 hover:text-text"
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
                <span
                  className={`ml-auto rounded px-1 text-[9px] ${
                    tool === item.id ? "bg-white/15" : "bg-surface-2 text-text-3"
                  }`}
                >
                  {item.shortcut}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <div className="flex items-end justify-between px-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
              Tarjetas
            </p>
            <button
              type="button"
              onClick={onImportNote}
              className="text-[10px] font-medium text-blue-ink transition hover:text-blue-ink/80"
            >
              Nota de Lyno +
            </button>
          </div>
          <div className="mt-2 space-y-1.5">
            {TEMPLATES.map((template) => (
              <button
                key={template.type}
                type="button"
                onClick={() => onAddTemplate(template.type)}
                className="group flex w-full items-center gap-2.5 rounded-xl border border-border bg-surface p-2.5 text-left transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[0_6px_18px_rgba(28,25,23,0.06)]"
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-lg"
                  style={{ backgroundColor: template.color, color: "#3b3a37" }}
                >
                  {template.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold text-text">
                    {template.title}
                  </span>
                  <span className="block truncate text-[10px] text-text-3">
                    {template.subtitle}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
            Fondo
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {(
              [
                ["plain", "Liso"],
                ["dots", "Puntos"],
                ["grid", "Cuadros"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onBackgroundChange(value)}
                className={`rounded-xl border p-1.5 transition ${
                  background === value
                    ? "border-brand ring-2 ring-brand/20"
                    : "border-border hover:border-border-strong"
                }`}
              >
                <span
                  className={`block h-10 w-full rounded-lg ${
                    value === "dots"
                      ? "bg-[radial-gradient(circle,#d6d3d1_1px,transparent_1px)] bg-[size:10px_10px]"
                      : value === "grid"
                        ? "bg-[linear-gradient(#e7e5e4_1px,transparent_1px),linear-gradient(90deg,#e7e5e4_1px,transparent_1px)] bg-[size:10px_10px]"
                        : "bg-white"
                  }`}
                />
                <span className="mt-1 block text-center text-[10px] text-text-3">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {selectedNode && selectedCount === 1 && (
          <section className="mt-6 rounded-2xl border border-border bg-surface p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
              Tarjeta seleccionada
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-text">
                {selectedNode.title || "Sin título"}
              </span>
              <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[9px] capitalize text-text-3">
                {selectedNode.type}
              </span>
            </div>

            <p className="mt-3 text-[10px] font-medium text-text-3">Color</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onUpdateSelected({ color })}
                  aria-label={`Color ${color}`}
                  className={`size-5 rounded-full border-2 transition ${
                    selectedNode.color === color
                      ? "border-text"
                      : "border-transparent hover:scale-110"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            {(selectedNode.type === "text" ||
              selectedNode.type === "note") && (
              <>
                <p className="mt-3 text-[10px] font-medium text-text-3">
                  Tamaño de texto
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[12, 14, 16, 20, 24, 30].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onUpdateSelected({ fontSize: size })}
                      className={`rounded-md px-1.5 py-1 text-[10px] transition ${
                        selectedNode.fontSize === size
                          ? "bg-text text-white"
                          : "bg-surface-2 text-text-3 hover:text-text"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={onDeleteSelection}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-error-ink/20 bg-error-bg px-2 py-1.5 text-[11px] font-medium text-error-ink transition hover:border-error-ink/40"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                <path d="m14.74 9-.35 9m-4.78 0L9.26 9m9.97-3.21c.34.05.68.1 1.02.16m-1.02-.16L18.16 19.67a2.25 2.25 0 0 1-2.24 2.08H8.08a2.25 2.25 0 0 1-2.24-2.08L4.77 5.79" />
              </svg>
              Eliminar tarjeta
            </button>
          </section>
        )}

        {selectedCount > 1 && (
          <section className="mt-6 rounded-2xl border border-border bg-surface p-3">
            <p className="text-xs font-medium text-text">
              {selectedCount} tarjetas seleccionadas
            </p>
            <button
              type="button"
              onClick={onDeleteSelection}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-error-ink/20 bg-error-bg px-2 py-1.5 text-[11px] font-medium text-error-ink"
            >
              Eliminar selección
            </button>
          </section>
        )}
      </div>

      <div className="border-t border-border px-4 py-3">
        <p className="text-[10px] leading-relaxed text-text-3">
          Arrastra las tarjetas para moverlas. Usa los puntos azules para
          conectarlas.
        </p>
      </div>
    </aside>
  );
}
