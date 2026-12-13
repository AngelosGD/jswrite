"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  canvasNodeHeight,
  createCanvasEdge,
  createCanvasNode,
  loadCanvas,
  saveCanvas,
  type CanvasBackground,
  type CanvasData,
  type CanvasEdge,
  type CanvasNode,
  type CanvasNodeType,
  type CanvasPoint,
  type CanvasSide,
  type CanvasStroke,
  type CanvasTool,
} from "@/lib/canvas";
import type { Note, Notebook } from "@/lib/notebooks";
import CanvasSidebar from "@/app/components/canvasSidebar";
import CanvasNodeCard from "@/app/components/canvasNodeCard";
import CanvasNotePicker from "@/app/components/canvasNotePicker";
import CanvasImageDropModal from "@/app/components/canvasImageDropModal";

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.5;
const PEN_COLOR = "#3b5bdb";
const PEN_WIDTH = 2.5;

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const DROP_IMAGES_KEY = "lyno.canvas.autoAddDroppedImages";
const MAX_DROP_IMAGE_BYTES = 2.5 * 1024 * 1024;

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });
}

const createEmptyCanvas = (): CanvasData => ({
  version: 1,
  nodes: [],
  edges: [],
  strokes: [],
  settings: { background: "plain" },
});

export default function CanvasPage() {
  const [data, setData] = useState<CanvasData>(createEmptyCanvas);
  const dataRef = useRef(data);

  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });
  const viewportRef = useRef(viewport);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  const [tool, setTool] = useState<CanvasTool>("select");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectingFrom, setConnectingFrom] = useState<{
    nodeId: string;
    side: CanvasSide;
  } | null>(null);
  const [pointerWorld, setPointerWorld] = useState<CanvasPoint | null>(null);
  const [marquee, setMarquee] = useState<{
    start: CanvasPoint;
    current: CanvasPoint;
  } | null>(null);
  const [activeStroke, setActiveStroke] = useState<CanvasStroke | null>(null);
  const [showNotePicker, setShowNotePicker] = useState(false);
  const [autoEditTextId, setAutoEditTextId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [pendingDrop, setPendingDrop] = useState<{
    x: number;
    y: number;
    images: { src: string; name: string }[];
  } | null>(null);
  const [nodeHeights, setNodeHeights] = useState<Record<string, number>>({});
  const [draggingNodeIds, setDraggingNodeIds] = useState<string[]>([]);
  const [trashNear, setTrashNear] = useState(false);
  const trashRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loaded = loadCanvas();
    dataRef.current = loaded;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(loaded);
  }, []);

  const canvasRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const commit = useCallback((updater: (current: CanvasData) => CanvasData) => {
    const next = updater(dataRef.current);
    dataRef.current = next;
    setData(next);
    setSaveError(!saveCanvas(next));
  }, []);

  const update = useCallback((updater: (current: CanvasData) => CanvasData) => {
    const next = updater(dataRef.current);
    dataRef.current = next;
    setData(next);
  }, []);

  const getCanvasRect = () => canvasRef.current?.getBoundingClientRect();

  const screenToWorld = useCallback((clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const current = viewportRef.current;
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - current.x) / current.zoom,
      y: (clientY - rect.top - current.y) / current.zoom,
    };
  }, []);

  const measureNode = useCallback((nodeId: string, height: number) => {
    setNodeHeights((current) =>
      current[nodeId] === height
        ? current
        : { ...current, [nodeId]: height },
    );
  }, []);

  const heightOf = useCallback(
    (node: CanvasNode) => nodeHeights[node.id] ?? canvasNodeHeight(node),
    [nodeHeights],
  );

  const selectedEdge = selectedEdgeId
    ? data.edges.find((edge) => edge.id === selectedEdgeId)
    : undefined;

  const targetSideFor = (target: CanvasNode, source: CanvasNode): CanvasSide => {
    const sourceX = source.x + source.width / 2;
    const sourceY = source.y + heightOf(source) / 2;
    const targetX = target.x + target.width / 2;
    const targetY = target.y + heightOf(target) / 2;
    const dx = sourceX - targetX;
    const dy = sourceY - targetY;
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "left" : "right";
    return dy > 0 ? "top" : "bottom";
  };

  const sideFromPoint = (node: CanvasNode, point: CanvasPoint): CanvasSide => {
    const distances: [CanvasSide, number][] = [
      ["left", Math.abs(point.x - node.x)],
      ["right", Math.abs(point.x - (node.x + node.width))],
      ["top", Math.abs(point.y - node.y)],
      ["bottom", Math.abs(point.y - (node.y + heightOf(node)))],
    ];
    return distances.sort((a, b) => a[1] - b[1])[0][0];
  };

  const zoomAt = useCallback(
    (nextZoom: number, screenX?: number, screenY?: number) => {
      const rect = getCanvasRect();
      if (!rect) return;
      const px = screenX ?? rect.width / 2;
      const py = screenY ?? rect.height / 2;

      setViewport((current) => {
        const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
        const worldX = (px - current.x) / current.zoom;
        const worldY = (py - current.y) / current.zoom;
        return {
          x: px - worldX * clamped,
          y: py - worldY * clamped,
          zoom: clamped,
        };
      });
    },
    [],
  );

  const fitToNodes = useCallback(() => {
    const rect = getCanvasRect();
    if (!rect) return;
    if (dataRef.current.nodes.length === 0) {
      setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }

    const padding = 130;
    const bounds = dataRef.current.nodes.reduce(
      (acc, node) => {
        const height = heightOf(node);
        return {
          minX: Math.min(acc.minX, node.x),
          minY: Math.min(acc.minY, node.y),
          maxX: Math.max(acc.maxX, node.x + node.width),
          maxY: Math.max(acc.maxY, node.y + height),
        };
      },
      {
        minX: Number.POSITIVE_INFINITY,
        minY: Number.POSITIVE_INFINITY,
        maxX: Number.NEGATIVE_INFINITY,
        maxY: Number.NEGATIVE_INFINITY,
      },
    );

    const width = Math.max(bounds.maxX - bounds.minX, 1);
    const height = Math.max(bounds.maxY - bounds.minY, 1);
    const zoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        Math.min(
          (rect.width - padding * 2) / width,
          (rect.height - padding * 2) / height,
          1.4,
        ),
      ),
    );

    setViewport({
      x: rect.width / 2 - ((bounds.minX + bounds.maxX) / 2) * zoom,
      y: rect.height / 2 - ((bounds.minY + bounds.maxY) / 2) * zoom,
      zoom,
    });
  }, [heightOf]);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey) {
        const factor = Math.exp(-event.deltaY * 0.0015);
        zoomAt(
          viewportRef.current.zoom * factor,
          event.clientX - rect.left,
          event.clientY - rect.top,
        );
      } else {
        setViewport((current) => ({
          ...current,
          x: current.x - event.deltaX,
          y: current.y - event.deltaY,
        }));
      }
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const deleteSelection = useCallback(() => {
    if (selectedEdgeId) {
      commit((current) => ({
        ...current,
        edges: current.edges.filter((edge) => edge.id !== selectedEdgeId),
      }));
      setSelectedEdgeId(null);
      return;
    }

    if (selectedIds.length === 0) return;
    const ids = new Set(selectedIds);
    commit((current) => ({
      ...current,
      nodes: current.nodes.filter((node) => !ids.has(node.id)),
      edges: current.edges.filter(
        (edge) => !ids.has(edge.from) && !ids.has(edge.to),
      ),
    }));
    setSelectedIds([]);
  }, [commit, selectedEdgeId, selectedIds]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (showNotePicker) return;

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelection();
        return;
      }
      if (event.key === "Escape") {
        setSelectedIds([]);
        setSelectedEdgeId(null);
        setConnectingFrom(null);
        setPointerWorld(null);
        setMarquee(null);
        setTool("select");
        return;
      }
      if (event.key.toLowerCase() === "v") setTool("select");
      if (event.key.toLowerCase() === "h") setTool("hand");
      if (event.key.toLowerCase() === "p") setTool("pen");
      if (event.key.toLowerCase() === "t") setTool("text");
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteSelection, showNotePicker]);

  const startPan = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = viewportRef.current;

    const onMove = (moveEvent: PointerEvent) => {
      setViewport({
        ...origin,
        x: origin.x + moveEvent.clientX - startX,
        y: origin.y + moveEvent.clientY - startY,
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startMarquee = (
    event: React.PointerEvent<HTMLDivElement>,
    start: CanvasPoint,
  ) => {
    if (!event.shiftKey) setSelectedIds([]);
    setSelectedEdgeId(null);
    setPointerWorld(null);
    setMarquee({ start, current: start });

    const onMove = (moveEvent: PointerEvent) => {
      setMarquee({
        start,
        current: screenToWorld(moveEvent.clientX, moveEvent.clientY),
      });
    };
    const onUp = (upEvent: PointerEvent) => {
      const end = screenToWorld(upEvent.clientX, upEvent.clientY);
      const minX = Math.min(start.x, end.x);
      const maxX = Math.max(start.x, end.x);
      const minY = Math.min(start.y, end.y);
      const maxY = Math.max(start.y, end.y);
      const matched = dataRef.current.nodes
        .filter((node) => {
          const height = heightOf(node);
          return (
            node.x < maxX &&
            node.x + node.width > minX &&
            node.y < maxY &&
            node.y + height > minY
          );
        })
        .map((node) => node.id);
      if (matched.length > 0) {
        setSelectedIds((prev) =>
          event.shiftKey ? Array.from(new Set([...prev, ...matched])) : matched,
        );
      }
      setMarquee(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startStroke = (start: CanvasPoint) => {
    let stroke: CanvasStroke = {
      id: crypto.randomUUID(),
      points: [start],
      color: PEN_COLOR,
      width: PEN_WIDTH,
    };
    setActiveStroke(stroke);

    const onMove = (event: PointerEvent) => {
      const point = screenToWorld(event.clientX, event.clientY);
      stroke = { ...stroke, points: [...stroke.points, point] };
      setActiveStroke(stroke);
    };
    const onUp = () => {
      if (stroke.points.length > 1) {
        commit((current) => ({
          ...current,
          strokes: [...current.strokes, stroke],
        }));
      }
      setActiveStroke(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleCanvasPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0 && event.button !== 1) return;
    if (tool === "hand" || event.button === 1) {
      startPan(event);
      return;
    }

    const world = screenToWorld(event.clientX, event.clientY);

    if (tool === "pen") {
      event.preventDefault();
      startStroke(world);
      return;
    }

    if (tool === "text") {
      event.preventDefault();
      const node = createCanvasNode("text", world.x, world.y);
      commit((current) => ({
        ...current,
        nodes: [...current.nodes, node],
      }));
      setSelectedIds([node.id]);
      setAutoEditTextId(node.id);
      setTool("select");
      return;
    }

    if (connectingFrom) {
      setConnectingFrom(null);
      setPointerWorld(null);
      return;
    }

    startMarquee(event, world);
  };

  const handleCanvasPointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (connectingFrom) {
      setPointerWorld(screenToWorld(event.clientX, event.clientY));
    }
  };

  const isNearTrash = (clientX: number, clientY: number) => {
    const rect = trashRef.current?.getBoundingClientRect();
    if (!rect) return false;
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    return Math.hypot(clientX - centerX, clientY - centerY) < 78;
  };

  const deleteNodesByIds = (ids: string[]) => {
    const set = new Set(ids);
    commit((current) => ({
      ...current,
      nodes: current.nodes.filter((node) => !set.has(node.id)),
      edges: current.edges.filter(
        (edge) => !set.has(edge.from) && !set.has(edge.to),
      ),
    }));
    setSelectedIds([]);
  };

  const handleNodePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
    node: CanvasNode,
  ) => {
    event.stopPropagation();
    if (tool === "hand" || event.button !== 0) return;

    if (connectingFrom) {
      const source = dataRef.current.nodes.find(
        (item) => item.id === connectingFrom.nodeId,
      );
      if (source && source.id !== node.id) {
        const targetSide = sideFromPoint(
          node,
          screenToWorld(event.clientX, event.clientY),
        );
        commit((current) => {
          const exists = current.edges.some(
            (edge) =>
              (edge.from === source.id && edge.to === node.id) ||
              (edge.from === node.id && edge.to === source.id),
          );
          if (exists) return current;
          return {
            ...current,
            edges: [
              ...current.edges,
              createCanvasEdge(
                source.id,
                node.id,
                connectingFrom.side,
                targetSide,
              ),
            ],
          };
        });
      }
      setConnectingFrom(null);
      setPointerWorld(null);
      return;
    }

    event.preventDefault();
    let nextSelection = selectedIds;

    if (event.shiftKey) {
      nextSelection = selectedIds.includes(node.id)
        ? selectedIds.filter((id) => id !== node.id)
        : [...selectedIds, node.id];
      setSelectedIds(nextSelection);
      if (!nextSelection.includes(node.id)) return;
    } else if (!selectedIds.includes(node.id)) {
      nextSelection = [node.id];
      setSelectedIds(nextSelection);
    }

    setSelectedEdgeId(null);
    setPointerWorld(null);
    setDraggingNodeIds(nextSelection);

    const start = screenToWorld(event.clientX, event.clientY);
    const initial = new Map(
      dataRef.current.nodes
        .filter((item) => nextSelection.includes(item.id))
        .map((item) => [item.id, { x: item.x, y: item.y }]),
    );
    let nearTrash = false;

    const onMove = (moveEvent: PointerEvent) => {
      const point = screenToWorld(moveEvent.clientX, moveEvent.clientY);
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      update((current) => ({
        ...current,
        nodes: current.nodes.map((item) => {
          const origin = initial.get(item.id);
          return origin
            ? {
                ...item,
                x: origin.x + dx,
                y: origin.y + dy,
                updatedAt: new Date().toISOString(),
              }
            : item;
        }),
      }));
      nearTrash = isNearTrash(moveEvent.clientX, moveEvent.clientY);
      setTrashNear(nearTrash);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (nearTrash) {
        deleteNodesByIds(nextSelection);
      } else {
        setSaveError(!saveCanvas(dataRef.current));
      }
      setDraggingNodeIds([]);
      setTrashNear(false);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startConnection = (nodeId: string, side: CanvasSide) => {
    if (connectingFrom && connectingFrom.nodeId !== nodeId) {
      commit((current) => {
        const exists = current.edges.some(
          (edge) =>
            (edge.from === connectingFrom.nodeId && edge.to === nodeId) ||
            (edge.from === nodeId && edge.to === connectingFrom.nodeId),
        );
        if (exists) return current;
        return {
          ...current,
          edges: [
            ...current.edges,
            createCanvasEdge(
              connectingFrom.nodeId,
              nodeId,
              connectingFrom.side,
              side,
            ),
          ],
        };
      });
      setConnectingFrom(null);
      setPointerWorld(null);
      return;
    }
    setConnectingFrom(
      connectingFrom?.nodeId === nodeId ? null : { nodeId, side },
    );
    setSelectedEdgeId(null);
  };

  const addTemplateAt = (type: CanvasNodeType, x: number, y: number) => {
    const node = createCanvasNode(type, x, y);
    commit((current) => ({
      ...current,
      nodes: [...current.nodes, node],
    }));
    setSelectedIds([node.id]);
    setSelectedEdgeId(null);
  };

  const openTemplate = (type: CanvasNodeType) => {
    const rect = getCanvasRect();
    const current = viewportRef.current;
    const centerX = rect ? (rect.width / 2 - current.x) / current.zoom : 400;
    const centerY = rect ? (rect.height / 2 - current.y) / current.zoom : 300;
    const offset = (dataRef.current.nodes.length % 6) * 18;
    addTemplateAt(type, centerX - 140 + offset, centerY - 100 + offset);
  };

  const addNoteFromLyno = (notebook: Notebook, note: Note) => {
    const rect = getCanvasRect();
    const current = viewportRef.current;
    const centerX = rect
      ? (rect.width / 2 - current.x) / current.zoom
      : 400;
    const centerY = rect
      ? (rect.height / 2 - current.y) / current.zoom
      : 300;
    const base = createCanvasNode("note", centerX - 140, centerY - 100);
    const node: CanvasNode = {
      ...base,
      title: note.title || "Sin título",
      content: stripHtml(note.content).slice(0, 500),
      noteId: note.id,
      notebookId: notebook.id,
      updatedAt: new Date().toISOString(),
    };
    commit((currentData) => ({
      ...currentData,
      nodes: [...currentData.nodes, node],
    }));
    setSelectedIds([node.id]);
    setShowNotePicker(false);
  };

  const updateNode = (nodeId: string, patch: Partial<CanvasNode>) => {
    const next = {
      ...dataRef.current,
      nodes: dataRef.current.nodes.map((node) =>
        node.id === nodeId
          ? { ...node, ...patch, updatedAt: new Date().toISOString() }
          : node,
      ),
    };
    dataRef.current = next;
    setData(next);

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      setSaveError(!saveCanvas(dataRef.current));
      saveTimerRef.current = null;
    }, 300);
  };

  const updateEdge = (patch: Partial<CanvasEdge>) => {
    if (!selectedEdgeId) return;
    commit((current) => ({
      ...current,
      edges: current.edges.map((edge) =>
        edge.id === selectedEdgeId ? { ...edge, ...patch } : edge,
      ),
    }));
  };

  const deleteEdge = () => {
    if (!selectedEdgeId) return;
    commit((current) => ({
      ...current,
      edges: current.edges.filter((edge) => edge.id !== selectedEdgeId),
    }));
    setSelectedEdgeId(null);
  };

  const setBackground = (background: CanvasBackground) => {
    commit((current) => ({
      ...current,
      settings: { ...current.settings, background },
    }));
  };

  const addDroppedImages = (
    images: { src: string; name: string }[],
    x: number,
    y: number,
  ) => {
    const nodes = images.map((image, index) => {
      const node = createCanvasNode("image", x + index * 28, y + index * 28);
      return {
        ...node,
        title: image.name || "Imagen",
        images: [image.src],
      };
    });
    commit((current) => ({
      ...current,
      nodes: [...current.nodes, ...nodes],
    }));
    setSelectedIds(nodes.map((node) => node.id));
  };

  const handleCanvasDrop = async (
    event: React.DragEvent<HTMLDivElement>,
  ) => {
    event.preventDefault();

    const templateType = event.dataTransfer.getData(
      "application/x-lyno-canvas-template",
    ) as CanvasNodeType;
    if (templateType) {
      const point = screenToWorld(event.clientX, event.clientY);
      addTemplateAt(templateType, point.x - 140, point.y - 50);
      return;
    }

    const files = Array.from(event.dataTransfer.files).filter((file) =>
      file.type.startsWith("image/"),
    );
    if (files.length === 0) return;

    const images: { src: string; name: string }[] = [];
    for (const file of files.slice(0, 8)) {
      if (file.size > MAX_DROP_IMAGE_BYTES) continue;
      try {
        images.push({
          src: await readImageFile(file),
          name: file.name.replace(/\.[^.]+$/, ""),
        });
      } catch {
        // Ignora imágenes que el navegador no pueda leer.
      }
    }
    if (images.length === 0) return;

    const point = screenToWorld(event.clientX, event.clientY);
    const autoAdd =
      window.localStorage.getItem(DROP_IMAGES_KEY) === "1";
    if (autoAdd) {
      addDroppedImages(images, point.x, point.y);
    } else {
      setPendingDrop({ x: point.x, y: point.y, images });
    }
  };

  const backgroundStyle: React.CSSProperties =
    data.settings.background === "dots"
      ? {
          backgroundColor: "#f1f1ef",
          backgroundImage:
            "radial-gradient(circle, #d6d3d1 1px, transparent 1.2px)",
          backgroundSize: `${24 * viewport.zoom}px ${24 * viewport.zoom}px`,
          backgroundPosition: `${viewport.x}px ${viewport.y}px`,
        }
      : data.settings.background === "grid"
        ? {
            backgroundColor: "#f1f1ef",
            backgroundImage:
              "linear-gradient(#e4e2df 1px, transparent 1px), linear-gradient(90deg, #e4e2df 1px, transparent 1px)",
            backgroundSize: `${28 * viewport.zoom}px ${28 * viewport.zoom}px`,
            backgroundPosition: `${viewport.x}px ${viewport.y}px`,
          }
        : { backgroundColor: "#f1f1ef" };

  const connectingNode = connectingFrom
    ? data.nodes.find((node) => node.id === connectingFrom.nodeId)
    : undefined;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-bg/80 px-4 py-3 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/notebooks"
            aria-label="Volver a notebooks"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-surface text-text-3 transition hover:border-border-strong hover:text-text"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M15.75 19.5 8.25 12l7.5-7.5" />
            </svg>
          </Link>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
              Tu espacio libre
            </p>
            <h1 className="truncate text-sm font-semibold text-text">
              Canvas
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {saveError ? (
            <span className="text-[10px] font-medium text-error-ink">
              No se pudo guardar en este dispositivo
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[10px] text-text-3">
              <span className="size-1.5 rounded-full bg-green-500" />
              Guardado en este dispositivo
            </span>
          )}
          <span className="hidden text-[10px] text-text-3 sm:inline">
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5">V</kbd>{" "}
            seleccionar ·{" "}
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5">H</kbd>{" "}
            mover
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <CanvasSidebar
          background={data.settings.background}
          onBackgroundChange={setBackground}
          onAddTemplate={openTemplate}
          onImportNote={() => setShowNotePicker(true)}
          selectedEdge={selectedEdge}
          onUpdateEdge={updateEdge}
          onDeleteEdge={deleteEdge}
          onCloseEdge={() => setSelectedEdgeId(null)}
        />

        <div
          ref={canvasRef}
          className={`relative min-w-0 flex-1 overflow-hidden ${
            tool === "hand"
              ? "cursor-grab active:cursor-grabbing"
              : tool === "pen"
                ? "cursor-crosshair"
                : "cursor-default"
          }`}
          style={backgroundStyle}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = "copy";
          }}
          onDrop={(event) => {
            void handleCanvasDrop(event);
          }}
        >
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{
              transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
            }}
          >
            <svg
              className="pointer-events-none absolute left-0 top-0 overflow-visible"
              width="1"
              height="1"
            >
              <defs>
                {data.edges.map((edge) => {
                  const shape = edge.endShape ?? "arrow";
                  if (shape === "none") return null;
                  return (
                    <marker
                      key={edge.id}
                      id={`edge-end-${edge.id}`}
                      viewBox="0 0 10 10"
                      refX={shape === "arrow" ? 9 : 5}
                      refY="5"
                      markerWidth="10"
                      markerHeight="10"
                      markerUnits="userSpaceOnUse"
                      orient="auto-start-reverse"
                    >
                      {shape === "arrow" ? (
                        <path d="M 0 0 L 10 5 L 0 10 z" fill={edge.color} />
                      ) : shape === "circle" ? (
                        <circle cx="5" cy="5" r="3.5" fill={edge.color} />
                      ) : (
                        <rect
                          x="1.5"
                          y="1.5"
                          width="7"
                          height="7"
                          rx="1"
                          fill={edge.color}
                        />
                      )}
                    </marker>
                  );
                })}
              </defs>

              {data.edges.map((edge) => {
                const from = data.nodes.find((node) => node.id === edge.from);
                const to = data.nodes.find((node) => node.id === edge.to);
                if (!from || !to) return null;
                const sourceSide =
                  edge.fromSide ?? targetSideFor(from, to);
                const targetSide =
                  edge.toSide ?? targetSideFor(to, from);
                const path = connectionPath(
                  from,
                  sourceSide,
                  heightOf(from),
                  to,
                  targetSide,
                  heightOf(to),
                );
                const selected = selectedEdgeId === edge.id;
                const strokeDasharray =
                  edge.style === "solid"
                    ? undefined
                    : edge.style === "dotted"
                      ? "1.5 5"
                      : "7 5";
                return (
                  <g key={edge.id}>
                    <path
                      d={path}
                      fill="none"
                      stroke={selected ? "#3b5bdb" : edge.color}
                      strokeWidth={selected ? 2.2 : 1.5}
                      strokeDasharray={strokeDasharray}
                      strokeLinecap="round"
                      markerEnd={
                        (edge.endShape ?? "arrow") === "none"
                          ? undefined
                          : `url(#edge-end-${edge.id})`
                      }
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d={path}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="16"
                      className="pointer-events-auto cursor-pointer"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        setSelectedIds([]);
                        setConnectingFrom(null);
                        setSelectedEdgeId(edge.id);
                      }}
                    />
                  </g>
                );
              })}

              {connectingNode && connectingFrom && pointerWorld && (
                <path
                  d={previewPath(
                    connectingNode,
                    connectingFrom.side,
                    heightOf(connectingNode),
                    pointerWorld,
                  )}
                  fill="none"
                  stroke="#3b5bdb"
                  strokeWidth="1.5"
                  strokeDasharray="5 5"
                  vectorEffect="non-scaling-stroke"
                />
              )}

              {data.strokes.map((stroke) => (
                <path
                  key={stroke.id}
                  d={pointsToPath(stroke.points)}
                  fill="none"
                  stroke={stroke.color}
                  strokeWidth={stroke.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {activeStroke && (
                <path
                  d={pointsToPath(activeStroke.points)}
                  fill="none"
                  stroke={activeStroke.color}
                  strokeWidth={activeStroke.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>

            {data.nodes.map((node) => (
              <CanvasNodeCard
                key={node.id}
                node={node}
                selected={selectedIds.includes(node.id)}
                isConnectTarget={
                  Boolean(connectingFrom) &&
                  connectingFrom?.nodeId !== node.id
                }
                zoom={viewport.zoom}
                connecting={Boolean(connectingFrom)}
                autoEdit={autoEditTextId === node.id}
                onPointerDown={(event) => handleNodePointerDown(event, node)}
                onStartConnection={(side) =>
                  startConnection(node.id, side)
                }
                onUpdateNode={(patch) => updateNode(node.id, patch)}
                onMeasure={measureNode}
              />
            ))}
          </div>

          {marquee && (
            <div
              className="pointer-events-none absolute z-30 border border-brand/70 bg-brand/10"
              style={{
                left: Math.min(marquee.start.x, marquee.current.x) * viewport.zoom + viewport.x,
                top: Math.min(marquee.start.y, marquee.current.y) * viewport.zoom + viewport.y,
                width: Math.abs(marquee.current.x - marquee.start.x) * viewport.zoom,
                height: Math.abs(marquee.current.y - marquee.start.y) * viewport.zoom,
              }}
            />
          )}

          {data.nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="max-w-xs text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2 text-text-3">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                    <path d="M12 19l7-7a4.2 4.2 0 0 0-6-6l-7 7v6h6Z" />
                    <path d="m15 5 4 4" />
                  </svg>
                </span>
                <p className="mt-3 text-sm font-semibold text-text">
                  Tu canvas está vacío
                </p>
                <p className="mt-1 text-xs leading-relaxed text-text-3">
                  Añade una nota, una imagen o un moodboard desde la barra de la
                  izquierda. Arrastra todo a tu gusto.
                </p>
              </div>
            </div>
          )}

          <div
            ref={trashRef}
            aria-hidden
            title="Arrastra una tarjeta aquí para eliminarla"
            className={`pointer-events-none absolute bottom-5 right-5 z-40 grid size-12 place-items-center rounded-2xl border shadow-[0_12px_30px_rgba(28,25,23,0.12)] backdrop-blur transition-all duration-200 ${
              draggingNodeIds.length > 0
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-2 scale-90 opacity-35"
            } ${
              trashNear
                ? "border-error-ink/40 bg-error-bg text-error-ink ring-4 ring-error-bg"
                : "border-border bg-surface/90 text-text-3"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-6"
            >
              <g
                className="transition-transform duration-200"
                style={{
                  transformOrigin: "5px 6px",
                  transform: trashNear
                    ? "rotate(-18deg) translateY(-1px)"
                    : "none",
                }}
              >
                <path d="M4 7h16M9 7V4h6v3" />
              </g>
              <path d="m6 7 1 13h10l1-13M10 11v6M14 11v6" />
            </svg>
          </div>

          <div
            className="absolute bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-border bg-surface/95 p-1.5 shadow-[0_16px_40px_rgba(28,25,23,0.15)] backdrop-blur"
            onPointerDown={(event) => event.stopPropagation()}
          >
            <ToolbarButton
              active={tool === "select"}
              label="Seleccionar"
              onClick={() => setTool("select")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="m5 3 14 7-6 2-2 6-6-15Z" />
              </svg>
            </ToolbarButton>
            <ToolbarButton
              active={tool === "hand"}
              label="Mover"
              onClick={() => setTool("hand")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M7 11V6a2 2 0 0 1 4 0v5M11 11V4a2 2 0 0 1 4 0v7M15 11V6a2 2 0 0 1 4 0v8a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3.5L3 14a2 2 0 0 1 3.4-2l1.6 2" />
              </svg>
            </ToolbarButton>
            <ToolbarButton
              active={tool === "pen"}
              label="Pincel"
              onClick={() => setTool("pen")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="m15 4 5 5-9.5 9.5a3 3 0 0 1-1.5.8L4 20l.7-5a3 3 0 0 1 .8-1.5L15 4Z" />
                <path d="m13 6 5 5" />
              </svg>
            </ToolbarButton>
            <ToolbarButton
              active={tool === "text"}
              label="Texto"
              onClick={() => setTool("text")}
            >
              <span className="text-sm font-semibold">T</span>
            </ToolbarButton>
            <span className="mx-1 h-5 w-px bg-border" />
            <ToolbarButton label="Alejar" onClick={() => zoomAt(viewport.zoom - 0.15)}>
              <span className="text-base leading-none">−</span>
            </ToolbarButton>
            <span className="min-w-10 text-center text-[10px] font-medium text-text-3">
              {Math.round(viewport.zoom * 100)}%
            </span>
            <ToolbarButton label="Acercar" onClick={() => zoomAt(viewport.zoom + 0.15)}>
              <span className="text-base leading-none">+</span>
            </ToolbarButton>
            <ToolbarButton label="Ajustar al contenido" onClick={fitToNodes}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6" />
              </svg>
            </ToolbarButton>
          </div>
        </div>
      </div>

      {showNotePicker && (
        <CanvasNotePicker
          onClose={() => setShowNotePicker(false)}
          onSelect={addNoteFromLyno}
        />
      )}
      {pendingDrop && (
        <CanvasImageDropModal
          images={pendingDrop.images}
          onCancel={() => setPendingDrop(null)}
          onAdd={(remember) => {
            if (remember) {
              window.localStorage.setItem(DROP_IMAGES_KEY, "1");
            }
            addDroppedImages(
              pendingDrop.images,
              pendingDrop.x,
              pendingDrop.y,
            );
            setPendingDrop(null);
          }}
        />
      )}
    </div>
  );
}

function ToolbarButton({
  active = false,
  label,
  onClick,
  children,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid size-8 place-items-center rounded-lg transition ${
        active
          ? "bg-text text-white"
          : "text-text-2 hover:bg-surface-2 hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

const SIDE_DIRECTIONS: Record<CanvasSide, CanvasPoint> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

function sideAnchor(
  node: CanvasNode,
  side: CanvasSide,
  height: number,
): CanvasPoint {
  switch (side) {
    case "top":
      return { x: node.x + node.width / 2, y: node.y };
    case "right":
      return { x: node.x + node.width, y: node.y + height / 2 };
    case "bottom":
      return { x: node.x + node.width / 2, y: node.y + height };
    default:
      return { x: node.x, y: node.y + height / 2 };
  }
}

function connectionPath(
  from: CanvasNode,
  fromSide: CanvasSide,
  fromHeight: number,
  to: CanvasNode,
  toSide: CanvasSide,
  toHeight: number,
): string {
  const start = sideAnchor(from, fromSide, fromHeight);
  const end = sideAnchor(to, toSide, toHeight);
  const distance = Math.max(
    60,
    Math.hypot(end.x - start.x, end.y - start.y) * 0.32,
  );
  const startDirection = SIDE_DIRECTIONS[fromSide];
  const endDirection = SIDE_DIRECTIONS[toSide];
  return `M ${start.x} ${start.y} C ${
    start.x + startDirection.x * distance
  } ${start.y + startDirection.y * distance}, ${
    end.x + endDirection.x * distance
  } ${end.y + endDirection.y * distance}, ${end.x} ${end.y}`;
}

function previewPath(
  from: CanvasNode,
  fromSide: CanvasSide,
  fromHeight: number,
  to: CanvasPoint,
): string {
  const start = sideAnchor(from, fromSide, fromHeight);
  const direction = SIDE_DIRECTIONS[fromSide];
  const distance = Math.max(
    60,
    Math.hypot(to.x - start.x, to.y - start.y) * 0.32,
  );
  return `M ${start.x} ${start.y} C ${
    start.x + direction.x * distance
  } ${start.y + direction.y * distance}, ${to.x} ${to.y}, ${to.x} ${to.y}`;
}

function pointsToPath(points: CanvasPoint[]): string {
  if (points.length === 0) return "";
  const [first, ...rest] = points;
  return `M ${first.x} ${first.y} ${rest
    .map((point) => `L ${point.x} ${point.y}`)
    .join(" ")}`;
}
