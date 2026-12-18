"use client";

import {
  ChevronDown,
  CircleAlert,
  Eye,
  EyeOff,
  Link as LinkIcon,
  Mail,
  MessageSquare,
  Phone,
  Type,
  Wifi,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  CONTENT_TYPE_LABELS,
  CONTENT_TYPES,
  EMAIL_BODY_MAX_LENGTH,
  SMS_MESSAGE_MAX_LENGTH,
  TEXT_MAX_LENGTH,
  WIFI_SECURITY_OPTIONS,
} from "@/lib/qr/content";
import type {
  ContentFieldErrors,
  ContentForms,
  ContentType,
  FieldKey,
  WifiForm,
  WifiSecurity,
} from "@/lib/qr/types";
import { cn } from "@/lib/utils";
import { cardSurface, controlClass } from "./ui/styles";
import { StepHeader } from "./ui/step-header";

const TYPE_ICONS: Record<ContentType, typeof LinkIcon> = {
  url: LinkIcon,
  text: Type,
  wifi: Wifi,
  email: Mail,
  phone: Phone,
  sms: MessageSquare,
};

export interface ContentFormProps {
  activeType: ContentType;
  forms: ContentForms;
  errors: ContentFieldErrors;
  touched: Partial<Record<FieldKey, boolean>>;
  onTypeChange: (type: ContentType) => void;
  onUpdate: <K extends ContentType>(
    type: K,
    patch: Partial<ContentForms[K]>,
  ) => void;
  onBlurField: (field: FieldKey) => void;
}

