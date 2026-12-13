"use client";

export type CanvasTool = "select" | "hand" | "pen" | "text";

export type CanvasBackground = "plain" | "dots" | "grid";

export type CanvasSide = "top" | "right" | "bottom" | "left";
export type CanvasLineStyle = "solid" | "dashed" | "dotted";
export type CanvasEndShape = "none" | "arrow" | "circle" | "square";

export type CanvasNodeType =
  | "note"
  | "list"
  | "image"
  | "moodboard"
  | "link"
  | "text";

export type CanvasLink = {
  id: string;
  label: string;
  url: string;
};

export type CanvasNode = {
  id: string;
  type: CanvasNodeType;
  x: number;
  y: number;
  width: number;
  height?: number;
  title: string;
  content?: string;
  items?: string[];
  links?: CanvasLink[];
  images?: string[];
  comment?: string;
  color?: string;
  fontSize?: number;
  fontFamily?: string;
  noteId?: string;
  notebookId?: string;
  createdAt: string;
  updatedAt: string;
};

export type CanvasEdge = {
  id: string;
  from: string;
  to: string;
  fromSide?: CanvasSide;
  toSide?: CanvasSide;
  color: string;
  style?: CanvasLineStyle;
  endShape?: CanvasEndShape;
};

export type CanvasPoint = {
  x: number;
  y: number;
};

export type CanvasStroke = {
  id: string;
  points: CanvasPoint[];
  color: string;
  width: number;
};

export type CanvasSettings = {
  background: CanvasBackground;
};

export type CanvasData = {
  version: 1;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  strokes: CanvasStroke[];
  settings: CanvasSettings;
};

const STORAGE_KEY = "lyno.canvas";

const EMPTY: CanvasData = {
  version: 1,
  nodes: [],
  edges: [],
  strokes: [],
  settings: { background: "plain" },
};

export function loadCanvas(): CanvasData {
  if (typeof window === "undefined") return EMPTY;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<CanvasData>;
    return {
      version: 1,
      nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
      edges: Array.isArray(parsed.edges) ? parsed.edges : [],
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes : [],
      settings: {
        background:
          parsed.settings?.background === "dots" ||
          parsed.settings?.background === "grid"
            ? parsed.settings.background
            : "plain",
      },
    };
  } catch {
    return EMPTY;
  }
}

export function saveCanvas(data: CanvasData): boolean {
  if (typeof window === "undefined") return false;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function createCanvasNode(
  type: CanvasNodeType,
  x: number,
  y: number,
): CanvasNode {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    type,
    x,
    y,
    width:
      type === "image" ? 300 : type === "moodboard" ? 340 : 280,
    height: type === "image" ? 180 : undefined,
    title:
      type === "note"
        ? "Nueva nota"
        : type === "list"
          ? "Nueva lista"
          : type === "image"
            ? "Imagen"
            : type === "moodboard"
              ? "Moodboard"
              : type === "link"
                ? "Links"
                : "Texto",
    content: "",
    items: type === "list" ? [""] : undefined,
    links: type === "link" ? [] : undefined,
    images: type === "moodboard" ? [] : undefined,
    color: type === "text" ? "#1c1917" : "#3b5bdb",
    fontSize: type === "text" ? 16 : 12,
    fontFamily: type === "text" ? "var(--font-sans)" : undefined,
    createdAt: now,
    updatedAt: now,
  };
}

export function createCanvasEdge(
  from: string,
  to: string,
  fromSide: CanvasSide = "right",
  toSide: CanvasSide = "left",
  style: CanvasLineStyle = "dashed",
  endShape: CanvasEndShape = "arrow",
): CanvasEdge {
  return {
    id: crypto.randomUUID(),
    from,
    to,
    fromSide,
    toSide,
    color: "#8b8b86",
    style,
    endShape,
  };
}

export function canvasNodeHeight(node: CanvasNode): number {
  switch (node.type) {
    case "image":
      return 88 + (node.height ?? 180) + (node.comment ? 42 : 0);
    case "moodboard":
      return 92 + Math.ceil(Math.max(node.images?.length ?? 0, 1) / 3) * 92;
    case "list":
      return 210;
    case "link":
      return 220;
    case "text":
      return 90;
    default:
      return 190;
  }
}
