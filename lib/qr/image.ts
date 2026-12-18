import type { PreparedLogo } from "./types";

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_LOGO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;
export const LOGO_ACCEPT_ATTR = ACCEPTED_LOGO_TYPES.join(",");

const LOGO_CANVAS_SIZE = 512;
const LOGO_PADDING = 64;
const LOGO_PLATE_RADIUS = 96;

export class LogoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LogoError";
  }
}

/** Validação pura (tipo e tamanho), usada na UI e nos testes unitários. */
export function validateLogoFile(
  file: Pick<File, "type" | "size" | "name">,
): string | null {
  const type = file.type.toLowerCase();

  if (!(ACCEPTED_LOGO_TYPES as readonly string[]).includes(type)) {
    return "Formato não aceito. Envie uma imagem PNG, JPG ou WebP.";
  }

  if (file.size <= 0) {
    return "O arquivo enviado está vazio.";
  }

  if (file.size > MAX_LOGO_BYTES) {
    return "A imagem tem mais de 2 MB. Envie um arquivo menor.";
  }

  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new LogoError("Não foi possível ler esta imagem."));
    image.src = src;
  });
}

function traceRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);

  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function createLogoId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `logo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Preparação do logotipo, 100% no cliente: recorta em "contain" sobre uma
 * placa branca arredondada e devolve um PNG em data URL. A placa garante
 * contraste mesmo com logotipos escuros ou transparentes.
 */
export async function prepareLogo(file: File): Promise<PreparedLogo> {
  const validationError = validateLogoFile(file);
  if (validationError) throw new LogoError(validationError);

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);

    if (!image.naturalWidth || !image.naturalHeight) {
      throw new LogoError("Não foi possível ler esta imagem.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = LOGO_CANVAS_SIZE;
    canvas.height = LOGO_CANVAS_SIZE;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new LogoError("Seu navegador não conseguiu processar a imagem.");
    }

    context.clearRect(0, 0, LOGO_CANVAS_SIZE, LOGO_CANVAS_SIZE);
    context.fillStyle = "#FFFFFF";
    traceRoundedRect(
      context,
      0,
      0,
      LOGO_CANVAS_SIZE,
      LOGO_CANVAS_SIZE,
      LOGO_PLATE_RADIUS,
    );
    context.fill();

    const box = LOGO_CANVAS_SIZE - LOGO_PADDING * 2;
    const scale = Math.min(box / image.naturalWidth, box / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    const drawX = (LOGO_CANVAS_SIZE - drawWidth) / 2;
    const drawY = (LOGO_CANVAS_SIZE - drawHeight) / 2;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, drawX, drawY, drawWidth, drawHeight);

    const dataUrl = canvas.toDataURL("image/png");
    if (!dataUrl.startsWith("data:image/png")) {
      throw new LogoError("Não foi possível processar a imagem.");
    }

    return {
      id: createLogoId(),
      dataUrl,
      name: file.name,
      width: LOGO_CANVAS_SIZE,
      height: LOGO_CANVAS_SIZE,
    };
  } catch (error) {
    if (error instanceof LogoError) throw error;
    throw new LogoError("Não foi possível ler esta imagem. Tente outro arquivo.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
