import { buildQrOptions } from "./style";
import type {
  ContentType,
  DesignState,
  ExportFormat,
  ExportSize,
  PreparedLogo,
} from "./types";

export const EXPORT_SIZES: readonly ExportSize[] = [512, 1024, 2048];

const MIME_TYPES: Record<ExportFormat, string> = {
  png: "image/png",
  svg: "image/svg+xml",
};

export interface RenderQrInput {
  data: string;
  design: DesignState;
  logo: PreparedLogo | null;
  size: number;
  format: ExportFormat;
}

/**
 * Gera o arquivo final em uma instância nova do qr-code-styling, na resolução
 * e no formato pedidos. A prévia nunca é reaproveitada para exportar.
 */
export async function renderQrBlob({
  data,
  design,
  logo,
  size,
  format,
}: RenderQrInput): Promise<Blob> {
  const options = buildQrOptions({ data, design, logo, size });
  const { default: QRCodeStyling } = await import("qr-code-styling");
  const qr = new QRCodeStyling(options);
  const raw = await qr.getRawData(format);

  if (!raw) throw new Error("A biblioteca não retornou o arquivo.");

  if (raw instanceof Blob) {
    return raw.type === MIME_TYPES[format]
      ? raw
      : new Blob([raw], { type: MIME_TYPES[format] });
  }

  return new Blob([new Uint8Array(raw)], { type: MIME_TYPES[format] });
}

export function buildFileName(
  contentType: ContentType,
  format: ExportFormat,
  now: Date = new Date(),
): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate(),
  )}-${pad(now.getHours())}${pad(now.getMinutes())}`;

  return `qr-code-${contentType}-${stamp}.${format}`;
}

/** Dispara o download de um Blob no navegador, sem navegação de página. */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
