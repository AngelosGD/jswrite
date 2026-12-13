"use client";

import SidebarFooter from "./sidebarFooter";
import type {
  CanvasBackground,
  CanvasEdge,
  CanvasEndShape,
  CanvasLineStyle,
  CanvasNodeType,
} from "@/lib/canvas";

const EDGE_COLORS = [
  "#8b8b86",
  "#1c1917",
  "#3b5bdb",
  "#b83280",
  "#266b41",
  "#a24a14",
  "#6b47c2",
];

const LINE_STYLES: {
  value: CanvasLineStyle;
  label: string;
  dash?: string;
}[] = [
  { value: "solid", label: "Sólida" },
  { value: "dashed", label: "Discontinua", dash: "6 5" },
  { value: "dotted", label: "Punteada", dash: "1.5 5" },
];

const END_SHAPES: { value: CanvasEndShape; label: string }[] = [
  { value: "none", label: "Sin punta" },
  { value: "arrow", label: "Flecha" },
  { value: "circle", label: "Círculo" },
  { value: "square", label: "Cuadrado" },
];

const TEMPLATES: {
  type: CanvasNodeType;
  title: string;
  tint: string;
  color: string;
  icon: React.ReactNode;
}[] = [
  {
    type: "note",
    title: "Nota",
    tint: "#eef2ff",
    color: "#3451c7",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
      </svg>
    ),
  },
  {
    type: "list",
    title: "Listado",
    tint: "#eefbf2",
    color: "#266b41",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2" />
      </svg>
    ),
  },
  {
    type: "image",
    title: "Imagen",
    tint: "#fff0f4",
    color: "#b83280",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
    ),
  },
  {
    type: "moodboard",
    title: "Moodboard",
    tint: "#fff8e8",
    color: "#8a6a00",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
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
    tint: "#f4efff",
    color: "#6b47c2",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
        <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
        <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
      </svg>
    ),
  },
];

export default function CanvasSidebar({
  background,
  onBackgroundChange,
  onAddTemplate,
  onImportNote,
  selectedEdge,
  onUpdateEdge,
  onDeleteEdge,
  onCloseEdge,
}: {
  background: CanvasBackground;
  onBackgroundChange: (background: CanvasBackground) => void;
  onAddTemplate: (type: CanvasNodeType) => void;
  onImportNote: () => void;
  selectedEdge?: CanvasEdge;
  onUpdateEdge: (patch: Partial<CanvasEdge>) => void;
  onDeleteEdge: () => void;
  onCloseEdge: () => void;
}) {
  return (
    <aside className="flex w-[236px] shrink-0 flex-col border-r border-border bg-surface/75 backdrop-blur-xl">
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {selectedEdge ? (
          <section>
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
                  Conexión
                </p>
                <p className="mt-0.5 text-[9px] text-text-3/70">
                  Propiedades de la flecha
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseEdge}
                aria-label="Cerrar propiedades"
                className="grid size-6 place-items-center rounded-md text-text-3 transition hover:bg-surface-2 hover:text-text"
              >
                ×
              </button>
            </div>

            <p className="mt-4 px-1 text-[9px] font-semibold uppercase tracking-wide text-text-3">
              Color
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
              {EDGE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => onUpdateEdge({ color })}
                  aria-label={`Color ${color}`}
                  className={`size-4 rounded-full border-2 transition hover:scale-110 ${
                    (selectedEdge.color ?? EDGE_COLORS[0]) === color
                      ? "border-text"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <p className="mt-4 px-1 text-[9px] font-semibold uppercase tracking-wide text-text-3">
              Estilo
            </p>
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {LINE_STYLES.map((style) => (
                <button
                  key={style.value}
                  type="button"
                  onClick={() => onUpdateEdge({ style: style.value })}
                  title={style.label}
                  className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 transition ${
                    (selectedEdge.style ?? "dashed") === style.value
                      ? "border-brand bg-blue-bg/40 text-blue-ink"
                      : "border-border text-text-2 hover:border-border-strong"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-6" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path
                      d="M3 12h18"
                      strokeDasharray={style.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-[8px]">{style.label}</span>
                </button>
              ))}
            </div>

            <p className="mt-4 px-1 text-[9px] font-semibold uppercase tracking-wide text-text-3">
              Punta final
            </p>
            <div className="mt-1.5 grid grid-cols-4 gap-1">
              {END_SHAPES.map((shape) => (
                <button
                  key={shape.value}
                  type="button"
                  onClick={() => onUpdateEdge({ endShape: shape.value })}
                  title={shape.label}
                  className={`grid aspect-square place-items-center rounded-lg border transition ${
                    (selectedEdge.endShape ?? "arrow") === shape.value
                      ? "border-brand bg-blue-bg/40 text-blue-ink"
                      : "border-border text-text-2 hover:border-border-strong"
                  }`}
                >
                  <EndShapeIcon shape={shape.value} />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onDeleteEdge}
              className="mt-4 flex w-full items-center justify-center rounded-lg border border-error-ink/20 bg-error-bg px-2 py-1.5 text-[10px] font-medium text-error-ink transition hover:border-error-ink/40"
            >
              Eliminar conexión
            </button>
          </section>
        ) : (
          <>
            <section>
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
                  Moldes
                </p>
                <span className="text-[9px] text-text-3/70">
                  {TEMPLATES.length}
                </span>
              </div>

              <button
                type="button"
                onClick={onImportNote}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface/60 px-2.5 py-2 text-[11px] font-semibold text-text-2 transition hover:border-border-strong hover:bg-surface-2 hover:text-text"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-3.5 text-text-3">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Añadir nota de Lyno
              </button>

              <div className="mt-2 space-y-0.5">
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
                    className="group flex w-full cursor-grab items-center gap-2.5 rounded-lg px-2 py-2 text-left transition hover:bg-surface-2 active:cursor-grabbing"
                  >
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-lg"
                      style={{ backgroundColor: template.tint, color: template.color }}
                    >
                      {template.icon}
                    </span>
                    <span className="flex-1 text-[12px] font-medium text-text-2 group-hover:text-text">
                      {template.title}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="size-3 text-text-3/25 transition group-hover:text-text-3"
                    >
                      <circle cx="9" cy="6" r="1.3" />
                      <circle cx="15" cy="6" r="1.3" />
                      <circle cx="9" cy="12" r="1.3" />
                      <circle cx="15" cy="12" r="1.3" />
                      <circle cx="9" cy="18" r="1.3" />
                      <circle cx="15" cy="18" r="1.3" />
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
          </>
        )}
      </div>

      <div className="px-2 pb-1">
        <SidebarFooter />
      </div>
    </aside>
  );
}

function EndShapeIcon({ shape }: { shape: CanvasEndShape }) {
  if (shape === "none") {
    return <span className="block size-1.5 rounded-full bg-text-3/50" />;
  }
  if (shape === "arrow") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-3.5">
        <path d="M5 12h12l-5-5v10l5-5H5Z" />
      </svg>
    );
  }
  if (shape === "circle") {
    return (
      <span className="size-2.5 rounded-full border-2 border-current" />
    );
  }
  return <span className="size-2.5 border-2 border-current" />;
}
