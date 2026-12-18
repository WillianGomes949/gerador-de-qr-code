import { describe, expect, it } from "vitest";
import { EXPORT_SIZES, buildFileName } from "./export";
import {
  ACCEPTED_LOGO_TYPES,
  MAX_LOGO_BYTES,
  validateLogoFile,
} from "./image";

describe("buildFileName", () => {
  it("gera nomes seguros com tipo e data", () => {
    const name = buildFileName("url", "png", new Date(2026, 0, 2, 3, 4));
    expect(name).toBe("qr-code-url-20260102-0304.png");
  });

  it("muda a extensão conforme o formato e nunca contém caracteres inválidos", () => {
    const svg = buildFileName("wifi", "svg");
    expect(svg).toMatch(/^qr-code-wifi-\d{8}-\d{4}\.svg$/);
    expect(svg).not.toMatch(/[\\/:*?"<>|\s]/);
  });
});

describe("export sizes", () => {
  it("oferece 512, 1024 e 2048 px", () => {
    expect(EXPORT_SIZES).toEqual([512, 1024, 2048]);
  });
});

describe("validateLogoFile", () => {
  it("aceita PNG, JPG e WebP até 2 MB", () => {
    for (const type of ACCEPTED_LOGO_TYPES) {
      expect(
        validateLogoFile({ name: "logo", size: MAX_LOGO_BYTES, type }),
      ).toBeNull();
    }
  });

  it("rejeita formatos não permitidos", () => {
    for (const type of ["image/svg+xml", "image/gif", "application/pdf", ""]) {
      expect(validateLogoFile({ name: "logo", size: 1000, type })).toMatch(
        /PNG, JPG ou WebP/,
      );
    }
  });

  it("rejeita arquivos vazios ou maiores que 2 MB", () => {
    const type = "image/png";
    expect(validateLogoFile({ name: "logo", size: 0, type })).toMatch(/vazio/);
    expect(
      validateLogoFile({ name: "logo", size: MAX_LOGO_BYTES + 1, type }),
    ).toMatch(/2 MB/);
  });
});
