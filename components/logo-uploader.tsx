"use client";

import {
  CircleAlert,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";
import {
  LOGO_ACCEPT_ATTR,
  LogoError,
  prepareLogo,
} from "@/lib/qr/image";
import type { PreparedLogo } from "@/lib/qr/types";
import { cn } from "@/lib/utils";

interface LogoUploaderProps {
  logo: PreparedLogo | null;
  onChange: (logo: PreparedLogo | null) => void;
}

export function LogoUploader({ logo, onChange }: LogoUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handleFile(file: File | null | undefined) {
    if (!file || busy) return;

    setBusy(true);
    setError(null);

    try {
      const prepared = await prepareLogo(file);
      onChange(prepared);
    } catch (cause) {
      setError(
        cause instanceof LogoError
          ? cause.message
          : "Não foi possível processar a imagem. Tente outro arquivo.",
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleRemove() {
    setError(null);
    onChange(null);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    if (!busy) setDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy) return;
    void handleFile(event.dataTransfer.files?.[0]);
  }

  const focusRing =
    "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card";

  return (
    <div>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-busy={busy || undefined}
        className={cn(
          "rounded-2xl border border-dashed p-3 transition-all duration-200 sm:p-3.5",
          dragging
            ? "border-ink bg-lime/40 ring-2 ring-lime ring-offset-2 ring-offset-card"
            : "border-ink/15 bg-white/45 hover:border-ink/30 hover:bg-white/70",
          error && !logo ? "border-danger/45 bg-[#FFFCFA]" : "",
        )}
      >
        {logo ? (
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="size-12 shrink-0 rounded-xl bg-white bg-contain bg-center bg-no-repeat shadow-sm ring-1 ring-ink/10"
              style={{ backgroundImage: `url(${logo.dataUrl})` }}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{logo.name}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center rounded-full bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-ink">
                  H automático
                </span>
                <span>placa branca aplicada</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <label
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-ink/15 bg-white px-2.5 text-xs font-medium text-ink-soft transition hover:border-ink/30 hover:text-ink sm:px-3",
                  focusRing,
                  busy && "pointer-events-none opacity-60",
                )}
              >
                <input
                  ref={inputRef}
                  id={inputId}
                  type="file"
                  accept={LOGO_ACCEPT_ATTR}
                  className="sr-only"
                  onChange={(event) => void handleFile(event.target.files?.[0])}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                />
                {busy ? (
                  <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                )}
                <span>Trocar</span>
              </label>
              <button
                type="button"
                onClick={handleRemove}
                disabled={busy}
                aria-label={`Remover logotipo ${logo.name}`}
                className="grid size-9 place-items-center rounded-xl border border-ink/15 bg-white text-ink-soft transition hover:border-danger/30 hover:bg-danger/5 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        ) : (
          <label
            className={cn(
              "flex cursor-pointer items-center gap-3.5 rounded-xl",
              focusRing,
              busy && "pointer-events-none opacity-70",
            )}
          >
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept={LOGO_ACCEPT_ATTR}
              className="sr-only"
              onChange={(event) => void handleFile(event.target.files?.[0])}
              aria-describedby={error ? `${inputId}-error` : undefined}
            />
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-lime text-ink ring-1 ring-ink/10">
              {busy ? (
                <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
              ) : (
                <ImagePlus aria-hidden="true" className="size-5" strokeWidth={2} />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink">
                {busy ? "Preparando imagem..." : "Adicione seu logotipo"}
              </span>
              <span className="mt-0.5 block text-xs leading-snug text-muted">
                PNG, JPG ou WebP · até 2 MB · ou arraste aqui
              </span>
            </span>
            <span className="hidden shrink-0 rounded-full border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink-soft sm:inline-block">
              Escolher
            </span>
          </label>
        )}
      </div>

      {error ? (
        <p
          id={`${inputId}-error`}
          role="alert"
          className="mt-2 flex items-start gap-1.5 text-xs font-medium leading-snug text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
