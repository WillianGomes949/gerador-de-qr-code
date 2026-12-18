import type { ContentFieldErrors, PayloadResult, PixForm } from "./types";

/** GUI do arranjo Pix dentro do campo EMV 26. */
export const PIX_GUI = "br.gov.bcb.pix";
export const PIX_NAME_MAX_LENGTH = 25;
export const PIX_CITY_MAX_LENGTH = 15;
export const PIX_DESCRIPTION_MAX_LENGTH = 72;
export const PIX_KEY_MAX_LENGTH = 77;
export const PIX_MERCHANT_ACCOUNT_MAX_LENGTH = 99;
export const PIX_AMOUNT_MAX_LENGTH = 13;

export type PixKeyKind = "cpf" | "cnpj" | "email" | "phone" | "random";

export const PIX_KEY_LABELS: Record<PixKeyKind, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  email: "E-mail",
  phone: "Telefone",
  random: "Chave aleatória",
};

export interface PixKeyResult {
  value: string | null;
  kind: PixKeyKind | null;
  error: string | null;
}

const PIX_KEY_ERROR =
  "Digite uma chave Pix válida: CPF, CNPJ, e-mail, telefone com +55 ou chave aleatória.";
const CPF_ERROR = "CPF inválido. Confira os dígitos ou, para telefone, inclua o +55.";
const CNPJ_ERROR = "CNPJ inválido. Confira os dígitos.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RANDOM_KEY_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMERIC_KEY_RE = /^[\d\s().+\-/]+$/;

/**
 * CRC-16/CCITT-FALSE (polinômio 0x1021, inicial 0xFFFF, sem reflexão e sem
 * XOR final). É o checksum exigido pelo BR Code no campo 63.
 */
export function crc16CcittFalse(input: string): number {
  let crc = 0xffff;

  for (let index = 0; index < input.length; index += 1) {
    crc ^= input.charCodeAt(index) << 8;

    for (let bit = 0; bit < 8; bit += 1) {
      crc =
        crc & 0x8000
          ? ((crc << 1) ^ 0x1021) & 0xffff
          : (crc << 1) & 0xffff;
    }
  }

  return crc;
}

export function formatCrc16(input: string): string {
  return crc16CcittFalse(input).toString(16).toUpperCase().padStart(4, "0");
}

function byteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Monta um campo TLV (ID de 2 dígitos + tamanho em bytes + valor). */
function tlv(id: string, value: string): string {
  return `${id}${String(byteLength(value)).padStart(2, "0")}${value}`;
}

/** Converte acentos e símbolos fora do ASCII imprimível em espaço. */
function toAscii(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7e]/g, " ");
}

function normalizeMerchantText(value: string): string {
  return toAscii(value)
    .toUpperCase()
    .replace(/[^A-Z0-9 .-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeDescription(value: string): string {
  return toAscii(value).replace(/\s+/g, " ").trim();
}

function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;

  const checkDigit = (length: number): number => {
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      sum += Number(digits[index]) * (length + 1 - index);
    }
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  return (
    checkDigit(9) === Number(digits[9]) &&
    checkDigit(10) === Number(digits[10])
  );
}

function isValidCnpj(digits: string): boolean {
  if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;

  const checkDigit = (length: number): number => {
    const weights =
      length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let index = 0; index < length; index += 1) {
      sum += Number(digits[index]) * weights[index];
    }
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };

  return (
    checkDigit(12) === Number(digits[12]) &&
    checkDigit(13) === Number(digits[13])
  );
}

/**
 * Identifica o tipo da chave e devolve o valor no formato aceito pelo BR Code:
 * CPF/CNPJ sem máscara, e-mail e chave aleatória em minúsculas e telefone com
 * `+55`.
 */
export function normalizePixKey(raw: string): PixKeyResult {
  const trimmed = raw.trim();

  if (!trimmed) {
    return { value: null, kind: null, error: "Informe a chave Pix." };
  }

  if (trimmed.length > PIX_KEY_MAX_LENGTH) {
    return {
      value: null,
      kind: null,
      error: `A chave deve ter no máximo ${PIX_KEY_MAX_LENGTH} caracteres.`,
    };
  }

  if (EMAIL_RE.test(trimmed)) {
    return { value: trimmed.toLowerCase(), kind: "email", error: null };
  }

  if (RANDOM_KEY_RE.test(trimmed)) {
    return { value: trimmed.toLowerCase(), kind: "random", error: null };
  }

  if (!NUMERIC_KEY_RE.test(trimmed)) {
    return { value: null, kind: null, error: PIX_KEY_ERROR };
  }

  const digits = trimmed.replace(/\D/g, "");

  if (trimmed.startsWith("+")) {
    if (!/^55\d{10,11}$/.test(digits)) {
      return {
        value: null,
        kind: "phone",
        error: "Telefone inválido. Use +55 DDD número, por exemplo +55 85 98666-7394.",
      };
    }
    return { value: `+${digits}`, kind: "phone", error: null };
  }

  if (digits.length === 11) {
    return isValidCpf(digits)
      ? { value: digits, kind: "cpf", error: null }
      : { value: null, kind: "cpf", error: CPF_ERROR };
  }

  if (digits.length === 14) {
    return isValidCnpj(digits)
      ? { value: digits, kind: "cnpj", error: null }
      : { value: null, kind: "cnpj", error: CNPJ_ERROR };
  }

  if (/^55\d{10,11}$/.test(digits)) {
    return { value: `+${digits}`, kind: "phone", error: null };
  }

  return { value: null, kind: null, error: PIX_KEY_ERROR };
}

export interface PixAmountResult {
  value: string | null;
  error: string | null;
}

/** Aceita `123,45`, `1.234,56`, `R$ 123.45` e devolve o valor com ponto. */
export function parsePixAmount(raw: string): PixAmountResult {
  const trimmed = raw.trim();
  if (!trimmed) return { value: null, error: null };

  let cleaned = trimmed.replace(/R\$/gi, "").replace(/\s/g, "");

  if (!cleaned || !/^[\d.,]+$/.test(cleaned)) {
    return { value: null, error: "Digite um valor como 123,45." };
  }

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");

  if (hasComma && hasDot) {
    const decimalSeparator =
      cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".") ? "," : ".";
    const thousandsSeparator = decimalSeparator === "," ? "." : ",";
    cleaned = cleaned.split(thousandsSeparator).join("");
    cleaned = cleaned.replace(decimalSeparator, ".");
  } else if (hasComma) {
    cleaned = cleaned.replace(",", ".");
  } else if (hasDot) {
    const parts = cleaned.split(".");
    if (parts.length > 2) {
      return { value: null, error: "Digite um valor como 123,45." };
    }
    // "1.234" é interpretado como milhar; "1.23" como decimal.
    if (parts[1]?.length === 3) cleaned = parts.join("");
  }

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return { value: null, error: "Use no máximo duas casas decimais." };
  }

  const [integer, decimals = ""] = cleaned.split(".");
  const cents = Number(integer) * 100 + Number(decimals.padEnd(2, "0"));

  if (!Number.isSafeInteger(cents) || cents <= 0) {
    return { value: null, error: "O valor deve ser maior que zero." };
  }

  const formatted = (cents / 100).toFixed(2);
  if (formatted.length > PIX_AMOUNT_MAX_LENGTH) {
    return { value: null, error: "O valor máximo é R$ 9.999.999.999,99." };
  }

  return { value: formatted, error: null };
}

