import type {
  CornerDotType,
  CornerSquareType,
  DotType,
  Options,
} from "qr-code-styling";
import {
  QUIET_ZONE_MODULES,
  computeMargin,
  detectQrMode,
  getQrModuleCount,
  toQrByteString,
} from "./code";
import type {
  CornerStyle,
  DesignState,
  DotStyle,
  ErrorCorrection,
  PreparedLogo,
} from "./types";

/** Resolução interna da prévia (exibida reduzida, nítida em telas retina). */
export const PREVIEW_SIZE = 1024;

/** Tamanho usado como base do SVG exportado (o SVG continua vetorial). */
export const SVG_EXPORT_SIZE = 1024;

/**
 * Proporção usada pelo qr-code-styling para a área do logotipo.
 * Com correção H, imageSize 0.2 ocupa cerca de 24% da largura do QR.
 */
export const LOGO_IMAGE_SIZE = 0.2;

export const DEFAULT_DESIGN: DesignState = {
  fg: "#101828",
  bg: "#FFFFFF",
  dotStyle: "rounded",
  cornerStyle: "rounded",
  ecc: "Q",
};

export interface ColorPreset {
  id: string;
  name: string;
  fg: string;
  bg: string;
}

export const COLOR_PRESETS: readonly ColorPreset[] = [
  { id: "classico", name: "Clássico", fg: "#000000", bg: "#FFFFFF" },
  { id: "tinta", name: "Tinta", fg: "#101828", bg: "#FFFFFF" },
  { id: "oceano", name: "Oceano", fg: "#0C4A6E", bg: "#F0F9FF" },
  { id: "floresta", name: "Floresta", fg: "#14532D", bg: "#F0FDF4" },
  { id: "vinho", name: "Vinho", fg: "#7F1D1D", bg: "#FFF7ED" },
  { id: "uva", name: "Uva", fg: "#4C1D95", bg: "#FAF5FF" },
];

export const DOT_STYLES: ReadonlyArray<{ id: DotStyle; label: string }> = [
  { id: "square", label: "Quadrado" },
  { id: "rounded", label: "Arredondado" },
  { id: "extra-rounded", label: "Extra" },
  { id: "dots", label: "Pontos" },
];

export const CORNER_STYLES: ReadonlyArray<{ id: CornerStyle; label: string }> = [
  { id: "square", label: "Quadrado" },
  { id: "rounded", label: "Arredondado" },
  { id: "dots", label: "Pontos" },
];

export interface ErrorCorrectionOption {
  id: ErrorCorrection;
  label: string;
  percent: string;
}

export const ERROR_CORRECTION_LEVELS: readonly ErrorCorrectionOption[] = [
  { id: "L", label: "L", percent: "7%" },
  { id: "M", label: "M", percent: "15%" },
  { id: "Q", label: "Q", percent: "25%" },
  { id: "H", label: "H", percent: "30%" },
];

const CORNER_MAP: Record<
  CornerStyle,
  { square: CornerSquareType; dot: CornerDotType }
> = {
  square: { square: "square", dot: "square" },
  rounded: { square: "extra-rounded", dot: "dot" },
  dots: { square: "dot", dot: "dot" },
};

/** Com logotipo a correção efetiva é sempre H; ao removê-lo, volta a escolhida. */
export function getEffectiveEcc(
  design: DesignState,
  logo: PreparedLogo | null,
): ErrorCorrection {
  return logo ? "H" : design.ecc;
}

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, "");

  if (/^[0-9a-f]{3}$/i.test(cleaned)) {
    return `#${cleaned
      .split("")
      .map((char) => char + char)
      .join("")
      .toUpperCase()}`;
  }

  if (/^[0-9a-f]{6}$/i.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }

  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;

  const value = Number.parseInt(normalized.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function channelToLinear(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) throw new Error(`Cor hexadecimal inválida: ${hex}`);

  return (
    0.2126 * channelToLinear(rgb.r) +
    0.7152 * channelToLinear(rgb.g) +
    0.0722 * channelToLinear(rgb.b)
  );
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);

  return (lighter + 0.05) / (darker + 0.05);
}

export type ContrastLevel = "excellent" | "good" | "low" | "inverted";

export interface ContrastFeedback {
  ratio: number;
  level: ContrastLevel;
  title: string;
  message: string;
}

export function getContrastFeedback(fg: string, bg: string): ContrastFeedback {
  const ratio = contrastRatio(fg, bg);
  const fgLuminance = relativeLuminance(fg);
  const bgLuminance = relativeLuminance(bg);
  const ratioLabel = ratio.toFixed(1).replace(".", ",");

  if (fgLuminance > bgLuminance) {
    return {
      ratio,
      level: "inverted",
      title: `Contraste ${ratioLabel}:1 · cores invertidas`,
      message: "Use módulos escuros sobre um fundo claro para facilitar a leitura.",
    };
  }

  if (ratio >= 7) {
    return {
      ratio,
      level: "excellent",
      title: `Contraste ${ratioLabel}:1 · excelente`,
      message: "Ótima separação entre módulos e fundo.",
    };
  }

  if (ratio >= 4.5) {
    return {
      ratio,
      level: "good",
      title: `Contraste ${ratioLabel}:1 · adequado`,
      message: "Bom contraste para a maioria das câmeras.",
    };
  }

  return {
    ratio,
    level: "low",
    title: `Contraste ${ratioLabel}:1 · baixo`,
    message: "Aumente a diferença entre as cores para evitar falhas na leitura.",
  };
}

export function getActivePreset(fg: string, bg: string): ColorPreset | null {
  return (
    COLOR_PRESETS.find((preset) => preset.fg === fg && preset.bg === bg) ??
    null
  );
}

export interface QrRenderInput {
  data: string;
  design: DesignState;
  logo: PreparedLogo | null;
  size: number;
}

/**
 * Monta as opções do qr-code-styling para o texto informado.
 * Pode lançar QrCapacityError se o conteúdo não couber no nível de correção.
 */
export function buildQrOptions({
  data,
  design,
  logo,
  size,
}: QrRenderInput): Options {
  const byteString = toQrByteString(data);
  const ecc = getEffectiveEcc(design, logo);
  const moduleCount = getQrModuleCount(byteString, ecc);
  const margin = computeMargin(size, moduleCount, QUIET_ZONE_MODULES);
  const corners = CORNER_MAP[design.cornerStyle];

  const options: Options = {
    type: "canvas",
    width: size,
    height: size,
    margin,
    data: byteString,
    qrOptions: {
      typeNumber: 0,
      mode: detectQrMode(byteString),
      errorCorrectionLevel: ecc,
    },
    dotsOptions: {
      type: design.dotStyle as DotType,
      color: design.fg,
      // Em "dots", pontos no tamanho cheio do módulo preservam a leitura;
      // o encolhimento automático (roundSize) abriria vãos grandes demais.
      roundSize: design.dotStyle !== "dots",
    },
    backgroundOptions: {
      color: design.bg,
    },
    cornersSquareOptions: {
      type: corners.square,
      color: design.fg,
    },
    cornersDotOptions: {
      type: corners.dot,
      color: design.fg,
    },
  };

  if (logo) {
    options.image = logo.dataUrl;
    options.imageOptions = {
      hideBackgroundDots: true,
      imageSize: LOGO_IMAGE_SIZE,
      margin: 2,
      crossOrigin: "anonymous",
    };
  }

  return options;
}
