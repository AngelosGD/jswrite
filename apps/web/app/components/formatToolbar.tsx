"use client";
import { Editor } from "@tiptap/react";
import { useState, useCallback, useRef, type ReactNode } from "react";

type FormatToolBarProps = { editor: Editor | null };

type ToolButtonProps = {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
};

function ToolButton({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm transition active:scale-95 disabled:pointer-events-none disabled:opacity-30 ${
        active
          ? "bg-text text-white shadow-[0_2px_6px_rgba(28,25,23,0.18)]"
          : "text-text-2 hover:bg-surface-2 hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />;

export default function FormatToolbar({ editor }: FormatToolBarProps) {
  const [highlightColor, setHighlightColor] = useState("#fde68a");
  const imageInputRef = useRef<HTMLInputElement>(null);

  const cmd = useCallback(
    (fn: () => void) => {
      if (!editor) return;
      fn();
    },
    [editor],
  );

  if (!editor) return null;

  const textColor = editor.getAttributes("textStyle").color || "#1c1917";

  const addImage = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (file.size > 4 * 1024 * 1024) {
      window.alert("La imagen debe pesar menos de 4 MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      editor
        .chain()
        .focus()
        .setImage({ src: reader.result as string, alt: file.name })
        .run();
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-border bg-surface/90 px-2.5 py-2">
      <ToolButton
        title="Deshacer"
        disabled={!editor.can().undo()}
        onClick={() => cmd(() => editor.chain().focus().undo().run())}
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
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10a6 6 0 0 1 0 12h-1" />
        </svg>
      </ToolButton>
      <ToolButton
        title="Rehacer"
        disabled={!editor.can().redo()}
        onClick={() => cmd(() => editor.chain().focus().redo().run())}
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
          <path d="m15 14 5-5-5-5" />
          <path d="M20 9H10a6 6 0 0 0 0 12h1" />
        </svg>
      </ToolButton>

      <Divider />

      <ToolButton
        title="Negrita"
        active={editor.isActive("bold")}
        onClick={() => cmd(() => editor.chain().focus().toggleBold().run())}
      >
        <span className="font-bold">B</span>
      </ToolButton>
      <ToolButton
        title="Cursiva"
        active={editor.isActive("italic")}
        onClick={() => cmd(() => editor.chain().focus().toggleItalic().run())}
      >
        <span className="font-serif italic">I</span>
      </ToolButton>
      <ToolButton
        title="Subrayado"
        active={editor.isActive("underline")}
        onClick={() =>
          cmd(() => editor.chain().focus().toggleUnderline().run())
        }
      >
        <span className="underline underline-offset-2">U</span>
      </ToolButton>
      <ToolButton
        title="Tachado"
        active={editor.isActive("strike")}
        onClick={() => cmd(() => editor.chain().focus().toggleStrike().run())}
      >
        <span className="line-through">S</span>
      </ToolButton>

      <Divider />

      {[1, 2, 3].map((level) => (
        <ToolButton
          key={level}
          title={`Título ${level}`}
          active={editor.isActive("heading", { level })}
          onClick={() =>
            cmd(() =>
              editor.chain().focus().toggleHeading({ level: level as 1 | 2 | 3 }).run(),
            )
          }
        >
          <span className="text-xs font-semibold">H{level}</span>
        </ToolButton>
      ))}

      <Divider />

      <ToolButton
        title="Lista con viñetas"
        active={editor.isActive("bulletList")}
        onClick={() =>
          cmd(() => editor.chain().focus().toggleBulletList().run())
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M9 6h11M9 12h11M9 18h11" />
          <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
          <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
          <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
        </svg>
      </ToolButton>
      <ToolButton
        title="Lista numerada"
        active={editor.isActive("orderedList")}
        onClick={() =>
          cmd(() => editor.chain().focus().toggleOrderedList().run())
        }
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
          <path d="M10 6h10M10 12h10M10 18h10M4 5h1v4M4 9h2M4 15h2l-2 3h2" />
        </svg>
      </ToolButton>

      <Divider />

      <ToolButton
        title="Alinear a la izquierda"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => cmd(() => editor.chain().focus().setTextAlign("left").run())}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />
        </svg>
      </ToolButton>
      <ToolButton
        title="Centrar"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() =>
          cmd(() => editor.chain().focus().setTextAlign("center").run())
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />
        </svg>
      </ToolButton>
      <ToolButton
        title="Alinear a la derecha"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() =>
          cmd(() => editor.chain().focus().setTextAlign("right").run())
        }
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />
        </svg>
      </ToolButton>

      <Divider />

      <label
        title="Color del texto"
        className="relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-text-2 transition hover:bg-surface-2 hover:text-text"
      >
        <span className="text-sm font-semibold">A</span>
        <span
          className="absolute bottom-1.5 h-0.5 w-3.5 rounded-full"
          style={{ backgroundColor: textColor }}
        />
        <input
          type="color"
          value={textColor}
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={(e) => {
            const color = e.target.value;
            cmd(() => editor.chain().focus().setColor(color).run());
          }}
        />
      </label>

      <label
        title="Color de resaltado"
        className="relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-text-2 transition hover:bg-surface-2 hover:text-text"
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
          <path d="m9 11 4 4M4 20h6l10-10a2.8 2.8 0 0 0-4-4L6 16v4Z" />
        </svg>
        <span
          className="absolute bottom-1 h-1 w-4 rounded-full"
          style={{ backgroundColor: highlightColor }}
        />
        <input
          type="color"
          value={highlightColor}
          className="absolute inset-0 cursor-pointer opacity-0"
          onChange={(e) => setHighlightColor(e.target.value)}
        />
      </label>
      <ToolButton
        title="Resaltar"
        active={editor.isActive("highlight")}
        onClick={() =>
          cmd(() => {
            if (editor.isActive("highlight")) {
              editor.chain().focus().unsetHighlight().run();
            } else {
              editor.chain().focus().toggleHighlight({ color: highlightColor }).run();
            }
          })
        }
      >
        <span
          className="rounded px-1 text-xs font-semibold"
          style={{ backgroundColor: highlightColor }}
        >
          R
        </span>
      </ToolButton>

      <Divider />

      <ToolButton
        title="Insertar imagen"
        onClick={() => imageInputRef.current?.click()}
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
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      </ToolButton>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          addImage(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <ToolButton
        title="Limpiar formato"
        onClick={() =>
          cmd(() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run(),
          )
        }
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
          <path d="M4 7h16M10 7v12M6 19h8" />
          <path d="m17 13 4 4m0-4-4 4" />
        </svg>
      </ToolButton>
    </div>
  );
}
