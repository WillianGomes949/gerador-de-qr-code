import { describe, expect, it } from "vitest";
import {
  INITIAL_FORMS,
  buildPayload,
  escapeWifiValue,
  getFieldError,
  normalizeUrl,
} from "./content";

function formsWith<K extends keyof typeof INITIAL_FORMS>(
  key: K,
  value: (typeof INITIAL_FORMS)[K],
) {
  return { ...INITIAL_FORMS, [key]: value };
}

describe("normalizeUrl", () => {
  it("adiciona https:// quando o protocolo é omitido", () => {
    expect(normalizeUrl("exemplo.com")).toEqual({
      value: "https://exemplo.com/",
    });
    expect(normalizeUrl("  exemplo.com/promo?utm=qr  ")).toEqual({
      value: "https://exemplo.com/promo?utm=qr",
    });
  });

  it("mantém http e https já informados", () => {
    expect(normalizeUrl("http://exemplo.com")).toEqual({
      value: "http://exemplo.com/",
    });
    expect(normalizeUrl("https://sub.exemplo.com/a#b")).toEqual({
      value: "https://sub.exemplo.com/a#b",
    });
  });

  it("aceita localhost, IPv4 e IPv6", () => {
    expect(normalizeUrl("localhost:3000")).toEqual({
      value: "http://localhost:3000/",
    });
    expect(normalizeUrl("192.168.0.10/admin")).toEqual({
      value: "http://192.168.0.10/admin",
    });
  });

  it("rejeita esquemas perigosos", () => {
    for (const input of [
      "javascript:alert(1)",
      "data:text/html,oi",
      "ftp://exemplo.com/arquivo",
      "mailto:contato@exemplo.com",
    ]) {
      const result = normalizeUrl(input);
      expect(result.value).toBeNull();
      expect(result.error).toMatch(/http:\/\/ ou https:\/\//);
    }
  });

  it("rejeita vazio, espaços e hosts inválidos", () => {
    expect(normalizeUrl("   ").value).toBeNull();
    expect(normalizeUrl("exemplo .com").value).toBeNull();
    expect(normalizeUrl("https://").value).toBeNull();
    expect(normalizeUrl("sem-ponto").value).toBeNull();
    expect(normalizeUrl("http://exemplo").value).toBeNull();
  });

  it("mantém URLs válidas com usuário e senha", () => {
    // URLs com usuário/senha continuam válidas para o navegador.
    const result = normalizeUrl("https://user:pass@exemplo.com");
    expect(result.value).toBe("https://user:pass@exemplo.com/");
  });
});

describe("escapeWifiValue", () => {
  it("escapa os caracteres reservados do formato WIFI:", () => {
    expect(escapeWifiValue('Café "Central"; rede\\2,5GHz')).toBe(
      'Café \\"Central\\"\\; rede\\\\2\\,5GHz',
    );
  });
});

describe("buildPayload", () => {
  it("devolve payload nulo e erros quando o link está vazio", () => {
    const result = buildPayload("url", INITIAL_FORMS);
    expect(result.value).toBeNull();
    expect(getFieldError(result.errors, "url")).toBe("Informe um link.");
  });

  it("monta URL normalizada", () => {
    const result = buildPayload("url", formsWith("url", { url: "exemplo.com/qr" }));
    expect(result).toEqual({ value: "https://exemplo.com/qr", errors: {} });
  });

  it("exige texto não vazio e preserva o conteúdo original", () => {
    expect(buildPayload("text", INITIAL_FORMS).errors.text).toBe(
      "Digite um texto.",
    );
    const raw = "Olá! 🎉\nSegunda linha";
    expect(buildPayload("text", formsWith("text", { text: raw }))).toEqual({
      value: raw,
      errors: {},
    });
  });

  describe("Wi-Fi", () => {
    it("monta WPA com senha e escapa caracteres especiais", () => {
      const result = buildPayload(
        "wifi",
        formsWith("wifi", {
          ssid: "Casa; da Silva",
          password: 'senha:"123"',
          security: "WPA",
          hidden: true,
        }),
      );

      expect(result).toEqual({
        value: 'WIFI:T:WPA;S:Casa\\; da Silva;P:senha\\:\\"123\\";H:true;;',
        errors: {},
      });
    });

    it("monta WEP com acentos e emoji no SSID", () => {
      const result = buildPayload(
        "wifi",
        formsWith("wifi", {
          ssid: "Rede Ação 🚀",
          password: "chave,com,virgula",
          security: "WEP",
          hidden: false,
        }),
      );

      expect(result.value).toBe(
        "WIFI:T:WEP;S:Rede Ação 🚀;P:chave\\,com\\,virgula;;",
      );
    });

    it("monta rede aberta sem senha", () => {
      const result = buildPayload(
        "wifi",
        formsWith("wifi", {
          ssid: "Café Central",
          password: "",
          security: "nopass",
          hidden: false,
        }),
      );

      expect(result).toEqual({
        value: "WIFI:T:nopass;S:Café Central;;",
        errors: {},
      });
    });

    it("valida SSID e senha obrigatórios", () => {
      const empty = buildPayload("wifi", INITIAL_FORMS);
      expect(empty.value).toBeNull();
      expect(empty.errors).toEqual({
        wifiSsid: "Informe o nome da rede (SSID).",
        wifiPassword: "Informe a senha da rede.",
      });

      const noPassword = buildPayload(
        "wifi",
        formsWith("wifi", {
          ssid: "Minha rede",
          password: "",
          security: "WPA",
          hidden: false,
        }),
      );
      expect(noPassword.errors.wifiPassword).toBe("Informe a senha da rede.");
    });
  });

  describe("PIX", () => {
    it("monta o BR Code estático pelo buildPayload", () => {
      const result = buildPayload(
        "pix",
        formsWith("pix", {
          key: "123e4567-e12b-12d1-a456-426655440000",
          name: "Fulano de Tal",
          city: "Sao Paulo",
          amount: "",
          description: "",
        }),
      );

      expect(result).toEqual({
        value:
          "00020101021126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6009SAO PAULO62070503***630491D7",
        errors: {},
      });
    });

    it("devolve erros por campo quando faltam dados", () => {
      const result = buildPayload("pix", INITIAL_FORMS);

      expect(result.value).toBeNull();
      expect(result.errors).toEqual({
        pixKey: "Informe a chave Pix.",
        pixName: "Informe o nome do recebedor.",
        pixCity: "Informe a cidade do recebedor.",
      });
    });
  });

  describe("E-mail", () => {
    it("monta mailto com assunto e corpo codificados", () => {
      const result = buildPayload(
        "email",
        formsWith("email", {
          to: " contato@exemplo.com ",
          subject: "Orçamento & dúvidas",
          body: "Olá,\nGostaria de um orçamento.",
        }),
      );

      expect(result.value).toBe(
        "mailto:contato@exemplo.com?subject=Or%C3%A7amento%20%26%20d%C3%BAvidas&body=Ol%C3%A1%2C%0AGostaria%20de%20um%20or%C3%A7amento.",
      );
    });

    it("omite parâmetros opcionais vazios", () => {
      const result = buildPayload(
        "email",
        formsWith("email", {
          to: "contato@exemplo.com",
          subject: "  ",
          body: "",
        }),
      );

      expect(result.value).toBe("mailto:contato@exemplo.com");
    });

    it("valida destinatário", () => {
      expect(buildPayload("email", INITIAL_FORMS).errors.emailTo).toBe(
        "Informe o e-mail de destino.",
      );
      expect(
        buildPayload("email", formsWith("email", { ...INITIAL_FORMS.email, to: "invalido" }))
          .errors.emailTo,
      ).toBe("Digite um e-mail válido.");
    });
  });

  describe("Telefone", () => {
    it("normaliza para o formato tel:", () => {
      const result = buildPayload(
        "phone",
        formsWith("phone", { number: "+55 (11) 99999-9999" }),
      );
      expect(result).toEqual({ value: "tel:+5511999999999", errors: {} });
    });

    it("rejeita vazio, letras e números curtos", () => {
      expect(buildPayload("phone", INITIAL_FORMS).errors.phoneNumber).toBe(
        "Informe um número de telefone.",
      );
      for (const number of ["abc", "+55 11 99999-9999x", "12345678901234567890"]) {
        expect(
          buildPayload("phone", formsWith("phone", { number })).value,
        ).toBeNull();
      }
    });
  });

  describe("SMS", () => {
    it("monta SMSTO com número normalizado e mensagem", () => {
      const result = buildPayload(
        "sms",
        formsWith("sms", {
          number: "+55 11 98888-7777",
          message: "Oi! Chegando em 10 min. 😉",
        }),
      );

      expect(result).toEqual({
        value: "SMSTO:+5511988887777:Oi! Chegando em 10 min. 😉",
        errors: {},
      });
    });

    it("permite mensagem vazia e valida número", () => {
      expect(
        buildPayload("sms", formsWith("sms", { number: "11988887777", message: "" })).value,
      ).toBe("SMSTO:11988887777:");
      expect(buildPayload("sms", INITIAL_FORMS).errors.smsNumber).toBe(
        "Informe o número do destinatário.",
      );
      expect(
        buildPayload("sms", formsWith("sms", { number: "xyz", message: "" })).errors.smsNumber,
      ).toMatch(/número válido/);
    });
  });

  describe("WhatsApp", () => {
    it("monta o link oficial com DDI e mensagem codificada", () => {
      const result = buildPayload(
        "whatsapp",
        formsWith("whatsapp", {
          number: "+55 (85) 98666-7394",
          message: "Olá! Quero saber mais.",
        }),
      );

      expect(result).toEqual({
        value:
          "https://api.whatsapp.com/send/?phone=5585986667394&text=Ol%C3%A1!%20Quero%20saber%20mais.&type=phone_number&app_absent=0",
        errors: {},
      });
    });

    it("sem mensagem reproduz o formato com &text&", () => {
      const result = buildPayload(
        "whatsapp",
        formsWith("whatsapp", { number: "5585986667394", message: "" }),
      );

      expect(result.value).toBe(
        "https://api.whatsapp.com/send/?phone=5585986667394&text&type=phone_number&app_absent=0",
      );
    });

    it("valida número obrigatório, curto, longo ou com letras", () => {
      expect(buildPayload("whatsapp", INITIAL_FORMS).errors.whatsappNumber).toBe(
        "Informe o número do WhatsApp.",
      );

      for (const number of [
        "1234567",
        "5585abc",
        "1234567890123456",
      ]) {
        const result = buildPayload(
          "whatsapp",
          formsWith("whatsapp", { number, message: "" }),
        );
        expect(result.value).toBeNull();
        expect(result.errors.whatsappNumber).toMatch(/DDI/);
      }
    });
  });
});
