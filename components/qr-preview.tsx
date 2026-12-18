"use client";

import {
  CircleAlert,
  Download,
  LoaderCircle,
  QrCode,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CONTENT_TYPE_LABELS } from "@/lib/qr/content";
import { describeQrError } from "@/lib/qr/code";
import {
  EXPORT_SIZES,
  buildFileName,
  renderQrBlob,
  triggerDownload,
} from "@/lib/qr/export";
import {
  PREVIEW_SIZE,
  SVG_EXPORT_SIZE,
  buildQrOptions,
  getEffectiveEcc,
} from "@/lib/qr/style";
import type {
  ContentType,
  DesignState,
  ExportFormat,
  ExportSize,
  PreparedLogo,
} from "@/lib/qr/types";
import { cn } from "@/lib/utils";
import { cardSurface } from "./ui/styles";

export interface QrPreviewProps {
  data: string | null;
  capacityError: string | null;
  contentType: ContentType;
  design: DesignState;
  logo: PreparedLogo | null;
  exportSize: ExportSize;
  onExportSizeChange: (size: ExportSize) => void;
}

interface RenderedPreview {
  key: string;
  error: string | null;
}

export function QrPreview({
  data,
  capacityError,
  contentType,
  design,
  logo,
  exportSize,
  onExportSizeChange,
}: QrPreviewProps) {
  const deferredData = useDeferredValue(data);
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState<RenderedPreview | null>(null);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [exportError, setExportError] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const logoId = logo?.id ?? "sem-logo";

  const renderKey = useMemo(() => {
    if (!deferredData) return null;
    return JSON.stringify([
      deferredData,
      design.fg,
      design.bg,
      design.dotStyle,
      design.cornerStyle,
      design.ecc,
      logoId,
    ]);
  }, [
    deferredData,
    design.fg,
    design.bg,
    design.dotStyle,
    design.cornerStyle,
    design.ecc,
    logoId,
  ]);

  const exportKey = useMemo(
    () =>
      JSON.stringify([
        data,
        design.fg,
        design.bg,
        design.dotStyle,
        design.cornerStyle,
        design.ecc,
        logoId,
        exportSize,
      ]),
    [
      data,
      design.fg,
      design.bg,
      design.dotStyle,
      design.cornerStyle,
      design.ecc,
      logoId,
      exportSize,
    ],
  );

  useEffect(() => {
    if (!renderKey || deferredData === null) return;

    let cancelled = false;

    async function renderPreview() {
      try {
        const { default: QRCodeStyling } = await import("qr-code-styling");
        const qr = new QRCodeStyling(
          buildQrOptions({
            data: deferredData as string,
            design,
            logo,
            size: PREVIEW_SIZE,
          }),
        );

        // getRawData aguarda o desenho do canvas; só então trocamos a prévia.
        const blob = await qr.getRawData("png");
        if (!blob) throw new Error("A biblioteca não retornou a prévia.");
        if (cancelled) return;

        const target = containerRef.current;
        if (!target) return;

        target.replaceChildren();
        qr.append(target);
        setRendered({ key: renderKey as string, error: null });
      } catch (error) {
        if (cancelled) return;
        setRendered({
          key: renderKey as string,
          error: describeQrError(error, {
            ecc: getEffectiveEcc(design, logo),
            hasLogo: Boolean(logo),
          }),
        });
      }
    }

    void renderPreview();

    return () => {
      cancelled = true;
    };
  }, [renderKey, deferredData, design, logo]);

  const hasData = data !== null;
  const currentError =
    renderKey && rendered?.key === renderKey ? rendered.error : null;
  const errorMessage = capacityError ?? (hasData ? currentError : null);
  const isReady = Boolean(
    hasData &&
      renderKey &&
      rendered?.key === renderKey &&
      !rendered.error,
  );
  const isPending = hasData && !isReady && !errorMessage;
  const stale = hasData && deferredData !== data;
  const canDownload = hasData && exporting === null;
  const visibleExportError =
    exportError?.key === exportKey ? exportError.message : null;

  async function handleDownload(format: ExportFormat) {
    if (!data || exporting) return;

    const requestKey = exportKey;
    setExporting(format);
    setExportError(null);

    try {
      const blob = await renderQrBlob({
        data,
        design,
        logo,
        size: format === "png" ? exportSize : SVG_EXPORT_SIZE,
        format,
      });
      triggerDownload(blob, buildFileName(contentType, format));
      setAnnouncement(`Arquivo ${format.toUpperCase()} gerado e baixado.`);
    } catch (error) {
      setExportError({
        key: requestKey,
        message: describeQrError(
          error,
          { ecc: getEffectiveEcc(design, logo), hasLogo: Boolean(logo) },
          "Não foi possível baixar o arquivo. Tente novamente.",
        ),
      });
    } finally {
      setExporting(null);
    }
  }

  const previewLabel = `Prévia do QR Code de ${CONTENT_TYPE_LABELS[
    contentType
  ].toLowerCase()}`;

  return (
    <section aria-label="Prévia e download do QR Code" className={cardSurface}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              "size-2.5 rounded-full transition-colors",
              isReady ? "bg-ink" : "bg-ink/20",
              (isPending || stale) && "animate-pulse",
            )}
          />
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-soft">
            Prévia ao vivo
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 text-xs font-medium text-ink-soft">
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              isReady ? "bg-success" : "bg-ink/20",
            )}
          />
          {CONTENT_TYPE_LABELS[contentType]}
        </span>
      </div>

      <div
        aria-busy={isPending || stale || undefined}
        className="relative overflow-hidden rounded-[26px] border border-ink/8 bg-[#eae5d9] p-4 sm:p-6"
      >
        <div
          aria-hidden="true"
          className="dot-grid-soft pointer-events-none absolute inset-0 opacity-70"
        />

        <div className="relative mx-auto w-full max-w-81.5">
          <div
            className={cn(
              "relative rounded-[26px] bg-white p-2 shadow-[0_34px_60px_-32px_rgba(14,17,22,0.55),0_2px_0_rgba(14,17,22,0.05)] ring-1 ring-ink/6 transition-opacity duration-200",
              isReady && !stale ? "opacity-100" : "opacity-0",
            )}
          >
            <div
              ref={containerRef}
              role={isReady ? "img" : undefined}
              aria-label={isReady ? previewLabel : undefined}
              aria-hidden={!isReady || undefined}
              className="aspect-square w-full overflow-hidden rounded-[20px] [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full"
            />
          </div>

          {!isReady ? (
            <div
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center rounded-[26px] border p-6 text-center",
                errorMessage
                  ? "border-danger/25 bg-[#fffaf7]"
                  : "border-dashed border-ink/15 bg-white/55 backdrop-blur-[2px]",
              )}
            >
              {errorMessage ? (
                <>
                  <span className="grid size-12 place-items-center rounded-2xl bg-danger/8 text-danger">
                    <TriangleAlert aria-hidden="true" className="size-5" />
                  </span>
                  <p role="alert" className="mt-4 text-sm font-semibold tracking-[-0.01em] text-ink">
                    Não foi possível gerar o QR Code
                  </p>
                  <p className="mt-1.5 max-w-65 text-xs leading-relaxed text-ink-soft">
                    {errorMessage}
                  </p>
                </>
              ) : isPending ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-7 animate-spin text-ink/50"
                  />
                  <p role="status" className="mt-3 text-sm font-medium text-ink-soft">
                    Preparando prévia...
                  </p>
                </>
              ) : (
                <>
                  <span
                    aria-hidden="true"
                    className="grid size-16 place-items-center rounded-2xl bg-white text-ink/20 ring-1 ring-ink/10"
                  >
                    <QrCode className="size-9" strokeWidth={1.5} />
                  </span>
                  <p className="mt-4 text-sm font-semibold tracking-[-0.01em] text-ink">
                    Seu QR Code aparece aqui
                  </p>
                  <p className="mt-1.5 max-w-57.5 text-xs leading-relaxed text-muted">
                    Escolha um tipo de conteúdo e preencha os campos ao lado para
                    começar.
                  </p>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span id="png-size-label" className="text-xs font-medium text-ink-soft">
            Tamanho do PNG
          </span>
          <div
            role="group"
            aria-labelledby="png-size-label"
            className="inline-flex items-center rounded-full border border-ink/10 bg-white/70 p-1"
          >
            {EXPORT_SIZES.map((size) => {
              const active = exportSize === size;

              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onExportSizeChange(size)}
                  className={cn(
                    "inline-flex h-8 min-w-12 items-center justify-center rounded-full px-3 font-mono text-[11px] font-medium transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                    active
                      ? "bg-ink text-lime shadow-sm"
                      : "text-ink-soft hover:bg-white hover:text-ink",
                  )}
                >
                  {size}
                  <span className="sr-only"> pixels</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => void handleDownload("png")}
            disabled={!canDownload}
            className="col-span-2 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink px-4 text-sm font-semibold text-white shadow-[0_18px_30px_-18px_rgba(14,17,22,0.9)] transition duration-150 hover:bg-ink/90 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-ink/25 disabled:shadow-none disabled:active:scale-100"
          >
            {exporting === "png" ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-lime" />
            ) : (
              <Download aria-hidden="true" className="size-4 text-lime" />
            )}
            {exporting === "png" ? "Gerando..." : "Baixar PNG"}
          </button>
          <button
            type="button"
            onClick={() => void handleDownload("svg")}
            disabled={!canDownload}
            aria-label="Baixar SVG"
            className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-ink/15 bg-white/70 px-3 text-sm font-semibold text-ink transition duration-150 hover:border-ink/30 hover:bg-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
          >
            {exporting === "svg" ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Download aria-hidden="true" className="size-4" />
            )}
            SVG
          </button>
        </div>

        {visibleExportError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2.5 text-xs font-medium leading-snug text-danger"
          >
            <CircleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
            <span>{visibleExportError}</span>
          </p>
        ) : null}

        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
          <ShieldCheck
            aria-hidden="true"
            className="mt-px size-3.5 shrink-0 text-success"
          />
          <span>
            O arquivo é gerado no seu dispositivo. Nada é enviado para servidores.
          </span>
        </p>

        <p className="sr-only" role="status" aria-live="polite">
          {announcement}
        </p>
      </div>
    </section>
  );
}
