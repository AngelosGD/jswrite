"use client";

import type {
  CanvasBackground,
  CanvasNode,
  CanvasNodeType,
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
  tint: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    type: "note",
    title: "Nota",
    subtitle: "Título y texto corto",
    tint: "#eef2ff",
    color: "#3451c7",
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
    subtitle: "Bloques y tareas",
    tint: "#eefbf2",
    color: "#266b41",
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
    subtitle: "URL o archivo local",
    tint: "#fff0f4",
    color: "#b83280",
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
    tint: "#fff8e8",
    color: "#8a6a00",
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
    tint: "#f4efff",
    color: "#6b47c2",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
      </svg>
    ),
  },
];

export default function CanvasSidebar({
  background,
  onBackgroundChange,
  selectedNode,
  selectedCount,
  onUpdateSelected,
  onDeleteSelection,
  onAddTemplate,
  onImportNote,
}: {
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
    <aside className="flex w-[252px] shrink-0 flex-col border-r border-border bg-surface/75 backdrop-blur-xl">
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3.5">
        <section>
          <div className="flex items-end justify-between px-1">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
                Tarjetas
              </p>
              <p className="mt-0.5 text-[9px] text-text-3/70">
                Clic o arrastra al canvas
              </p>
            </div>
            <button
              type="button"
              onClick={onImportNote}
              className="rounded-md px-1.5 py-1 text-[10px] font-semibold text-blue-ink transition hover:bg-blue-ink/5"
            >
              Lyno +
            </button>
          </div>

          <div className="mt-2 space-y-1.5">
            {TEMPLATES.map((template) => (
              <button
                key={template.type}
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "copy";
                  event.dataTransfer.setData(
                    "application/x-lyno-canvas-template",
                    template.type,
                  );
                }}
                onClick={() => onAddTemplate(template.type)}
                title={`Añadir ${template.title}`}
                className="group flex w-full cursor-grab items-center gap-2.5 rounded-xl border border-border bg-surface p-2 text-left transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[0_6px_18px_rgba(28,25,23,0.06)] active:cursor-grabbing"
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-lg"
                  style={{ backgroundColor: template.tint, color: template.color }}
                >
                  {template.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold text-text">
                    {template.title}
                  </span>
                  <span className="block truncate text-[10px] text-text-3">
                    {template.subtitle}
                  </span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-3 shrink-0 text-text-3/30 transition group-hover:text-text-3"
                >
                  <circle cx="9" cy="6" r="1.4" />
                  <circle cx="15" cy="6" r="1.4" />
                  <circle cx="9" cy="12" r="1.4" />
                  <circle cx="15" cy="12" r="1.4" />
                  <circle cx="9" cy="18" r="1.4" />
                  <circle cx="15" cy="18" r="1.4" />
                </svg>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-5">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
            Fondo
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1">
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
                title={`Fondo ${label.toLowerCase()}`}
                className={`rounded-lg border p-1 transition ${
                  background === value
                    ? "border-brand ring-2 ring-brand/15"
                    : "border-border hover:border-border-strong"
                }`}
              >
                <span
                  className={`block h-7 w-full rounded-md ${
                    value === "dots"
                      ? "bg-[#f2f2f0] bg-[radial-gradient(circle,#d6d3d1_0.8px,transparent_0.8px)] bg-[size:7px_7px]"
                      : value === "grid"
                        ? "bg-[#f2f2f0] bg-[linear-gradient(#e7e5e4_0.8px,transparent_0.8px),linear-gradient(90deg,#e7e5e4_0.8px,transparent_0.8px)] bg-[size:7px_7px]"
                        : "bg-[#f2f2f0]"
                  }`}
                />
                <span className="mt-1 block text-center text-[9px] text-text-3">
                  {label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {selectedNode && selectedCount === 1 && (
          <section className="mt-5 rounded-xl border border-border bg-surface p-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[11px] font-semibold text-text">
                {selectedNode.title || "Sin título"}
              </p>
              <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[9px] capitalize text-text-3">
                {selectedNode.type}
              </span>
            </div>

            <p className="mt-2.5 text-[9px] font-medium uppercase tracking-wide text-text-3">
              Acento
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onUpdateSelected({ color })}
                  aria-label={`Color ${color}`}
                  className={`size-4 rounded-full border-2 transition ${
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
                <p className="mt-2.5 text-[9px] font-medium uppercase tracking-wide text-text-3">
                  Texto
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[12, 14, 16, 20, 24, 30].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onUpdateSelected({ fontSize: size })}
                      className={`rounded-md px-1.5 py-0.5 text-[9px] transition ${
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
              className="mt-2.5 flex w-full items-center justify-center gap-1 rounded-lg border border-error-ink/20 bg-error-bg px-2 py-1.5 text-[10px] font-medium text-error-ink transition hover:border-error-ink/40"
            >
              Eliminar tarjeta
            </button>
          </section>
        )}

        {selectedCount > 1 && (
          <section className="mt-5 rounded-xl border border-border bg-surface p-2.5">
            <p className="text-[11px] font-medium text-text">
              {selectedCount} tarjetas seleccionadas
            </p>
            <button
              type="button"
              onClick={onDeleteSelection}
              className="mt-2 flex w-full items-center justify-center rounded-lg border border-error-ink/20 bg-error-bg px-2 py-1.5 text-[10px] font-medium text-error-ink"
            >
              Eliminar selección
            </button>
          </section>
        )}
      </div>

      <div className="border-t border-border px-3 py-2.5">
        <p className="text-[9px] leading-relaxed text-text-3">
          Doble clic en una tarjeta para editarla. Los puntos azules crean
          conexiones.
        </p>
      </div>
    </aside>
  );
}
