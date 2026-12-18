import { describe, expect, it } from "vitest";
import {
  QUIET_ZONE_MODULES,
  QrCapacityError,
  computeMargin,
  describeQrError,
  detectQrMode,
  getQrModuleCount,
  toQrByteString,
  utf8ByteLength,
} from "./code";

describe("toQrByteString", () => {
  it("converte cada byte UTF-8 em um caractere de código 0–255", () => {
    const result = toQrByteString("Ação 🚀");
    const codes = Array.from(result, (char) => char.charCodeAt(0));

    expect(codes.every((code) => code <= 0xff)).toBe(true);
    expect(codes).toEqual(Array.from(new TextEncoder().encode("Ação 🚀")));
    expect(result.length).toBe(utf8ByteLength("Ação 🚀"));
  });

  it("funciona com textos longos (mais de um bloco)", () => {
    const text = "é".repeat(20000);
    const result = toQrByteString(text);
    expect(result.length).toBe(40000);
    expect(result.charCodeAt(0)).toBe(0xc3);
    expect(result.charCodeAt(1)).toBe(0xa9);
  });
});

describe("detectQrMode", () => {
  it("classifica números, alfanuméricos e bytes como a biblioteca", () => {
    expect(detectQrMode("123456")).toBe("Numeric");
    expect(detectQrMode("ABC-123 $%*+./:")).toBe("Alphanumeric");
    expect(detectQrMode("abc")).toBe("Byte");
    expect(detectQrMode("https://exemplo.com")).toBe("Byte");
    expect(detectQrMode("")).toBe("Numeric");
    expect(detectQrMode(toQrByteString("Ação"))).toBe("Byte");
  });
});

describe("getQrModuleCount", () => {
  it("retorna múltiplos de 4 mais 21", () => {
    for (const ecc of ["L", "M", "Q", "H"] as const) {
      const count = getQrModuleCount("https://exemplo.com", ecc);
      expect(count).toBeGreaterThanOrEqual(21);
      expect((count - 21) % 4).toBe(0);
    }
  });

  it("cresce conforme o conteúdo aumenta", () => {
    const small = getQrModuleCount("oi", "M");
    const large = getQrModuleCount("a".repeat(400), "M");
    expect(large).toBeGreaterThan(small);
  });

  it("lança QrCapacityError quando o conteúdo não cabe", () => {
    expect(() => getQrModuleCount("a".repeat(3000), "H")).toThrow(QrCapacityError);
    expect(() =>
      getQrModuleCount(toQrByteString("🚀".repeat(500)), "Q"),
    ).toThrow(QrCapacityError);
  });
});

describe("computeMargin", () => {
  it("garante zona de silêncio de pelo menos 4 módulos", () => {
    const cases: Array<[number, number]> = [
      [512, 21],
      [1024, 25],
      [1024, 57],
      [2048, 177],
      [333, 33],
    ];

    for (const [size, moduleCount] of cases) {
      const margin = computeMargin(size, moduleCount);
      const moduleSize = Math.floor((size - 2 * margin) / moduleCount);
      const outerMargin = (size - moduleSize * moduleCount) / 2;

      expect(margin).toBeGreaterThan(0);
      expect(moduleSize).toBeGreaterThan(0);
      expect(outerMargin).toBeGreaterThanOrEqual(QUIET_ZONE_MODULES * moduleSize);
    }
  });

  it("diminui conforme a quantidade de módulos cresce", () => {
    expect(computeMargin(1024, 177)).toBeLessThan(computeMargin(1024, 21));
  });

  it("valida entradas", () => {
    expect(() => computeMargin(0, 21)).toThrow(RangeError);
    expect(() => computeMargin(512, 0)).toThrow(RangeError);
    expect(() => computeMargin(512, 21, -1)).toThrow(RangeError);
  });
});

describe("describeQrError", () => {
  it("dá orientação específica para excesso de conteúdo", () => {
    expect(
      describeQrError(new QrCapacityError("Q"), { ecc: "Q", hasLogo: false }),
    ).toMatch(/correção Q/);
    expect(
      describeQrError(new QrCapacityError("H"), { ecc: "H", hasLogo: true }),
    ).toMatch(/logotipo/);
  });

  it("usa a mensagem padrão para erros desconhecidos", () => {
    expect(describeQrError(new Error("boom"), { ecc: "L", hasLogo: false })).toBe(
      "Não foi possível gerar o QR Code. Revise o conteúdo e tente novamente.",
    );
    expect(
      describeQrError(new Error("boom"), { ecc: "L", hasLogo: false }, "Falhou."),
    ).toBe("Falhou.");
  });
});
