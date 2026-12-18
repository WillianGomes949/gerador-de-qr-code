import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "QR Studio — Gerador de QR Code grátis, bonito e privado",
    template: "%s · QR Studio",
  },
  description:
    "Crie QR Codes de link, texto, Wi-Fi, PIX, e-mail, telefone, SMS e WhatsApp com cores, estilos, logotipo e download em PNG ou SVG. Tudo acontece no seu navegador — nada é enviado.",
  applicationName: "QR Studio",
  keywords: [
    "gerador de QR Code",
    "QR Code grátis",
    "QR Code personalizado",
    "QR Code Wi-Fi",
    "QR Code PIX",
    "QR Code Pix estático",
    "QR Code WhatsApp",
    "QR Code com logo",
    "baixar QR Code PNG",
    "QR Code SVG",
  ],
  authors: [{ name: "QR Studio" }],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "QR Studio",
    title: "QR Studio — Gerador de QR Code grátis, bonito e privado",
    description:
      "QR Codes de link, texto, Wi-Fi, PIX, e-mail, telefone, SMS e WhatsApp com visual sob medida. 100% gerado no seu navegador, sem cadastro e sem envio de dados.",
  },
  twitter: {
    card: "summary",
    title: "QR Studio — Gerador de QR Code grátis, bonito e privado",
    description:
      "Crie e baixe QR Codes em PNG ou SVG sem enviar nada para servidores.",
  },
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#f2eee3",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body className="font-sans">{children}</body>
    </html>
  );
}
