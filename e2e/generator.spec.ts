import fs from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { formatCrc16 } from "../lib/qr/pix";

const PREVIEW_CANVAS =
  'section[aria-label^="Prévia e download"] [role="img"][aria-label*="Prévia do QR Code"] canvas';
const PNG_BUTTON = /^Baixar PNG$/;
const SVG_BUTTON = "Baixar SVG";

function makeLogoPng(): Buffer {
  const size = 128;
  const png = new PNG({ width: size, height: size });
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const inside = (x - cx) ** 2 + (y - cy) ** 2 <= 52 ** 2;
      const index = (y * size + x) * 4;
      png.data[index] = 255;
      png.data[index + 1] = 106;
      png.data[index + 2] = 0;
      png.data[index + 3] = inside ? 255 : 0;
    }
  }

  return PNG.sync.write(png);
}

interface DecodedPng {
  width: number;
  height: number;
  data: Buffer;
  text: string | null;
}

function decodePng(buffer: Buffer): DecodedPng {
  const png = PNG.sync.read(buffer);
  const pixels = new Uint8ClampedArray(
    png.data.buffer,
    png.data.byteOffset,
    png.data.byteLength,
  );
  const result = jsQR(pixels, png.width, png.height);
  return {
    width: png.width,
    height: png.height,
    data: png.data,
    text: result?.data ?? null,
  };
}

function pixelAt(image: DecodedPng, x: number, y: number): [number, number, number] {
  const index = (y * image.width + x) * 4;
  return [image.data[index], image.data[index + 1], image.data[index + 2]];
}

/** Confere se a faixa externa (zona de silêncio) é uniforme na cor de fundo. */
function expectQuietBand(image: DecodedPng, band: number, rgb: [number, number, number]) {
  const { width, height } = image;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const inBand = x < band || y < band || x >= width - band || y >= height - band;
      if (!inBand) continue;
      const [r, g, b] = pixelAt(image, x, y);
      if (Math.abs(r - rgb[0]) > 2 || Math.abs(g - rgb[1]) > 2 || Math.abs(b - rgb[2]) > 2) {
        throw new Error(
          `Pixel fora da zona de silêncio em (${x}, ${y}): rgb(${r},${g},${b})`,
        );
      }
    }
  }
}

async function gotoApp(page: Page) {
  await page.goto("/");
  await page.waitForSelector('html[data-qr-studio="pronto"]', { state: "attached" });
}

async function waitForPreview(page: Page) {
  const canvas = page.locator(PREVIEW_CANVAS);
  await expect(canvas).toBeVisible();
  await expect(page.locator('section[aria-label^="Prévia e download"] [aria-busy="true"]')).toHaveCount(0);
  return canvas;
}

async function clickType(page: Page, value: string) {
  await page.locator(`label:has(input[name="content-type"][value="${value}"])`).click();
}

async function selectPngSize(page: Page, size: 512 | 1024 | 2048) {
  await page.getByRole("button", { name: new RegExp(`^${size}\\s*pixels$`) }).click();
}

async function downloadPng(page: Page, size: 512 | 1024 | 2048) {
  await selectPngSize(page, size);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: PNG_BUTTON }).click(),
  ]);
  const path = await download.path();
  if (!path) throw new Error("Download sem arquivo local.");
  const buffer = await fs.readFile(path);
  return { download, buffer, image: decodePng(buffer) };
}

