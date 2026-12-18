"use client";

import { useEffect, useMemo, useState } from "react";
import { INITIAL_FORMS, buildPayload } from "@/lib/qr/content";
import {
  describeQrError,
  getQrModuleCount,
  toQrByteString,
} from "@/lib/qr/code";
import { DEFAULT_DESIGN, getEffectiveEcc } from "@/lib/qr/style";
import type {
  ContentForms,
  ContentType,
  DesignState,
  ExportSize,
  FieldKey,
  PreparedLogo,
} from "@/lib/qr/types";
import { ContentForm } from "./content-form";
import { DesignControls } from "./design-controls";
import { QrPreview } from "./qr-preview";

export function QrGenerator() {
  const [activeType, setActiveType] = useState<ContentType>("url");
  const [forms, setForms] = useState<ContentForms>(INITIAL_FORMS);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [design, setDesign] = useState<DesignState>(DEFAULT_DESIGN);
  const [logo, setLogo] = useState<PreparedLogo | null>(null);
  const [exportSize, setExportSize] = useState<ExportSize>(1024);

  // Sinaliza que o app hidratou (usado pelos testes E2E e fácil de inspecionar).
  useEffect(() => {
    document.documentElement.dataset.qrStudio = "pronto";
  }, []);

  const effectiveEcc = getEffectiveEcc(design, logo);
  const payload = useMemo(() => buildPayload(activeType, forms), [activeType, forms]);

  const capacity = useMemo(() => {
    if (!payload.value) return { error: null as string | null, moduleCount: null as number | null };

    try {
      const byteString = toQrByteString(payload.value);
      const moduleCount = getQrModuleCount(byteString, effectiveEcc);
      return { error: null, moduleCount };
    } catch (error) {
      return {
        error: describeQrError(error, { ecc: effectiveEcc, hasLogo: Boolean(logo) }),
        moduleCount: null,
      };
    }
  }, [payload.value, effectiveEcc, logo]);

  const data = capacity.error ? null : payload.value;

  function handleTypeChange(type: ContentType) {
    setActiveType(type);
    setTouched({});
  }

  function handleUpdate<K extends ContentType>(type: K, patch: Partial<ContentForms[K]>) {
    setForms((current) => ({
      ...current,
      [type]: { ...current[type], ...patch },
    }));
  }

  function handleBlurField(field: FieldKey) {
    setTouched((current) => (current[field] ? current : { ...current, [field]: true }));
  }

  function handleDesignChange(patch: Partial<DesignState>) {
    setDesign((current) => ({ ...current, ...patch }));
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="order-1 min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-1">
        <ContentForm
          activeType={activeType}
          forms={forms}
          errors={payload.errors}
          touched={touched}
          onTypeChange={handleTypeChange}
          onUpdate={handleUpdate}
          onBlurField={handleBlurField}
        />
      </div>

      <div className="order-2 min-w-0 lg:sticky lg:top-6 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start">
        <QrPreview
          data={data}
          capacityError={capacity.error}
          contentType={activeType}
          design={design}
          logo={logo}
          exportSize={exportSize}
          onExportSizeChange={setExportSize}
        />
      </div>

      <div className="order-3 min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-2">
        <DesignControls
          design={design}
          effectiveEcc={effectiveEcc}
          onDesignChange={handleDesignChange}
          logo={logo}
          onLogoChange={setLogo}
        />
      </div>
    </div>
  );
}