/**
 * Limite da descrição (campo 26-02) considerando que todo o campo 26 precisa
 * caber em 99 caracteres junto com a GUI e a chave.
 */
export function getPixDescriptionLimit(key: string): number {
  const normalized = normalizePixKey(key);
  if (!normalized.value) return PIX_DESCRIPTION_MAX_LENGTH;

  return Math.max(
    0,
    Math.min(
      PIX_DESCRIPTION_MAX_LENGTH,
      PIX_MERCHANT_ACCOUNT_MAX_LENGTH -
        (4 + PIX_GUI.length) -
        (4 + byteLength(normalized.value)) -
        4,
    ),
  );
}

/** Monta o BR Code estático do Pix, com TLV e CRC16, ou devolve erros por campo. */
export function buildPixPayload(forms: PixForm): PayloadResult {
  const errors: ContentFieldErrors = {};

  const key = normalizePixKey(forms.key);
  if (key.error) errors.pixKey = key.error;

  const name = normalizeMerchantText(forms.name);
  if (!forms.name.trim()) {
    errors.pixName = "Informe o nome do recebedor.";
  } else if (!name) {
    errors.pixName = "Use letras ou números no nome do recebedor.";
  } else if (name.length > PIX_NAME_MAX_LENGTH) {
    errors.pixName = `Use até ${PIX_NAME_MAX_LENGTH} caracteres no nome.`;
  }

  const city = normalizeMerchantText(forms.city);
  if (!forms.city.trim()) {
    errors.pixCity = "Informe a cidade do recebedor.";
  } else if (!city) {
    errors.pixCity = "Use letras ou números na cidade.";
  } else if (city.length > PIX_CITY_MAX_LENGTH) {
    errors.pixCity = `Use até ${PIX_CITY_MAX_LENGTH} caracteres na cidade.`;
  }

  const amount = parsePixAmount(forms.amount);
  if (amount.error) errors.pixAmount = amount.error;

  const description = normalizeDescription(forms.description);
  if (description) {
    const limit = getPixDescriptionLimit(forms.key);
    if (description.length > limit) {
      errors.pixDescription =
        limit === 0
          ? "A chave ocupa todo o espaço do campo; remova a descrição."
          : `Com essa chave, a descrição pode ter até ${limit} caracteres.`;
    }
  }

  const pixKey = key.value;
  if (Object.keys(errors).length > 0 || !pixKey) {
    return { value: null, errors };
  }

  const merchantAccount =
    tlv("00", PIX_GUI) +
    tlv("01", pixKey) +
    (description ? tlv("02", description) : "");

  const body =
    tlv("00", "01") +
    tlv("01", "11") +
    tlv("26", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (amount.value ? tlv("54", amount.value) : "") +
    tlv("58", "BR") +
    tlv("59", name) +
    tlv("60", city) +
    tlv("62", tlv("05", "***")) +
    "6304";

  return { value: `${body}${formatCrc16(body)}`, errors: {} };
}
