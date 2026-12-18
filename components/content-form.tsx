"use client";

import {
  ChevronDown,
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Link as LinkIcon,
  Mail,
  MessageCircle,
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
  WHATSAPP_MESSAGE_MAX_LENGTH,
  WIFI_SECURITY_OPTIONS,
} from "@/lib/qr/content";
import {
  PIX_CITY_MAX_LENGTH,
  PIX_DESCRIPTION_MAX_LENGTH,
  PIX_KEY_LABELS,
  PIX_NAME_MAX_LENGTH,
  getPixDescriptionLimit,
  normalizePixKey,
} from "@/lib/qr/pix";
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
  pix: Landmark,
  email: Mail,
  phone: Phone,
  sms: MessageSquare,
  whatsapp: MessageCircle,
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

interface WhatsappFieldsProps {
  value: ContentForms["whatsapp"];
  numberError: string | null;
  onChange: (patch: Partial<ContentForms["whatsapp"]>) => void;
  onBlurNumber: () => void;
}

function WhatsappFields({
  value,
  numberError,
  onChange,
  onBlurNumber,
}: WhatsappFieldsProps) {
  const numberInvalid = Boolean(numberError);
  const hint =
    "Inclua o código do país (DDI). Ao escanear, o WhatsApp abre a conversa com a mensagem pronta.";

  return (
    <div className="space-y-4">
      <FieldShell
        id="whatsapp-number"
        label="Número do WhatsApp (com DDI)"
        hint={hint}
        error={numberError}
      >
        <div className="relative">
          <Phone
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
          />
          <input
            id="whatsapp-number"
            name="whatsapp-number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+55 85 98666-7394"
            value={value.number}
            onChange={(event) => onChange({ number: event.target.value })}
            onBlur={onBlurNumber}
            aria-invalid={numberInvalid || undefined}
            aria-describedby={describedBy("whatsapp-number", numberError, hint)}
            className={controlClass(numberInvalid, { extra: "pl-10" })}
          />
        </div>
      </FieldShell>

      <FieldShell
        id="whatsapp-message"
        label="Mensagem (opcional)"
        aside={`${value.message.length}/${WHATSAPP_MESSAGE_MAX_LENGTH}`}
      >
        <textarea
          id="whatsapp-message"
          name="whatsapp-message"
          rows={3}
          maxLength={WHATSAPP_MESSAGE_MAX_LENGTH}
          placeholder="Mensagem que já chega escrita no WhatsApp..."
          value={value.message}
          onChange={(event) => onChange({ message: event.target.value })}
          className={controlClass(false, { multiline: true })}
        />
      </FieldShell>
    </div>
  );
}

interface PixFieldsProps {
  value: ContentForms["pix"];
  keyError: string | null;
  nameError: string | null;
  cityError: string | null;
  amountError: string | null;
  descriptionError: string | null;
  onChange: (patch: Partial<ContentForms["pix"]>) => void;
  onBlurKey: () => void;
  onBlurName: () => void;
  onBlurCity: () => void;
  onBlurAmount: () => void;
  onBlurDescription: () => void;
}

