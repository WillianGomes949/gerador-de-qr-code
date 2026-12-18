import qrcode from "qrcode-generator";
import type { ErrorCorrection } from "./types";

/** Quantidade de módulos de margem silenciosa exigida pela especificação. */
export const QUIET_ZONE_MODULES = 4;

export type QrMode = "Numeric" | "Alphanumeric" | "Byte";

const NUMERIC_RE = /^[0-9]*$/;
const ALPHANUMERIC_RE = /^[0-9A-Z $%*+\-./:]*$/;

export class QrCapacityError extends Error {
  readonly ecc: ErrorCorrection;

  constructor(ecc: ErrorCorrection) {
    super(`Conteúdo longo demais para a correção ${ecc}.`);
    this.name = "QrCapacityError";
    this.ecc = ecc;
  }
}

/**
 * Converte o texto para uma string "binária" (um caractere por byte UTF-8).
 *
 * O qr-code-styling codifica cada caractere com `charCodeAt & 0xff`, o que
 * corrompe emojis e outros caracteres fora do Latin-1. Entregando os bytes
 * UTF-8 nessa representação, o QR resultante carrega o UTF-8 correto e é
 * lido normalmente pelas câmeras.
 */
export function toQrByteString(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let result = "";
  const chunkSize = 0x2000;

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    result += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }

  return result;
}

/** Reproduz a mesma escolha de modo que o qr-code-styling faz automaticamente. */
export function detectQrMode(byteString: string): QrMode {
  if (NUMERIC_RE.test(byteString)) return "Numeric";
  if (ALPHANUMERIC_RE.test(byteString)) return "Alphanumeric";
  return "Byte";
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Calcula o número de módulos (21, 25, 29… 177) da matriz.
 * Lança QrCapacityError quando o conteúdo não cabe no nível escolhido.
 */
export function getQrModuleCount(byteString: string, ecc: ErrorCorrection): number {
  try {
    const qr = qrcode(0, ecc);
    qr.addData(byteString, detectQrMode(byteString));
    qr.make();
    const count = qr.getModuleCount();

    if (!count) throw new Error("Matriz vazia.");

    return count;
  } catch (error) {
    if (error instanceof QrCapacityError) throw error;
    throw new QrCapacityError(ecc);
  }
}

/**
 * Margem em pixels para garantir uma zona de silêncio de `quietZone` módulos.
 *
 * O qr-code-styling usa `floor((tamanho - 2 * margem) / modulos)` como tamanho
 * do módulo e centraliza a matriz. Com margem = ceil(tamanho * q / (m + 2q)),
 * a sobra externa fica sempre maior ou igual a q módulos.
 */
export function computeMargin(
  size: number,
  moduleCount: number,
  quietZone: number = QUIET_ZONE_MODULES,
): number {
  if (!Number.isFinite(size) || size <= 0) {
    throw new RangeError("O tamanho precisa ser positivo.");
  }

  if (!Number.isFinite(moduleCount) || moduleCount <= 0) {
    throw new RangeError("A quantidade de módulos precisa ser positiva.");
  }

  if (!Number.isFinite(quietZone) || quietZone < 0) {
    throw new RangeError("A zona de silêncio não pode ser negativa.");
  }

  return Math.ceil((size * quietZone) / (moduleCount + 2 * quietZone));
}

export function describeQrError(
  error: unknown,
  options: { ecc: ErrorCorrection; hasLogo: boolean },
  fallback = "Não foi possível gerar o QR Code. Revise o conteúdo e tente novamente.",
): string {
  if (error instanceof QrCapacityError) {
    return options.hasLogo
      ? "O conteúdo é longo demais com logotipo (correção H). Reduza o conteúdo ou remova o logotipo."
      : `O conteúdo é longo demais para a correção ${options.ecc}. Reduza o conteúdo ou escolha uma correção menor.`;
  }

  return fallback;
}
