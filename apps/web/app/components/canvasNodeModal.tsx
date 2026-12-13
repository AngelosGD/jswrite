"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";
import type { CanvasLink, CanvasNode, CanvasNodeType } from "@/lib/canvas";

const TYPE_LABEL: Record<CanvasNodeType, string> = {
  note: "Nota",
  list: "Listado",
  image: "Imagen",
  moodboard: "Moodboard",
  link: "Links",
  text: "Texto rápido",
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

export default function CanvasNodeModal({
  type,
  initial,
  onClose,
  onSave,
}: {
  type: CanvasNodeType;
  initial?: CanvasNode;
  onClose: () => void;
  onSave: (patch: Partial<CanvasNode>) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [items, setItems] = useState<string[]>(
    initial?.items?.length ? initial.items : [""],
  );
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [links, setLinks] = useState<CanvasLink[]>(
    initial?.links?.length
      ? initial.links
      : [{ id: crypto.randomUUID(), label: "", url: "" }],
  );
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const addImages = async (files: FileList | null) => {
    if (!files) return;
    setError("");
    const list = Array.from(files);
    if (type === "moodboard" && images.length + list.length > 6) {
      setError("El moodboard admite un máximo de 6 imágenes.");
      return;
    }
    for (const file of list.slice(0, type === "moodboard" ? 6 : 1)) {
      if (!file.type.startsWith("image/")) continue;
      if (file.size > MAX_IMAGE_BYTES) {
        setError("Cada imagen debe pesar menos de 2.5 MB.");
        continue;
      }
      try {
        const source = await readFile(file);
        setImages((prev) =>
          type === "moodboard" ? [...prev, source].slice(0, 6) : [source],
        );
      } catch {
        setError("No se pudo leer la imagen.");
      }
    }
  };

  const addImageUrl = () => {
    const url = imageUrl.trim();
    if (!url) return;
    setImages((prev) =>
      type === "moodboard" ? [...prev, url].slice(0, 6) : [url],
    );
    setImageUrl("");
  };

  const submit = () => {
    const patch: Partial<CanvasNode> = {
      title:
        title.trim() ||
        (type === "text" ? "Texto" : TYPE_LABEL[type]),
    };
    if (initial?.color) patch.color = initial.color;
    if (initial?.fontSize) patch.fontSize = initial.fontSize;

    if (type === "note") {
      patch.content = content.slice(0, 100);
    } else if (type === "text") {
      patch.content = content;
    } else if (type === "list") {
      patch.items = items.map((item) => item.trim()).filter(Boolean);
    } else if (type === "image") {
      patch.images = images.slice(0, 1);
      patch.comment = comment.trim();
    } else if (type === "moodboard") {
      patch.images = images.slice(0, 6);
      patch.comment = comment.trim();
    } else if (type === "link") {
      patch.links = links
        .map((link) => ({
          ...link,
          label: link.label.trim(),
          url: link.url.trim(),
        }))
        .filter((link) => link.url);
    }

    onSave(patch);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-text/25 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_28px_80px_rgba(28,25,23,0.25)]">
        <header className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
              {initial ? "Editar" : "Añadir al canvas"}
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-text">
              {TYPE_LABEL[type]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-8 place-items-center rounded-full border border-border text-text-3 transition hover:border-border-strong hover:text-text"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4">
              <path d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <label className="block">
            <span className="text-[11px] font-medium text-text-2">
              Título
            </span>
            <input
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Dale un nombre..."
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition placeholder:text-text-3 focus:border-border-strong"
            />
          </label>

          {type === "note" && (
            <label className="block">
              <span className="flex items-center justify-between text-[11px] font-medium text-text-2">
                Cuerpo
                <span className="text-[10px] font-normal text-text-3">
                  {content.length}/100
                </span>
              </span>
              <textarea
                value={content}
                onChange={(event) =>
                  setContent(event.target.value.slice(0, 100))
                }
                rows={4}
                maxLength={100}
                placeholder="Escribe una idea corta..."
                className="mt-1.5 w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition placeholder:text-text-3 focus:border-border-strong"
              />
            </label>
          )}

          {type === "text" && (
            <label className="block">
              <span className="text-[11px] font-medium text-text-2">
                Texto
              </span>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                rows={5}
                autoFocus
                placeholder="Escribe algo..."
                className="mt-1.5 w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text outline-none transition placeholder:text-text-3 focus:border-border-strong"
              />
            </label>
          )}

          {type === "list" && (
            <div>
              <p className="text-[11px] font-medium text-text-2">Elementos</p>
              <div className="mt-1.5 space-y-1.5">
                {items.map((item, index) => (
                  <div key={index} className="flex items-center gap-1.5">
                    <span className="size-1.5 shrink-0 rounded-full bg-text-3" />
                    <input
                      value={item}
                      onChange={(event) =>
                        setItems((prev) =>
                          prev.map((value, i) =>
                            i === index ? event.target.value : value,
                          ),
                        )
                      }
                      placeholder={`Elemento ${index + 1}`}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text outline-none focus:border-border-strong"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) =>
                          prev.length === 1
                            ? [""]
                            : prev.filter((_, i) => i !== index),
                        )
                      }
                      aria-label="Quitar elemento"
                      className="grid size-7 place-items-center rounded-lg text-text-3 hover:bg-surface-2 hover:text-error-ink"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, ""])}
                className="mt-2 text-[11px] font-medium text-blue-ink hover:underline"
              >
                + Añadir elemento
              </button>
            </div>
          )}

          {(type === "image" || type === "moodboard") && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-text-2">
                  {type === "moodboard" ? "Imágenes (máx. 6)" : "Imagen"}
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="text-[11px] font-medium text-blue-ink hover:underline"
                >
                  Subir archivo
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple={type === "moodboard"}
                className="hidden"
                onChange={(event) => {
                  void addImages(event.target.files);
                  event.target.value = "";
                }}
              />
              {images.length > 0 && (
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {images.map((image, index) => (
                    <div
                      key={`${image.slice(0, 20)}-${index}`}
                      className="group/image relative"
                    >
                      <img
                        src={image}
                        alt=""
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) =>
                            prev.filter((_, i) => i !== index),
                          )
                        }
                        aria-label="Quitar imagen"
                        className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-text/80 text-[11px] text-white opacity-0 transition group-hover/image:opacity-100"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-2 flex gap-1.5">
                <input
                  value={imageUrl}
                  onChange={(event) => setImageUrl(event.target.value)}
                  placeholder="Pega una URL de imagen..."
                  className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text outline-none focus:border-border-strong"
                />
                <button
                  type="button"
                  onClick={addImageUrl}
                  className="rounded-lg border border-border px-2.5 text-[11px] font-medium text-text-2 hover:bg-surface-2"
                >
                  Añadir
                </button>
              </div>
              {error && (
                <p className="mt-1.5 text-[10px] text-error-ink">{error}</p>
              )}
              {type === "image" && (
                <label className="mt-3 block">
                  <span className="text-[11px] font-medium text-text-2">
                    Comentario
                  </span>
                  <textarea
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    rows={2}
                    placeholder="¿Qué te gusta de esta imagen?"
                    className="mt-1.5 w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text outline-none focus:border-border-strong"
                  />
                </label>
              )}
              {type === "moodboard" && (
                <label className="mt-3 block">
                  <span className="text-[11px] font-medium text-text-2">
                    Nota del moodboard
                  </span>
                  <input
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Una descripción breve..."
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text outline-none focus:border-border-strong"
                  />
                </label>
              )}
            </div>
          )}

          {type === "link" && (
            <div>
              <p className="text-[11px] font-medium text-text-2">Enlaces</p>
              <div className="mt-1.5 space-y-2">
                {links.map((link) => (
                  <div key={link.id} className="rounded-xl border border-border p-2">
                    <div className="flex gap-1.5">
                      <input
                        value={link.label}
                        onChange={(event) =>
                          setLinks((prev) =>
                            prev.map((value) =>
                              value.id === link.id
                                ? { ...value, label: event.target.value }
                                : value,
                            ),
                          )
                        }
                        placeholder="Nombre"
                        className="min-w-0 flex-1 rounded-lg border border-border px-2 py-1.5 text-xs outline-none focus:border-border-strong"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setLinks((prev) =>
                            prev.length === 1
                              ? [{ ...link, label: "", url: "" }]
                              : prev.filter((value) => value.id !== link.id),
                          )
                        }
                        aria-label="Quitar enlace"
                        className="grid size-7 place-items-center rounded-lg text-text-3 hover:bg-surface-2 hover:text-error-ink"
                      >
                        ×
                      </button>
                    </div>
                    <input
                      value={link.url}
                      onChange={(event) =>
                        setLinks((prev) =>
                          prev.map((value) =>
                            value.id === link.id
                              ? { ...value, url: event.target.value }
                              : value,
                          ),
                        )
                      }
                      placeholder="https://..."
                      className="mt-1.5 w-full rounded-lg border border-border px-2 py-1.5 text-xs outline-none focus:border-border-strong"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setLinks((prev) => [
                    ...prev,
                    { id: crypto.randomUUID(), label: "", url: "" },
                  ])
                }
                className="mt-2 text-[11px] font-medium text-blue-ink hover:underline"
              >
                + Añadir enlace
              </button>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-text-2 transition hover:bg-surface-2"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={submit}
            className="rounded-xl bg-text px-3 py-2 text-xs font-semibold text-white transition hover:bg-text-2"
          >
            {initial ? "Guardar cambios" : "Añadir al canvas"}
          </button>
        </footer>
      </div>
    </div>
  );
}