function PixFields({
  value,
  keyError,
  nameError,
  cityError,
  amountError,
  descriptionError,
  onChange,
  onBlurKey,
  onBlurName,
  onBlurCity,
  onBlurAmount,
  onBlurDescription,
}: PixFieldsProps) {
  const keyInvalid = Boolean(keyError);
  const nameInvalid = Boolean(nameError);
  const cityInvalid = Boolean(cityError);
  const amountInvalid = Boolean(amountError);
  const descriptionInvalid = Boolean(descriptionError);
  const detectedKey = value.key.trim() ? normalizePixKey(value.key) : null;
  const keyKind =
    detectedKey?.kind && !detectedKey.error
      ? PIX_KEY_LABELS[detectedKey.kind]
      : null;
  const descriptionLimit = getPixDescriptionLimit(value.key);
  const keyHint = "CPF, CNPJ, e-mail, telefone com +55 ou chave aleatória.";
  const amountHint = "Deixe vazio para o pagador digitar o valor no app.";

  return (
    <div className="space-y-4">
      <FieldShell
        id="pix-key"
        label="Chave Pix"
        hint={keyHint}
        error={keyError}
        aside={keyKind ? `Detectada: ${keyKind}` : undefined}
      >
        <div className="relative">
          <KeyRound
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.25 -translate-y-1/2 text-ink/35"
          />
          <input
            id="pix-key"
            name="pix-key"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="exemplo@email.com ou +55 85 98666-7394"
            value={value.key}
            onChange={(event) => onChange({ key: event.target.value })}
            onBlur={onBlurKey}
            aria-invalid={keyInvalid || undefined}
            aria-describedby={describedBy("pix-key", keyError, keyHint)}
            className={controlClass(keyInvalid, { extra: "pl-10" })}
          />
        </div>
      </FieldShell>

      <div className="grid gap-4 sm:grid-cols-2">
        <FieldShell id="pix-name" label="Nome do recebedor" error={nameError}>
          <input
            id="pix-name"
            name="pix-name"
            type="text"
            autoComplete="name"
            maxLength={PIX_NAME_MAX_LENGTH}
            placeholder="Seu nome ou empresa"
            value={value.name}
            onChange={(event) => onChange({ name: event.target.value })}
            onBlur={onBlurName}
            aria-invalid={nameInvalid || undefined}
            aria-describedby={nameError ? "pix-name-error" : undefined}
            className={controlClass(nameInvalid)}
          />
        </FieldShell>

        <FieldShell id="pix-city" label="Cidade" error={cityError}>
          <input
            id="pix-city"
            name="pix-city"
            type="text"
            autoComplete="address-level2"
            maxLength={PIX_CITY_MAX_LENGTH}
            placeholder="Sua cidade"
            value={value.city}
            onChange={(event) => onChange({ city: event.target.value })}
            onBlur={onBlurCity}
            aria-invalid={cityInvalid || undefined}
            aria-describedby={cityError ? "pix-city-error" : undefined}
            className={controlClass(cityInvalid)}
          />
        </FieldShell>
      </div>

      <p className="text-xs leading-relaxed text-muted">
        Nome e cidade são gravados em maiúsculas e sem acentos, como os apps de
        banco esperam.
      </p>

      <FieldShell
        id="pix-amount"
        label="Valor (opcional)"
        hint={amountHint}
        error={amountError}
      >
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-medium text-ink/45"
          >
            R$
          </span>
          <input
            id="pix-amount"
            name="pix-amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={value.amount}
            onChange={(event) => onChange({ amount: event.target.value })}
            onBlur={onBlurAmount}
            aria-invalid={amountInvalid || undefined}
            aria-describedby={describedBy("pix-amount", amountError, amountHint)}
            className={controlClass(amountInvalid, { extra: "pl-10" })}
          />
        </div>
      </FieldShell>

      <FieldShell
        id="pix-description"
        label="Descrição (opcional)"
        hint={`Aparece para quem paga. Máximo de ${PIX_DESCRIPTION_MAX_LENGTH} caracteres; com chaves longas, o limite diminui.`}
        error={descriptionError}
        aside={`${value.description.length}/${descriptionLimit}`}
      >
        <textarea
          id="pix-description"
          name="pix-description"
          rows={2}
          maxLength={PIX_DESCRIPTION_MAX_LENGTH}
          placeholder="Ex.: Pedido 42, mensalidade, doação..."
          value={value.description}
          onChange={(event) => onChange({ description: event.target.value })}
          onBlur={onBlurDescription}
          aria-invalid={descriptionInvalid || undefined}
          aria-describedby={describedBy(
            "pix-description",
            descriptionError,
            "hint",
          )}
          className={controlClass(descriptionInvalid, { multiline: true })}
        />
      </FieldShell>

      <p className="rounded-xl border border-ink/10 bg-lime/15 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
        <strong className="font-semibold text-ink">
          QR Pix estático e reutilizável.
        </strong>{" "}
        A chave fica visível para quem escanear e o pagamento não é confirmado
        aqui. Para cobrança com valor travado e confirmação, use a API Pix do seu
        banco ou PSP.
      </p>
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
        <div className="grid grid-cols-4 gap-2">
          {CONTENT_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            const active = activeType === type;

            return (
              <label
                key={type}
                className={cn(
                  "group relative flex cursor-pointer select-none flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-xs font-medium transition-all duration-200 has-focus-visible:ring-2 has-focus-visible:ring-ink has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card",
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

        {activeType === "pix" ? (
          <PixFields
            value={forms.pix}
            keyError={errorFor("pixKey")}
            nameError={errorFor("pixName")}
            cityError={errorFor("pixCity")}
            amountError={errorFor("pixAmount")}
            descriptionError={errorFor("pixDescription")}
            onChange={(patch) => onUpdate("pix", patch)}
            onBlurKey={() => onBlurField("pixKey")}
            onBlurName={() => onBlurField("pixName")}
            onBlurCity={() => onBlurField("pixCity")}
            onBlurAmount={() => onBlurField("pixAmount")}
            onBlurDescription={() => onBlurField("pixDescription")}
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

        {activeType === "whatsapp" ? (
          <WhatsappFields
            value={forms.whatsapp}
            numberError={errorFor("whatsappNumber")}
            onChange={(patch) => onUpdate("whatsapp", patch)}
            onBlurNumber={() => onBlurField("whatsappNumber")}
          />
        ) : null}
      </div>
    </section>
  );
}
