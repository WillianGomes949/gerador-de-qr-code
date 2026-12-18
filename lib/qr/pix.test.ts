import { describe, expect, it } from "vitest";
import {
  buildPixPayload,
  crc16CcittFalse,
  formatCrc16,
  getPixDescriptionLimit,
  normalizePixKey,
  parsePixAmount,
} from "./pix";
import type { PixForm } from "./types";

const UUID_KEY = "123e4567-e12b-12d1-a456-426655440000";

function pixForms(patch: Partial<PixForm> = {}): PixForm {
  return {
    key: UUID_KEY,
    name: "Fulano de Tal",
    city: "Sao Paulo",
    amount: "",
    description: "",
    ...patch,
  };
}

describe("crc16CcittFalse", () => {
  it("confere o vetor padrão CRC-16/CCITT-FALSE", () => {
    expect(crc16CcittFalse("123456789")).toBe(0x29b1);
  });

  it("reproduz o CRC do exemplo oficial do Banco Central (inclui 6304)", () => {
    const body =
      "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
      "5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304";
    expect(formatCrc16(body)).toBe("1D3D");
  });
});

describe("normalizePixKey", () => {
  it("aceita CPF com ou sem máscara", () => {
    expect(normalizePixKey("529.982.247-25")).toEqual({
      value: "52998224725",
      kind: "cpf",
      error: null,
    });
    expect(normalizePixKey("52998224725").value).toBe("52998224725");
  });

  it("rejeita CPF com dígito verificador errado", () => {
    const result = normalizePixKey("529.982.247-26");
    expect(result.value).toBeNull();
    expect(result.error).toMatch(/CPF inválido/);
  });

  it("aceita CNPJ válido e rejeita inválido", () => {
    expect(normalizePixKey("11.222.333/0001-81")).toEqual({
      value: "11222333000181",
      kind: "cnpj",
      error: null,
    });
    const invalid = normalizePixKey("11.222.333/0001-82");
    expect(invalid.value).toBeNull();
    expect(invalid.error).toMatch(/CNPJ inválido/);
  });

  it("normaliza e-mail e chave aleatória para minúsculas", () => {
    expect(normalizePixKey("Contato@Exemplo.com")).toEqual({
      value: "contato@exemplo.com",
      kind: "email",
      error: null,
    });
    expect(normalizePixKey(UUID_KEY.toUpperCase())).toEqual({
      value: UUID_KEY,
      kind: "random",
      error: null,
    });
  });

  it("normaliza telefone para +55 apenas com dígitos", () => {
    expect(normalizePixKey("+55 (85) 98666-7394")).toEqual({
      value: "+5585986667394",
      kind: "phone",
      error: null,
    });
    expect(normalizePixKey("5585986667394").value).toBe("+5585986667394");
    expect(normalizePixKey("+1 415 555 0100").value).toBeNull();
  });

  it("exige chave e rejeita formatos desconhecidos", () => {
    expect(normalizePixKey("  ").error).toBe("Informe a chave Pix.");
    expect(normalizePixKey("chave-invalida").error).toMatch(/chave Pix válida/);
    expect(normalizePixKey("1234567").error).toMatch(/chave Pix válida/);
  });
});

describe("parsePixAmount", () => {
  it("aceita os formatos brasileiros e devolve ponto decimal", () => {
    expect(parsePixAmount("123,45").value).toBe("123.45");
    expect(parsePixAmount("R$ 1.234,56").value).toBe("1234.56");
    expect(parsePixAmount("1.234").value).toBe("1234.00");
    expect(parsePixAmount("1234.5").value).toBe("1234.50");
    expect(parsePixAmount("12").value).toBe("12.00");
    expect(parsePixAmount("123,4").value).toBe("123.40");
  });

  it("trata vazio como ausência de valor", () => {
    expect(parsePixAmount("  ")).toEqual({ value: null, error: null });
  });

  it("rejeita formatos inválidos, zero e valor alto demais", () => {
    expect(parsePixAmount("abc").error).toMatch(/como 123,45/);
    expect(parsePixAmount("12,345").error).toMatch(/duas casas/);
    expect(parsePixAmount("0,00").error).toMatch(/maior que zero/);
    expect(parsePixAmount("99999999999,99").error).toMatch(/valor máximo/);
  });
});

describe("buildPixPayload", () => {
  it("reproduz um payload estático de referência com CRC 91D7", () => {
    const result = buildPixPayload(pixForms());

    expect(result.errors).toEqual({});
    expect(result.value).toBe(
      "00020101021126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6009SAO PAULO62070503***630491D7",
    );
  });

  it("inclui valor e descrição e recalcula o CRC", () => {
    const result = buildPixPayload(
      pixForms({
        amount: "R$ 1.234,56",
        description: "Pedido 42",
      }),
    );

    expect(result).toEqual({
      value:
        "00020101021126710014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400000209Pedido 4252040000530398654071234.565802BR5913FULANO DE TAL6009SAO PAULO62070503***63042A22",
      errors: {},
    });
  });

  it("normaliza nome e cidade removendo acentos e símbolos", () => {
    const result = buildPixPayload(
      pixForms({ name: "José D'Ávila & Cia", city: "São Paulo" }),
    );

    expect(result.value).toContain("5916JOSE D AVILA CIA");
    expect(result.value).toContain("6009SAO PAULO");
  });

  it("aceita chave de telefone com DDI", () => {
    const result = buildPixPayload(
      pixForms({ key: "+55 (85) 98666-7394" }),
    );

    expect(result.value).toContain("0114+5585986667394");
  });

  it("valida campos obrigatórios, valor e descrição longa", () => {
    expect(buildPixPayload(pixForms({ key: "", name: "", city: "" })).errors).toEqual({
      pixKey: "Informe a chave Pix.",
      pixName: "Informe o nome do recebedor.",
      pixCity: "Informe a cidade do recebedor.",
    });

    expect(buildPixPayload(pixForms({ amount: "12,345" })).errors.pixAmount).toBe(
      "Use no máximo duas casas decimais.",
    );

    // Chave aleatória (36 bytes): 99 - 18 - 40 - 4 = 37 caracteres.
    expect(getPixDescriptionLimit(UUID_KEY)).toBe(37);
    expect(
      buildPixPayload(pixForms({ description: "a".repeat(37) })).errors,
    ).toEqual({});
    expect(
      buildPixPayload(pixForms({ description: "a".repeat(38) })).errors.pixDescription,
    ).toBe("Com essa chave, a descrição pode ter até 37 caracteres.");
  });
});
