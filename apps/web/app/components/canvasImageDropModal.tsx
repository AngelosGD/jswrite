"use client";

/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

export default function CanvasImageDropModal({
  images,
  onCancel,
  onAdd,
}: {
  images: { src: string; name: string }[];
  onCancel: () => void;
  onAdd: (remember: boolean) => void;
}) {
  const [remember, setRemember] = useState(false);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-text/25 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_28px_80px_rgba(28,25,23,0.25)]">
        <header className="border-b border-border px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-text-3">
            Archivos arrastrados
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-text">
            ¿Añadir {images.length === 1 ? "esta imagen" : "estas imágenes"} al
            canvas?
          </h2>
        </header>

        <div className="px-5 py-4">
          <div className="grid grid-cols-3 gap-2">
            {images.slice(0, 6).map((image, index) => (
              <div key={`${image.name}-${index}`} className="relative">
                <img
                  src={image.src}
                  alt={image.name}
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <span className="absolute inset-x-1 bottom-1 truncate rounded bg-text/70 px-1 py-0.5 text-[8px] text-white">
                  {image.name}
                </span>
              </div>
            ))}
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface-2/60 px-3 py-2.5">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-3.5 accent-[#1c1917]"
            />
            <span className="text-[11px] text-text-2">
              Añadir siempre sin preguntar
            </span>
          </label>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-text-2 transition hover:bg-surface-2"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onAdd(remember)}
            className="rounded-xl bg-text px-3 py-2 text-xs font-semibold text-white transition hover:bg-text-2"
          >
            Añadir al canvas
          </button>
        </footer>
      </div>
    </div>
  );
}
