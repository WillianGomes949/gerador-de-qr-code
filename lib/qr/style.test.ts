import { describe, expect, it } from "vitest";
import { QUIET_ZONE_MODULES, computeMargin, getQrModuleCount, toQrByteString } from "./code";
import {
  COLOR_PRESETS,
  DEFAULT_DESIGN,
  ERROR_CORRECTION_LEVELS,
  LOGO_IMAGE_SIZE,
  PREVIEW_SIZE,
  buildQrOptions,
  contrastRatio,
  getActivePreset,
  getContrastFeedback,
  getEffectiveEcc,
  normalizeHex,
  relativeLuminance,
} from "./style";
import type { DesignState, PreparedLogo } from "./types";

const LOGO: PreparedLogo = {
  id: "logo-1",
  dataUrl: "data:image/png;base64,AAAA",
  name: "marca.png",
  width: 512,
  height: 512,
};

describe("normalizeHex", () => {
  it("aceita HEX de 3 e 6 dígitos, com ou sem #", () => {
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("abc")).toBe("#AABBCC");
    expect(normalizeHex(" #12ab34 ")).toBe("#12AB34");
  });

  it("rejeita valores inválidos", () => {
    for (const input of ["", "#12", "#12345", "#1234567", "#GGGGGG", "azul"]) {
      expect(normalizeHex(input)).toBeNull();
    }
  });
});

describe("contraste", () => {
  it("preto sobre branco tem razão 21", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
  });

  it("calcula luminância relativa conhecida", () => {
    expect(relativeLuminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(relativeLuminance("#000000")).toBe(0);
    expect(relativeLuminance("#808080")).toBeCloseTo(0.2158, 3);
  });

  it("classifica os níveis de contraste", () => {
    expect(getContrastFeedback("#0E1116", "#FFFFFF").level).toBe("excellent");
    expect(getContrastFeedback("#767676", "#FFFFFF").level).toBe("good");
    expect(getContrastFeedback("#BBBBBB", "#FFFFFF").level).toBe("low");
    expect(getContrastFeedback("#FFFFFF", "#000000").level).toBe("inverted");
  });

  it("formata a razão em pt-BR", () => {
    expect(getContrastFeedback("#000000", "#FFFFFF").title).toBe(
      "Contraste 21,0:1 · excelente",
    );
  });
});

describe("presets", () => {
  it("todos os presets têm bom contraste e não são invertidos", () => {
    for (const preset of COLOR_PRESETS) {
      const feedback = getContrastFeedback(preset.fg, preset.bg);
      expect(["excellent", "good"]).toContain(feedback.level);
      expect(getActivePreset(preset.fg, preset.bg)?.id).toBe(preset.id);
    }
  });

  it("retorna null para cores personalizadas", () => {
    expect(getActivePreset("#123456", "#FEDCBA")).toBeNull();
  });
});

describe("getEffectiveEcc", () => {
  it("força H quando há logotipo e preserva a escolha sem logotipo", () => {
    const design: DesignState = { ...DEFAULT_DESIGN, ecc: "M" };
    expect(getEffectiveEcc(design, null)).toBe("M");
    expect(getEffectiveEcc(design, LOGO)).toBe("H");
  });
});

describe("buildQrOptions", () => {
  const data = "https://exemplo.com/ação?t=🎉";

  it("aplica margem de silêncio, byte string e estilos", () => {
    const size = 1024;
    const design: DesignState = {
      fg: "#0C4A6E",
      bg: "#F0F9FF",
      dotStyle: "dots",
      cornerStyle: "rounded",
      ecc: "M",
    };
    const options = buildQrOptions({ data, design, logo: null, size });
    const byteString = toQrByteString(data);
    const moduleCount = getQrModuleCount(byteString, "M");

    expect(options.width).toBe(size);
    expect(options.height).toBe(size);
    expect(options.data).toBe(byteString);
    expect(options.margin).toBe(computeMargin(size, moduleCount, QUIET_ZONE_MODULES));
    expect(options.qrOptions).toMatchObject({
      typeNumber: 0,
      mode: "Byte",
      errorCorrectionLevel: "M",
    });
    expect(options.dotsOptions).toMatchObject({
      type: "dots",
      color: "#0C4A6E",
      roundSize: false,
    });
    expect(options.cornersSquareOptions).toMatchObject({
      type: "extra-rounded",
      color: "#0C4A6E",
    });
    expect(options.cornersDotOptions).toMatchObject({ type: "dot", color: "#0C4A6E" });
    expect(options.backgroundOptions).toMatchObject({ color: "#F0F9FF" });
    expect(options.image).toBeUndefined();
  });

  it("com logotipo força H e configura a placa branca", () => {
    const options = buildQrOptions({
      data,
      design: { ...DEFAULT_DESIGN, ecc: "L", dotStyle: "square", cornerStyle: "square" },
      logo: LOGO,
      size: PREVIEW_SIZE,
    });

    expect(options.qrOptions?.errorCorrectionLevel).toBe("H");
    expect(options.dotsOptions).toMatchObject({ type: "square" });
    expect(options.cornersSquareOptions).toMatchObject({ type: "square" });
    expect(options.cornersDotOptions).toMatchObject({ type: "square" });
    expect(options.image).toBe(LOGO.dataUrl);
    expect(options.imageOptions).toMatchObject({
      hideBackgroundDots: true,
      imageSize: LOGO_IMAGE_SIZE,
    });
  });

  it("expõe os quatro níveis de correção na UI", () => {
    expect(ERROR_CORRECTION_LEVELS.map((level) => level.id)).toEqual([
      "L",
      "M",
      "Q",
      "H",
    ]);
  });
});
