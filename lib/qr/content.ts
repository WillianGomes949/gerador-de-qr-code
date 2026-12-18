import { buildPixPayload } from "./pix";
import type {
  ContentFieldErrors,
  ContentForms,
  ContentType,
  FieldKey,
  PayloadResult,
  WifiSecurity,
} from "./types";

export const CONTENT_TYPES: readonly ContentType[] = [
  "url",
  "text",
  "wifi",
  "pix",
  "email",
  "phone",
  "sms",
  "whatsapp",
];

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  url: "Link",
  text: "Texto",
  wifi: "Wi-Fi",
  pix: "PIX",
  email: "E-mail",
  phone: "Telefone",
  sms: "SMS",
  whatsapp: "WhatsApp",
};

export const TEXT_MAX_LENGTH = 2500;
export const EMAIL_BODY_MAX_LENGTH = 1500;
export const SMS_MESSAGE_MAX_LENGTH = 480;
export const WHATSAPP_MESSAGE_MAX_LENGTH = 500;

export const INITIAL_FORMS: ContentForms = {
  url: { url: "" },
  text: { text: "" },
  wifi: { ssid: "", password: "", security: "WPA", hidden: false },
  pix: { key: "", name: "", city: "", amount: "", description: "" },
  email: { to: "", subject: "", body: "" },
  phone: { number: "" },
  sms: { number: "", message: "" },
  whatsapp: { number: "", message: "" },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_RE = /^[+\d\s().-]+$/;
const PHONE_COMPACT_RE = /^\+?\d{3,15}$/;
const SCHEME_WITH_SLASHES_RE = /^([a-z][a-z0-9+.-]*):\/\//i;
const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const HOST_WITH_PORT_RE = /^[^/:]+:\d+([/?#]|$)/;
const IPV4_RE = /^\d{1,3}(\.\d{1,3}){3}$/;

/** Escapa os caracteres reservados do formato WIFI: do ZXing. */
export function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,":])/g, "\\$1");
}

export function normalizeUrl(
  raw: string,
): { value: string | null; error?: string } {
  const trimmed = raw.trim();

  if (!trimmed) return { value: null, error: "Informe um link." };
  if (/\s/.test(trimmed)) {
    return { value: null, error: "O link não pode conter espaços." };
  }

  let candidate: string;

  if (SCHEME_WITH_SLASHES_RE.test(trimmed)) {
    const scheme = trimmed.slice(0, trimmed.indexOf(":")).toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return {
        value: null,
        error: "Use um link que comece com http:// ou https://.",
      };
    }
    candidate = trimmed;
  } else if (SCHEME_RE.test(trimmed) && !HOST_WITH_PORT_RE.test(trimmed)) {
    return {
      value: null,
      error: "Use um link que comece com http:// ou https://.",
    };
  } else {
    const useHttp =
      /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#]|$)/i.test(trimmed);
    candidate = `${useHttp ? "http" : "https"}://${trimmed}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      value: null,
      error: "Digite um endereço válido, como exemplo.com.",
    };
  }

  const host = parsed.hostname;
  const isLocalhost = host === "localhost" || host.endsWith(".localhost");
  const isIpv4 = IPV4_RE.test(host);
  const isIpv6 = host.startsWith("[") && host.endsWith("]");

  if (!host || (!host.includes(".") && !isLocalhost && !isIpv4 && !isIpv6)) {
    return {
      value: null,
      error: "Digite um endereço válido, como exemplo.com.",
    };
  }

  return { value: parsed.href };
}

function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();

  if (!trimmed || !PHONE_CHARS_RE.test(trimmed)) return null;

  const compact = trimmed.replace(/[\s().-]/g, "");
  if (!PHONE_COMPACT_RE.test(compact)) return null;

  return compact;
}

function errorMessage(errors: ContentFieldErrors, field: FieldKey): string | null {
  return errors[field] ?? null;
}

function buildUrl(raw: string): PayloadResult {
  const result = normalizeUrl(raw);
  if (!result.value) return { value: null, errors: { url: result.error } };
  return { value: result.value, errors: {} };
}

function buildText(raw: string): PayloadResult {
  if (raw.trim().length === 0) {
    return { value: null, errors: { text: "Digite um texto." } };
  }
  return { value: raw, errors: {} };
}

function buildWifi(forms: ContentForms["wifi"]): PayloadResult {
  const errors: ContentFieldErrors = {};
  const { ssid, password, security, hidden } = forms;
  const hasPassword = security !== "nopass";

  if (ssid.trim().length === 0) {
    errors.wifiSsid = "Informe o nome da rede (SSID).";
  }
  if (hasPassword && password.length === 0) {
    errors.wifiPassword = "Informe a senha da rede.";
  }

  if (Object.keys(errors).length > 0) return { value: null, errors };

  let payload = `WIFI:T:${security};S:${escapeWifiValue(ssid)};`;
  if (hasPassword) payload += `P:${escapeWifiValue(password)};`;
  if (hidden) payload += "H:true;";
  payload += ";";

  return { value: payload, errors: {} };
}

function buildEmail(forms: ContentForms["email"]): PayloadResult {
  const to = forms.to.trim();

  if (!to) {
    return { value: null, errors: { emailTo: "Informe o e-mail de destino." } };
  }
  if (!EMAIL_RE.test(to)) {
    return { value: null, errors: { emailTo: "Digite um e-mail válido." } };
  }

  const params: string[] = [];
  if (forms.subject.trim().length > 0) {
    params.push(`subject=${encodeURIComponent(forms.subject)}`);
  }
  if (forms.body.trim().length > 0) {
    params.push(`body=${encodeURIComponent(forms.body)}`);
  }

  const query = params.length > 0 ? `?${params.join("&")}` : "";
  return { value: `mailto:${to}${query}`, errors: {} };
}

function buildPhone(forms: ContentForms["phone"]): PayloadResult {
  const raw = forms.number.trim();

  if (!raw) {
    return { value: null, errors: { phoneNumber: "Informe um número de telefone." } };
  }

  const normalized = normalizePhone(raw);
  if (!normalized) {
    return {
      value: null,
      errors: {
        phoneNumber: "Digite um número válido. Ex.: +55 11 99999-9999.",
      },
    };
  }

  return { value: `tel:${normalized}`, errors: {} };
}

function buildSms(forms: ContentForms["sms"]): PayloadResult {
  const raw = forms.number.trim();

  if (!raw) {
    return { value: null, errors: { smsNumber: "Informe o número do destinatário." } };
  }

  const normalized = normalizePhone(raw);
  if (!normalized) {
    return {
      value: null,
      errors: {
        smsNumber: "Digite um número válido. Ex.: +55 11 99999-9999.",
      },
    };
  }

  return { value: `SMSTO:${normalized}:${forms.message}`, errors: {} };
}

function normalizeWhatsappNumber(raw: string): string | null {
  const trimmed = raw.trim();

  if (!trimmed || !PHONE_CHARS_RE.test(trimmed)) return null;

  const digits = trimmed.replace(/\D/g, "");
  if (!/^\d{8,15}$/.test(digits)) return null;

  return digits;
}

/**
 * Monta o link oficial de conversa do WhatsApp. O número precisa ter DDI
 * (somente dígitos) e a mensagem é opcional.
 */
function buildWhatsapp(forms: ContentForms["whatsapp"]): PayloadResult {
  const raw = forms.number.trim();

  if (!raw) {
    return {
      value: null,
      errors: { whatsappNumber: "Informe o número do WhatsApp." },
    };
  }

  const digits = normalizeWhatsappNumber(raw);
  if (!digits) {
    return {
      value: null,
      errors: {
        whatsappNumber:
          "Digite um número válido com DDI (país). Ex.: +55 85 98666-7394.",
      },
    };
  }

  const message = forms.message.trim();
  const textParam = message ? `=${encodeURIComponent(message)}` : "";

  return {
    value: `https://api.whatsapp.com/send/?phone=${digits}&text${textParam}&type=phone_number&app_absent=0`,
    errors: {},
  };
}

/** Constrói o payload do tipo ativo e devolve erros por campo, sem lançar exceções. */
export function buildPayload(
  type: ContentType,
  forms: ContentForms,
): PayloadResult {
  switch (type) {
    case "url":
      return buildUrl(forms.url.url);
    case "text":
      return buildText(forms.text.text);
    case "wifi":
      return buildWifi(forms.wifi);
    case "pix":
      return buildPixPayload(forms.pix);
    case "email":
      return buildEmail(forms.email);
    case "phone":
      return buildPhone(forms.phone);
    case "sms":
      return buildSms(forms.sms);
    case "whatsapp":
      return buildWhatsapp(forms.whatsapp);
  }
}

export function getFieldError(
  errors: ContentFieldErrors,
  field: FieldKey,
): string | null {
  return errorMessage(errors, field);
}

export const WIFI_SECURITY_OPTIONS: ReadonlyArray<{
  value: WifiSecurity;
  label: string;
}> = [
  { value: "WPA", label: "WPA / WPA2 / WPA3" },
  { value: "WEP", label: "WEP" },
  { value: "nopass", label: "Rede aberta (sem senha)" },
];