test.describe("QR Studio — desktop", () => {
  test("estado inicial: sem conteúdo válido, botões desativados e nada é enviado", async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    const consoleErrors: string[] = [];

    page.on("request", (request) => {
      const url = request.url();
      const isLocal =
        /^(https?|wss?):\/\/localhost(:\d+)?(\/|$)/.test(url);
      if (!isLocal && !url.startsWith("data:") && !url.startsWith("blob:")) {
        externalRequests.push(url);
      }
    });
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });

    await gotoApp(page);

    await expect(page).toHaveTitle(/QR Studio/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
    await expect(
      page.getByRole("heading", { level: 1, name: /QR Codes bonitos, privados/ }),
    ).toBeVisible();
    await expect(page.getByText("Seu QR Code aparece aqui")).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();
    await expect(page.getByRole("button", { name: SVG_BUTTON })).toBeDisabled();

    // Troca de tipo mantém o estado vazio e os botões desativados.
    await clickType(page, "wifi");
    await expect(page.locator("#wifi-ssid")).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();
    await clickType(page, "sms");
    await expect(page.locator("#sms-number")).toBeVisible();

    await page.waitForTimeout(400);
    expect(externalRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("URL: prevê ao digitar, baixa PNG 1024 legível e SVG vetorial", async ({ page }) => {
    await gotoApp(page);
    await page.locator("#url").fill("exemplo.com/promo?utm=qr");

    const canvas = await waitForPreview(page);
    const previewBox = await canvas.boundingBox();
    expect(previewBox?.width ?? 0).toBeGreaterThan(200);

    const { download, image } = await downloadPng(page, 1024);
    expect(download.suggestedFilename()).toMatch(/^qr-code-url-\d{8}-\d{4}\.png$/);
    expect(image.width).toBe(1024);
    expect(image.height).toBe(1024);
    expect(image.text).toBe("https://exemplo.com/promo?utm=qr");
    expectQuietBand(image, 80, [255, 255, 255]);

    const small = await downloadPng(page, 512);
    expect(small.image.width).toBe(512);
    expect(small.image.text).toBe("https://exemplo.com/promo?utm=qr");

    const [svgDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: SVG_BUTTON }).click(),
    ]);
    expect(svgDownload.suggestedFilename()).toMatch(/^qr-code-url-\d{8}-\d{4}\.svg$/);
    const svgPath = await svgDownload.path();
    if (!svgPath) throw new Error("SVG sem arquivo local.");
    const svg = await fs.readFile(svgPath, "utf8");
    expect(svg).toContain("<svg");
    expect(svg).toContain("viewBox");
    expect(svg).not.toContain("<image");
  });

  test("URL inválida mostra erro e desativa downloads; link sem protocolo ganha https", async ({
    page,
  }) => {
    await gotoApp(page);
    const url = page.locator("#url");

    await url.fill("javascript:alert(1)");
    await url.blur();
    await expect(page.getByText("Use um link que comece com http:// ou https://.")).toBeVisible();
    await expect(url).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();
    await expect(page.getByRole("button", { name: SVG_BUTTON })).toBeDisabled();

    await url.fill("sem-ponto");
    await url.blur();
    await expect(page.getByText("Digite um endereço válido, como exemplo.com.")).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();

    await url.fill("exemplo.com/ok");
    await waitForPreview(page);
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeEnabled();
    await expect(url).not.toHaveAttribute("aria-invalid", "true");
  });

  test("Wi-Fi: escapa caracteres especiais, decodifica acentos e não persiste a senha", async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on("request", (request) => {
      const requestUrl = request.url();
      const isLocal =
        /^(https?|wss?):\/\/localhost(:\d+)?(\/|$)/.test(requestUrl);
      if (!isLocal) externalRequests.push(requestUrl);
    });

    await gotoApp(page);
    await clickType(page, "wifi");

    const ssid = 'Rede Ação; "Teste"';
    const password = "senha,123:ok\\fim 🚀";

    await page.locator("#wifi-ssid").fill(ssid);
    await page.locator("#wifi-password").fill(password);
    await page.locator("#wifi-hidden").check();

    // Validação: apagar a senha mostra erro no campo.
    await page.locator("#wifi-password").fill("");
    await page.locator("#wifi-password").blur();
    await expect(page.locator("#wifi-password-error")).toHaveText("Informe a senha da rede.");
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();

    await page.locator("#wifi-password").fill(password);
    await waitForPreview(page);

    // Mostrar/ocultar senha.
    await page.getByRole("button", { name: "Mostrar senha" }).click();
    await expect(page.locator("#wifi-password")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Ocultar senha" }).click();
    await expect(page.locator("#wifi-password")).toHaveAttribute("type", "password");

    const { image } = await downloadPng(page, 1024);
    expect(image.text).toBe(
      'WIFI:T:WPA;S:Rede Ação\\; \\"Teste\\";P:senha\\,123\\:ok\\\\fim 🚀;H:true;;',
    );

    // Rede aberta: some o campo de senha e o payload não inclui P:.
    await page.locator("#wifi-security").selectOption("nopass");
    await expect(page.locator("#wifi-password")).toHaveCount(0);
    await waitForPreview(page);
    const open = await downloadPng(page, 512);
    expect(open.image.text).toBe('WIFI:T:nopass;S:Rede Ação\\; \\"Teste\\";H:true;;');

    // Privacidade: nada de senha em storage, cookies ou requisições externas.
    const storage = await page.evaluate(() => {
      const dump: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key) dump[`local:${key}`] = localStorage.getItem(key) ?? "";
      }
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const key = sessionStorage.key(i);
        if (key) dump[`session:${key}`] = sessionStorage.getItem(key) ?? "";
      }
      dump.cookies = document.cookie;
      return JSON.stringify(dump);
    });
    expect(storage).not.toContain("senha");
    expect(storage).not.toContain("Rede Ação");
    expect(externalRequests).toEqual([]);
  });

  test("E-mail, telefone, SMS, WhatsApp e texto geram payloads corretos", async ({ page }) => {
    await gotoApp(page);

    await clickType(page, "text");
    await page.locator("#text").fill("Olá, mundo! 🎉\nSegunda linha");
    await waitForPreview(page);
    let result = await downloadPng(page, 512);
    expect(result.image.text).toBe("Olá, mundo! 🎉\nSegunda linha");

    await clickType(page, "email");
    await page.locator("#email-to").fill("contato@exemplo.com");
    await page.locator("#email-subject").fill("Orçamento & dúvidas");
    await page.locator("#email-body").fill("Olá,\nQuero um orçamento.");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    expect(result.image.text).toBe(
      "mailto:contato@exemplo.com?subject=Or%C3%A7amento%20%26%20d%C3%BAvidas&body=Ol%C3%A1%2C%0AQuero%20um%20or%C3%A7amento.",
    );

    await clickType(page, "phone");
    await page.locator("#phone-number").fill("+55 (11) 99999-9999");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    expect(result.image.text).toBe("tel:+5511999999999");

    await clickType(page, "sms");
    await page.locator("#sms-number").fill("+55 11 98888-7777");
    await page.locator("#sms-message").fill("Oi! Chegando em 10 min.");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    expect(result.image.text).toBe("SMSTO:+5511988887777:Oi! Chegando em 10 min.");

    await clickType(page, "whatsapp");

    // Número sem DDI suficiente → erro e downloads desativados.
    await page.locator("#whatsapp-number").fill("123");
    await page.locator("#whatsapp-number").blur();
    await expect(
      page.getByText("Digite um número válido com DDI (país). Ex.: +55 85 98666-7394."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();

    await page.locator("#whatsapp-number").fill("+55 (85) 98666-7394");
    await page.locator("#whatsapp-message").fill("Olá! Vim pelo QR Code 😉");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    expect(result.image.text).toBe(
      "https://api.whatsapp.com/send/?phone=5585986667394&text=Ol%C3%A1!%20Vim%20pelo%20QR%20Code%20%F0%9F%98%89&type=phone_number&app_absent=0",
    );

    // Sem mensagem, o link segue exatamente o formato do WhatsApp.
    await page.locator("#whatsapp-message").fill("");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    expect(result.image.text).toBe(
      "https://api.whatsapp.com/send/?phone=5585986667394&text&type=phone_number&app_absent=0",
    );
  });

  test("PIX: valida chave, monta BR Code com valor e CRC e baixa PNG", async ({ page }) => {
    await gotoApp(page);
    await clickType(page, "pix");

    // Chave sem formato reconhecido → erro e downloads desativados.
    await page.locator("#pix-key").fill("123");
    await page.locator("#pix-key").blur();
    await expect(
      page.getByText(
        "Digite uma chave Pix válida: CPF, CNPJ, e-mail, telefone com +55 ou chave aleatória.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();

    await page.locator("#pix-key").fill("123e4567-e12b-12d1-a456-426655440000");
    await page.locator("#pix-name").fill("Fulano de Tal");
    await page.locator("#pix-city").fill("Sao Paulo");
    await waitForPreview(page);

    // Sem valor nem descrição: BR Code de referência, com CRC 91D7.
    let result = await downloadPng(page, 512);
    expect(result.download.suggestedFilename()).toMatch(
      /^qr-code-pix-\d{8}-\d{4}\.png$/,
    );
    expect(result.image.text).toBe(
      "00020101021126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913FULANO DE TAL6009SAO PAULO62070503***630491D7",
    );

    // Valor e descrição entram no TLV e o CRC é recalculado.
    await page.locator("#pix-amount").fill("R$ 1.234,56");
    await page.locator("#pix-description").fill("Pedido 42");
    await waitForPreview(page);
    result = await downloadPng(page, 512);
    const payload = result.image.text ?? "";
    expect(payload).toBe(
      "00020101021126710014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400000209Pedido 4252040000530398654071234.565802BR5913FULANO DE TAL6009SAO PAULO62070503***63042A22",
    );
    expect(payload.slice(-4)).toBe(formatCrc16(payload.slice(0, -4)));

    // A chave aleatória deixa só 37 caracteres para a descrição.
    await page.locator("#pix-description").fill("a".repeat(38));
    await page.locator("#pix-description").blur();
    await expect(
      page.getByText("Com essa chave, a descrição pode ter até 37 caracteres."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();
  });

  test("aparência: paletas, HEX, contraste, estilos, logotipo e correção H", async ({ page }) => {
    test.setTimeout(90_000);
    await gotoApp(page);
    await page.locator("#url").fill("https://exemplo.com/design");

    // Cores com baixo contraste → aviso e atalho para preto e branco.
    await page.locator("#color-fg").fill("BBBBBB");
    await expect(page.getByText(/Contraste .* baixo/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Usar preto e branco" })).toBeVisible();
    await page.getByRole("button", { name: "Usar preto e branco" }).click();
    await expect(page.locator("#color-fg")).toHaveValue("000000");
    await expect(page.locator("#color-bg")).toHaveValue("FFFFFF");
    await expect(page.getByText(/Contraste .* excelente/)).toBeVisible();

    // Cores invertidas → aviso específico.
    await page.locator("#color-fg").fill("FFFFFF");
    await page.locator("#color-bg").fill("000000");
    await expect(page.getByText(/cores invertidas/)).toBeVisible();
    await page.getByRole("button", { name: "Usar preto e branco" }).click();

    // Paleta Uva + estilos de módulo e canto.
    await page.getByRole("button", { name: "Paleta Uva" }).click();
    await expect(page.locator("#color-fg")).toHaveValue("4C1D95");
    await expect(page.locator("#color-bg")).toHaveValue("FAF5FF");
    await page.locator('label:has(input[name="dot-style"][value="dots"])').click();
    await page.locator('label:has(input[name="corner-style"][value="dots"])').click();
    await waitForPreview(page);

    const styled = await downloadPng(page, 1024);
    expect(styled.image.text).toBe("https://exemplo.com/design");
    expectQuietBand(styled.image, 64, [250, 245, 255]);

    // Módulos e cantos arredondados para o restante do fluxo (inclui logotipo).
    await page.locator('label:has(input[name="dot-style"][value="extra-rounded"])').click();
    await page.locator('label:has(input[name="corner-style"][value="rounded"])').click();

    // Nível de correção escolhido sem logo: M.
    await page.locator('label:has(input[name="error-correction"][value="M"])').click();
    await expect(page.locator('input[name="error-correction"][value="M"]')).toBeChecked();

    // Logotipo: validação de formato e envio.
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles({
      name: "marca.gif",
      mimeType: "image/gif",
      buffer: Buffer.from("GIF89a"),
    });
    await expect(page.getByText("Formato não aceito. Envie uma imagem PNG, JPG ou WebP.")).toBeVisible();

    await fileInput.setInputFiles({
      name: "marca.png",
      mimeType: "image/png",
      buffer: makeLogoPng(),
    });

    await expect(page.getByText("marca.png")).toBeVisible();
    await expect(page.getByText("H automático")).toBeVisible();
    await expect(page.locator('input[name="error-correction"][value="H"]')).toBeChecked();
    await expect(page.locator('input[name="error-correction"][value="M"]')).toBeDisabled();
    await expect(page.locator('input[name="error-correction"][value="Q"]')).toBeDisabled();
    await expect(page.locator('input[name="error-correction"][value="L"]')).toBeDisabled();
    await expect(page.getByText(/Com logotipo, usamos H/)).toBeVisible();

    await waitForPreview(page);
    const withLogo = await downloadPng(page, 2048);
    expect(withLogo.image.width).toBe(2048);
    expect(withLogo.image.height).toBe(2048);
    expect(withLogo.image.text).toBe("https://exemplo.com/design");

    // A placa branca do logotipo aparece no centro (fora do círculo laranja).
    const plate = pixelAt(withLogo.image, 1024 + 120, 1024 + 120);
    for (const channel of plate) expect(channel).toBeGreaterThanOrEqual(254);
    const center = pixelAt(withLogo.image, 1024, 1024);
    expect(center[0]).toBeGreaterThan(200);
    expect(center[2]).toBeLessThan(80);

    // Conteúdo longo demais com logotipo (H) → erro de capacidade.
    await clickType(page, "text");
    await page.locator("#text").fill("a".repeat(1300));
    await expect(
      page.getByText(/O conteúdo é longo demais com logotipo \(correção H\)/),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeDisabled();

    // Encurtar o texto faz a prévia e os downloads voltarem.
    await page.locator("#text").fill("Texto curto");
    await waitForPreview(page);
    await expect(page.getByRole("button", { name: PNG_BUTTON })).toBeEnabled();

    // Remover logotipo devolve a escolha anterior (M).
    await page.getByRole("button", { name: "Remover logotipo marca.png" }).click();
    await expect(page.getByText("marca.png")).toHaveCount(0);
    await expect(page.locator('input[name="error-correction"][value="M"]')).toBeChecked();
    await expect(page.locator('input[name="error-correction"][value="H"]')).toBeEnabled();
    await waitForPreview(page);
    const afterRemove = await downloadPng(page, 512);
    expect(afterRemove.image.text).toBe("Texto curto");
  });
});

test.describe("QR Studio — mobile", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("empilha conteúdo → prévia → aparência sem rolagem horizontal", async ({ page }) => {
    await gotoApp(page);
    await page.locator("#url").fill("exemplo.com/mobile");
    await waitForPreview(page);

    const content = await page.locator('section[aria-label="Conteúdo do QR Code"]').boundingBox();
    const preview = await page
      .locator('section[aria-label="Prévia e download do QR Code"]')
      .boundingBox();
    const design = await page.locator('section[aria-label="Aparência do QR Code"]').boundingBox();

    expect(content && preview && design).toBeTruthy();
    expect(preview!.y).toBeGreaterThan(content!.y + content!.height - 8);
    expect(design!.y).toBeGreaterThan(preview!.y + preview!.height - 8);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);

    // Controles continuam utilizáveis no toque.
    await page.getByRole("button", { name: "Paleta Oceano" }).click();
    await expect(page.locator("#color-fg")).toHaveValue("0C4A6E");
    await downloadPng(page, 512);
  });
});
