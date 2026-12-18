export type ContentType =
  | "url"
  | "text"
  | "wifi"
  | "pix"
  | "email"
  | "phone"
  | "sms"
  | "whatsapp";

export type WifiSecurity = "WPA" | "WEP" | "nopass";

export interface WifiForm {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}

export interface EmailForm {
  to: string;
  subject: string;
  body: string;
}

export interface SmsForm {
  number: string;
  message: string;
}

export interface WhatsappForm {
  number: string;
  message: string;
}

export interface PixForm {
  key: string;
  name: string;
  city: string;
  amount: string;
  description: string;
}

export interface ContentForms {
  url: { url: string };
  text: { text: string };
  wifi: WifiForm;
  pix: PixForm;
  email: EmailForm;
  phone: { number: string };
  sms: SmsForm;
  whatsapp: WhatsappForm;
}

/** Field keys used for blur tracking and inline error mapping. */
export type FieldKey =
  | "url"
  | "text"
  | "wifiSsid"
  | "wifiPassword"
  | "emailTo"
  | "phoneNumber"
  | "smsNumber"
  | "whatsappNumber"
  | "pixKey"
  | "pixName"
  | "pixCity"
  | "pixAmount"
  | "pixDescription";

export type ContentFieldErrors = Partial<Record<FieldKey, string>>;

export interface PayloadResult {
  /** Payload final pronto para virar QR Code, ou null se houver erro. */
  value: string | null;
  errors: ContentFieldErrors;
}

export type DotStyle = "square" | "rounded" | "dots" | "extra-rounded";
export type CornerStyle = "square" | "rounded" | "dots";
export type ErrorCorrection = "L" | "M" | "Q" | "H";
export type ExportFormat = "png" | "svg";
export type ExportSize = 512 | 1024 | 2048;

export interface DesignState {
  fg: string;
  bg: string;
  dotStyle: DotStyle;
  cornerStyle: CornerStyle;
  ecc: ErrorCorrection;
}

export interface PreparedLogo {
  /** Identificador único para invalidar prévia/exportação ao trocar o arquivo. */
  id: string;
  dataUrl: string;
  name: string;
  width: number;
  height: number;
}