function describedBy(id: string, error: string | null, hint: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

interface FieldShellProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FieldShell({ id, label, hint, error, aside, className, children }: FieldShellProps) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium leading-none text-ink">
          {label}
        </label>
        {aside ? (
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
            {aside}
          </span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-snug text-danger"
        >
          <CircleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

interface UrlFieldsProps {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function UrlFields({ value, error, onChange, onBlur }: UrlFieldsProps) {
  const hint = "Sem https://? Nós adicionamos para você.";
  const invalid = Boolean(error);

  return (
    <FieldShell id="url" label="Endereço do link" hint={hint} error={error}>
      <div className="relative">
        <LinkIcon
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
        />
        <input
          id="url"
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="exemplo.com/meu-link"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy("url", error, hint)}
          className={controlClass(invalid, { extra: "pl-10" })}
        />
      </div>
    </FieldShell>
  );
}

interface TextFieldsProps {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function TextFields({ value, error, onChange, onBlur }: TextFieldsProps) {
  const hint = "Aceita acentos, emojis e quebras de linha.";
  const invalid = Boolean(error);

  return (
    <FieldShell
      id="text"
      label="Seu texto"
      hint={hint}
      error={error}
      aside={`${value.length}/${TEXT_MAX_LENGTH}`}
    >
      <textarea
        id="text"
        name="text"
        rows={4}
        maxLength={TEXT_MAX_LENGTH}
        placeholder="Escreva qualquer mensagem..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy("text", error, hint)}
        className={controlClass(invalid, { multiline: true })}
      />
    </FieldShell>
  );
}

interface WifiFieldsProps {
  value: WifiForm;
  ssidError: string | null;
  passwordError: string | null;
  onChange: (patch: Partial<WifiForm>) => void;
  onBlurSsid: () => void;
  onBlurPassword: () => void;
}

function WifiFields({
  value,
  ssidError,
  passwordError,
  onChange,
  onBlurSsid,
  onBlurPassword,
}: WifiFieldsProps) {
  const [showPassword, setShowPassword] = useState(false);
  const hasPassword = value.security !== "nopass";
  const ssidInvalid = Boolean(ssidError);
  const passwordInvalid = Boolean(passwordError);

  return (
    <div>
      <FieldShell id="wifi-ssid" label="Nome da rede (SSID)" error={ssidError}>
        <input
          id="wifi-ssid"
          name="wifi-ssid"
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Minha rede Wi-Fi"
          value={value.ssid}
          onChange={(event) => onChange({ ssid: event.target.value })}
          onBlur={onBlurSsid}
          aria-invalid={ssidInvalid || undefined}
          aria-describedby={ssidError ? "wifi-ssid-error" : undefined}
          className={controlClass(ssidInvalid)}
        />
      </FieldShell>

      <div className={cn("mt-4 grid gap-x-4 gap-y-4", hasPassword && "sm:grid-cols-2")}>
        <FieldShell id="wifi-security" label="Segurança">
          <div className="relative">
            <select
              id="wifi-security"
              name="wifi-security"
              value={value.security}
              onChange={(event) =>
                onChange({ security: event.target.value as WifiSecurity })
              }
              className={controlClass(false, {
                extra: "cursor-pointer appearance-none pr-10",
              })}
            >
              {WIFI_SECURITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/45"
            />
          </div>
        </FieldShell>

        {hasPassword ? (
          <FieldShell id="wifi-password" label="Senha" error={passwordError}>
            <div className="relative">
              <input
                id="wifi-password"
                name="wifi-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Senha da rede"
                value={value.password}
                onChange={(event) => onChange({ password: event.target.value })}
                onBlur={onBlurPassword}
                aria-invalid={passwordInvalid || undefined}
                aria-describedby={passwordError ? "wifi-password-error" : undefined}
                className={controlClass(passwordInvalid, { extra: "pr-11" })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink/45 transition hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          </FieldShell>
        ) : null}
      </div>

      {!hasPassword ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Rede aberta: o QR Code conecta sem pedir senha.
        </p>
      ) : null}

      <label
        htmlFor="wifi-hidden"
        className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink-soft"
      >
        <input
          id="wifi-hidden"
          name="wifi-hidden"
          type="checkbox"
          checked={value.hidden}
          onChange={(event) => onChange({ hidden: event.target.checked })}
          className="size-4 cursor-pointer rounded border-ink/25 accent-ink"
        />
        <span>Rede oculta (não transmite o SSID)</span>
      </label>
    </div>
  );
}

interface EmailFieldsProps {
  value: ContentForms["email"];
  toError: string | null;
  onChange: (patch: Partial<ContentForms["email"]>) => void;
  onBlurTo: () => void;
}

function EmailFields({ value, toError, onChange, onBlurTo }: EmailFieldsProps) {
  const toInvalid = Boolean(toError);

  return (
    <div className="space-y-4">
      <FieldShell id="email-to" label="E-mail de destino" error={toError}>
        <div className="relative">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
          />
          <input
            id="email-to"
            name="email-to"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="contato@exemplo.com"
            value={value.to}
            onChange={(event) => onChange({ to: event.target.value })}
            onBlur={onBlurTo}
            aria-invalid={toInvalid || undefined}
            aria-describedby={toError ? "email-to-error" : undefined}
            className={controlClass(toInvalid, { extra: "pl-10" })}
          />
        </div>
      </FieldShell>

      <FieldShell id="email-subject" label="Assunto (opcional)">
        <input
          id="email-subject"
          name="email-subject"
          type="text"
          placeholder="Sobre o que é a mensagem?"
          value={value.subject}
          onChange={(event) => onChange({ subject: event.target.value })}
          className={controlClass(false)}
        />
      </FieldShell>

      <FieldShell
        id="email-body"
        label="Mensagem (opcional)"
        aside={`${value.body.length}/${EMAIL_BODY_MAX_LENGTH}`}
      >
        <textarea
          id="email-body"
          name="email-body"
          rows={3}
          maxLength={EMAIL_BODY_MAX_LENGTH}
          placeholder="Escreva sua mensagem..."
          value={value.body}
          onChange={(event) => onChange({ body: event.target.value })}
          className={controlClass(false, { multiline: true })}
        />
      </FieldShell>
    </div>
  );
}

interface PhoneFieldsProps {
  value: string;
  error: string | null;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function PhoneFields({ value, error, onChange, onBlur }: PhoneFieldsProps) {
  const hint = "Ao escanear, o celular abre o discador com o número pronto.";
  const invalid = Boolean(error);

  return (
    <FieldShell id="phone-number" label="Número de telefone" hint={hint} error={error}>
      <div className="relative">
        <Phone
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
        />
        <input
          id="phone-number"
          name="phone-number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+55 11 99999-9999"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy("phone-number", error, hint)}
          className={controlClass(invalid, { extra: "pl-10" })}
        />
      </div>
    </FieldShell>
  );
}

interface SmsFieldsProps {
  value: ContentForms["sms"];
  numberError: string | null;
  onChange: (patch: Partial<ContentForms["sms"]>) => void;
  onBlurNumber: () => void;
}

function SmsFields({ value, numberError, onChange, onBlurNumber }: SmsFieldsProps) {
  const numberInvalid = Boolean(numberError);

  return (
    <div className="space-y-4">
      <FieldShell id="sms-number" label="Número do destinatário" error={numberError}>
        <div className="relative">
          <Phone
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
          />
          <input
            id="sms-number"
            name="sms-number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+55 11 99999-9999"
            value={value.number}
            onChange={(event) => onChange({ number: event.target.value })}
            onBlur={onBlurNumber}
            aria-invalid={numberInvalid || undefined}
            aria-describedby={numberError ? "sms-number-error" : undefined}
            className={controlClass(numberInvalid, { extra: "pl-10" })}
          />
        </div>
      </FieldShell>

      <FieldShell
        id="sms-message"
        label="Mensagem (opcional)"
        aside={`${value.message.length}/${SMS_MESSAGE_MAX_LENGTH}`}
      >
        <textarea
          id="sms-message"
          name="sms-message"
          rows={3}
          maxLength={SMS_MESSAGE_MAX_LENGTH}
          placeholder="Escreva a mensagem..."
          value={value.message}
          onChange={(event) => onChange({ message: event.target.value })}
          className={controlClass(false, { multiline: true })}
        />
      </FieldShell>
    </div>
  );
}

export function ContentForm({
  activeType,
  forms,
  errors,
  touched,
  onTypeChange,
  onUpdate,
  onBlurField,
}: ContentFormProps) {
  const errorFor = (field: FieldKey): string | null =>
    touched[field] ? (errors[field] ?? null) : null;

  return (
    <section aria-label="Conteúdo do QR Code" className={cardSurface}>
      <StepHeader
        step="01"
        title="Conteúdo"
        description="Escolha o tipo e preencha os dados que vão virar QR Code."
        icon={<Type className="size-5" strokeWidth={1.8} />}
      />

      <fieldset>
        <legend className="sr-only">Tipo de conteúdo</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {CONTENT_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            const active = activeType === type;

            return (
              <label
                key={type}
                className={cn(
                  "group relative flex cursor-pointer select-none flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-medium transition-all duration-200 has-focus-visible:ring-2 hasfocus-visible:ring-ink has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card",
                  active
                    ? "border-ink bg-ink text-white shadow-[0_12px_24px_-14px_rgba(14,17,22,0.75)]"
                    : "border-ink/10 bg-white/60 text-ink-soft hover:-translate-y-0.5 hover:border-ink/25 hover:bg-white hover:text-ink",
                )}
              >
                <input
                  type="radio"
                  name="content-type"
                  value={type}
                  checked={active}
                  onChange={() => onTypeChange(type)}
                  className="sr-only"
                />
                <Icon
                  aria-hidden="true"
                  strokeWidth={2}
                  className={cn(
                    "size-4.5 transition-colors",
                    active ? "text-lime" : "text-ink-soft/75 group-hover:text-ink",
                  )}
                />
                <span className="leading-none">{CONTENT_TYPE_LABELS[type]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div key={activeType} className="animate-[form-in_0.28s_cubic-bezier(0.22,1,0.36,1)_both] pt-6">
        {activeType === "url" ? (
          <UrlFields
            value={forms.url.url}
            error={errorFor("url")}
            onChange={(url) => onUpdate("url", { url })}
            onBlur={() => onBlurField("url")}
          />
        ) : null}

        {activeType === "text" ? (
          <TextFields
            value={forms.text.text}
            error={errorFor("text")}
            onChange={(text) => onUpdate("text", { text })}
            onBlur={() => onBlurField("text")}
          />
        ) : null}

        {activeType === "wifi" ? (
          <WifiFields
            value={forms.wifi}
            ssidError={errorFor("wifiSsid")}
            passwordError={errorFor("wifiPassword")}
            onChange={(patch) => onUpdate("wifi", patch)}
            onBlurSsid={() => onBlurField("wifiSsid")}
            onBlurPassword={() => onBlurField("wifiPassword")}
          />
        ) : null}

        {activeType === "email" ? (
          <EmailFields
            value={forms.email}
            toError={errorFor("emailTo")}
            onChange={(patch) => onUpdate("email", patch)}
            onBlurTo={() => onBlurField("emailTo")}
          />
        ) : null}

        {activeType === "phone" ? (
          <PhoneFields
            value={forms.phone.number}
            error={errorFor("phoneNumber")}
            onChange={(number) => onUpdate("phone", { number })}
            onBlur={() => onBlurField("phoneNumber")}
          />
        ) : null}

        {activeType === "sms" ? (
          <SmsFields
            value={forms.sms}
            numberError={errorFor("smsNumber")}
            onChange={(patch) => onUpdate("sms", patch)}
            onBlurNumber={() => onBlurField("smsNumber")}
          />
        ) : null}
      </div>
    </section>
  );
}
