"use client";

import { Check, Palette, ShieldCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import {
  COLOR_PRESETS,
  CORNER_STYLES,
  DOT_STYLES,
  ERROR_CORRECTION_LEVELS,
  getActivePreset,
  getContrastFeedback,
  normalizeHex,
} from "@/lib/qr/style";
import type {
  CornerStyle,
  DesignState,
  DotStyle,
  ErrorCorrection,
  PreparedLogo,
} from "@/lib/qr/types";
import { cn } from "@/lib/utils";
import { LogoUploader } from "./logo-uploader";
import { cardSurface } from "./ui/styles";
import { StepHeader } from "./ui/step-header";

type GlyphShape = "square" | "rounded" | "extra-rounded" | "dots";

const MODULE_GLYPH: Record<DotStyle, GlyphShape> = {
  square: "square",
  rounded: "rounded",
  "extra-rounded": "extra-rounded",
  dots: "dots",
};

const CORNER_GLYPH: Record<CornerStyle, GlyphShape> = {
  square: "square",
  rounded: "rounded",
  dots: "dots",
};

function roundedRectSubpath(
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): string {
  const r = Math.min(radius, width / 2, height / 2);
  return `M${x + r} ${y}h${width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(width - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(height - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

function circleSubpath(cx: number, cy: number, radius: number): string {
  return `M${cx - radius} ${cy}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0Z`;
}

function buildGlyphPath(shape: GlyphShape): string {
  const offsets: ReadonlyArray<readonly [number, number]> = [
    [2, 2],
    [22, 2],
    [2, 22],
  ];

  return offsets
    .map(([x, y]) => {
      if (shape === "dots") {
        return (
          circleSubpath(x + 7, y + 7, 7) +
          circleSubpath(x + 7, y + 7, 4.1) +
          circleSubpath(x + 7, y + 7, 2.05)
        );
      }

      const outerRadius =
        shape === "square" ? 1.6 : shape === "rounded" ? 4.5 : 6.5;
      const holeRadius =
        shape === "square" ? 1.2 : shape === "rounded" ? 2.8 : 3.5;
      const centerRadius =
        shape === "square" ? 0.8 : shape === "rounded" ? 1.5 : 1.75;

      return (
        roundedRectSubpath(x, y, 14, 14, outerRadius) +
        roundedRectSubpath(x + 3.5, y + 3.5, 7, 7, holeRadius) +
        roundedRectSubpath(x + 5.25, y + 5.25, 3.5, 3.5, centerRadius)
      );
    })
    .join("");
}

const GLYPH_PATHS: Record<GlyphShape, string> = {
  square: buildGlyphPath("square"),
  rounded: buildGlyphPath("rounded"),
  "extra-rounded": buildGlyphPath("extra-rounded"),
  dots: buildGlyphPath("dots"),
};

function FinderGlyph({
  shape,
  className,
}: {
  shape: GlyphShape;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 38 38"
      aria-hidden="true"
      className={className}
      fill="currentColor"
    >
      <path fillRule="evenodd" clipRule="evenodd" d={GLYPH_PATHS[shape]} />
    </svg>
  );
}

interface ColorFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

function ColorField({ id, label, value, onChange }: ColorFieldProps) {
  const [draft, setDraft] = useState(value.slice(1));
  const [syncedValue, setSyncedValue] = useState(value);

  if (syncedValue !== value) {
    setSyncedValue(value);
    setDraft(value.slice(1));
  }

  const invalid = normalizeHex(draft) === null;

  function handleTextChange(raw: string) {
    const cleaned = raw
      .replace(/[^0-9a-fA-F]/g, "")
      .slice(0, 6)
      .toUpperCase();
    setDraft(cleaned);

    if (cleaned.length === 6) {
      const normalized = normalizeHex(cleaned);
      if (normalized) onChange(normalized);
    }
  }

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-medium leading-none text-ink"
      >
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          aria-label={`${label}: escolher cor`}
          className="size-11 shrink-0 cursor-pointer rounded-xl border border-ink/15 bg-white p-1.5 shadow-[0_1px_0_0_rgba(14,17,22,0.03)] transition hover:border-ink/30 focus:outline-none focus:ring-4 focus:ring-lime/80 [&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
        />
        <div className="relative min-w-0 flex-1">
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-medium",
              invalid ? "text-danger/70" : "text-ink/40",
            )}
          >
            #
          </span>
          <input
            id={id}
            name={id}
            type="text"
            value={draft}
            onChange={(event) => handleTextChange(event.target.value)}
            onBlur={() => setDraft(value.slice(1))}
            maxLength={7}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="101828"
            aria-invalid={invalid || undefined}
            className={cn(
              "h-11 w-full rounded-xl border bg-white pl-7 pr-3 font-mono text-sm font-medium uppercase tracking-[0.06em] text-ink transition duration-150 placeholder:text-ink/30 focus:outline-none focus:ring-4",
              invalid
                ? "border-danger/55 focus:border-danger focus:ring-danger/15"
                : "border-ink/15 hover:border-ink/25 focus:border-ink focus:ring-lime/80",
            )}
          />
        </div>
      </div>
    </div>
  );
}

interface StyleOptionProps {
  name: string;
  value: string;
  label: string;
  glyph: GlyphShape;
  checked: boolean;
  onSelect: () => void;
}

function StyleOption({
  name,
  value,
  label,
  glyph,
  checked,
  onSelect,
}: StyleOptionProps) {
  return (
    <label
      className={cn(
        "group relative border border-ink/10 flex cursor-pointer select-none flex-col items-center justify-center gap-1.5 rounded-xl  px-1.5 py-3 text-center text-[11px] font-medium leading-none transition-all duration-200 has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card",
        checked
          ? " bg-lime text-ink shadow-[0_10px_20px_-14px_rgba(14,17,22,0.55)]"
          : " bg-white/60 text-ink-soft hover:border-ink/25 hover:bg-white hover:text-ink",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="sr-only"
      />
      <FinderGlyph
        shape={glyph}
        className={cn(
          "size-7 transition-colors",
          checked ? "text-ink" : "text-ink/45 group-hover:text-ink/70",
        )}
      />
      <span>{label}</span>
    </label>
  );
}

export interface DesignControlsProps {
  design: DesignState;
  effectiveEcc: ErrorCorrection;
  onDesignChange: (patch: Partial<DesignState>) => void;
  logo: PreparedLogo | null;
  onLogoChange: (logo: PreparedLogo | null) => void;
}

export function DesignControls({
  design,
  effectiveEcc,
  onDesignChange,
  logo,
  onLogoChange,
}: DesignControlsProps) {
  const activePreset = getActivePreset(design.fg, design.bg);
  const feedback = getContrastFeedback(design.fg, design.bg);
  const contrastGood =
    feedback.level === "excellent" || feedback.level === "good";
  const contrastInverted = feedback.level === "inverted";

  return (
    <section aria-label="Aparência do QR Code" className={cardSurface}>
      <StepHeader
        step="02"
        title="Aparência"
        description="Cores, estilo dos módulos, correção de erros e logotipo."
        icon={<Palette className="size-5" strokeWidth={1.8} />}
      />

      <div className="space-y-7">
        <div>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
              Cores
            </h3>
            <span className="text-xs text-muted">
              {activePreset
                ? `Paleta ${activePreset.name}`
                : "Paleta personalizada"}
            </span>
          </div>

          <div
            role="group"
            aria-label="Paletas de cores"
            className="mb-4 flex flex-wrap items-center gap-2.5"
          >
            {COLOR_PRESETS.map((preset) => {
              const active = activePreset?.id === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.name}
                  aria-label={`Paleta ${preset.name}`}
                  aria-pressed={active}
                  onClick={() =>
                    onDesignChange({ fg: preset.fg, bg: preset.bg })
                  }
                  className={cn(
                    "relative size-9 rounded-full shadow-[0_4px_10px_-6px_rgba(14,17,22,0.5)] transition duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                    active
                      ? "border-ink ring-2 ring-ink ring-offset-2 ring-offset-card"
                      : "border-ink/15",
                  )}
                  style={{
                    background: `linear-gradient(135deg, ${preset.fg} 0 50%, ${preset.bg} 50% 100%)`,
                  }}
                >
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-ink text-lime ring-2 ring-card"
                    >
                      <Check className="size-2.5" strokeWidth={3.2} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ColorField
              id="color-fg"
              label="Cor dos módulos"
              value={design.fg}
              onChange={(fg) => onDesignChange({ fg })}
            />
            <ColorField
              id="color-bg"
              label="Cor do fundo"
              value={design.bg}
              onChange={(bg) => onDesignChange({ bg })}
            />
          </div>

          <div
            role="status"
            className={cn(
              "mt-3.5 flex flex-col gap-2.5 rounded-xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between",
              contrastGood
                ? "border-success/20 bg-success/6"
                : contrastInverted
                  ? "border-warning/25 bg-warning/8"
                  : "border-danger/20 bg-danger/5",
            )}
          >
            <div className="flex items-start gap-2.5">
              {contrastGood ? (
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-px size-4 shrink-0 text-success"
                />
              ) : (
                <TriangleAlert
                  aria-hidden="true"
                  className={cn(
                    "mt-px size-4 shrink-0",
                    contrastInverted ? "text-warning" : "text-danger",
                  )}
                />
              )}
              <div>
                <p
                  className={cn(
                    "text-xs font-semibold leading-tight",
                    contrastGood
                      ? "text-success"
                      : contrastInverted
                        ? "text-warning"
                        : "text-danger",
                  )}
                >
                  {feedback.title}
                </p>
                <p className="mt-1 text-xs leading-snug text-ink-soft">
                  {feedback.message}
                </p>
              </div>
            </div>
            {!contrastGood ? (
              <button
                type="button"
                onClick={() => onDesignChange({ fg: "#000000", bg: "#FFFFFF" })}
                className="shrink-0 self-start rounded-lg bg-ink px-3 py-2 text-xs font-medium text-white transition hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:self-center"
              >
                Usar preto e branco
              </button>
            ) : null}
          </div>
        </div>

        <div className="border-t border-ink/8 pt-6">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold tracking-[-0.01em] text-ink">
              Estilo dos módulos
            </legend>
            <div className="grid grid-cols-4 gap-2">
              {DOT_STYLES.map((style) => (
                <StyleOption
                  key={style.id}
                  name="dot-style"
                  value={style.id}
                  label={style.label}
                  glyph={MODULE_GLYPH[style.id]}
                  checked={design.dotStyle === style.id}
                  onSelect={() => onDesignChange({ dotStyle: style.id })}
                />
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-5">
            <legend className="mb-3 text-sm font-semibold tracking-[-0.01em] text-ink">
              Estilo dos cantos
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {CORNER_STYLES.map((style) => (
                <StyleOption
                  key={style.id}
                  name="corner-style"
                  value={style.id}
                  label={style.label}
                  glyph={CORNER_GLYPH[style.id]}
                  checked={design.cornerStyle === style.id}
                  onSelect={() => onDesignChange({ cornerStyle: style.id })}
                />
              ))}
            </div>
          </fieldset>
        </div>

        <div className="border-t border-ink/8 pt-6">
          <div
            role="radiogroup"
            aria-labelledby="ecc-heading"
            aria-describedby="ecc-hint"
          >
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3
                id="ecc-heading"
                className="text-sm font-semibold tracking-[-0.01em] text-ink"
              >
                Correção de erros
              </h3>
              <span className="text-[11px] text-muted">
                Resistência a danos
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {ERROR_CORRECTION_LEVELS.map((level) => {
                const checked = effectiveEcc === level.id;
                const disabled = Boolean(logo) && level.id !== "H";

                return (
                  <label
                    key={level.id}
                    title={`Correção ${level.id}: recupera até ${level.percent} do código`}
                    className={cn(
                      "relative flex select-none items-center justify-between gap-1 rounded-xl border px-3 py-2.5 transition-all duration-200 has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card",
                      checked
                        ? "border-ink bg-ink text-white"
                        : "border-ink/10 bg-white/60 text-ink-soft hover:border-ink/25 hover:bg-white hover:text-ink",
                      disabled &&
                        "cursor-not-allowed opacity-40 hover:border-ink/10 hover:bg-white/60 hover:text-ink-soft",
                    )}
                  >
                    <input
                      type="radio"
                      name="error-correction"
                      value={level.id}
                      checked={checked}
                      disabled={disabled}
                      onChange={() => onDesignChange({ ecc: level.id })}
                      className="sr-only"
                    />
                    <span className="text-sm font-semibold leading-none">
                      {level.label}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-[10px] leading-none",
                        checked ? "text-lime" : "text-muted",
                      )}
                    >
                      {level.percent}
                    </span>
                  </label>
                );
              })}
            </div>
            <p
              id="ecc-hint"
              className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-1.5 size-1.5 shrink-0 rounded-full",
                  logo ? "bg-ink" : "bg-ink/30",
                )}
              />
              {logo
                ? "Com logotipo, usamos H (30%) para proteger a leitura."
                : "Quanto maior a correção, mais denso fica o código."}
            </p>
          </div>
        </div>

        <div className="border-t border-ink/8 pt-6">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
              Logotipo{" "}
              <span className="font-normal text-muted">(opcional)</span>
            </h3>
            <span className="text-[11px] text-muted">No centro do QR</span>
          </div>
          <LogoUploader logo={logo} onChange={onLogoChange} />
        </div>
      </div>
    </section>
  );
}
