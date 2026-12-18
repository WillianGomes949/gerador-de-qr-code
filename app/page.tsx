import {
  ArrowDown,
  Contrast,
  LockKeyhole,
  QrCode,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Frame,
} from "lucide-react";
import { QrGenerator } from "@/components/qr-generator";

const TIPS = [
  {
    number: "01",
    icon: Contrast,
    title: "Contraste vence estilo",
    text: "Módulos escuros sobre fundo claro são lidos mais rápido. O verificador avisa quando as cores escolhidas reduzem a leitura.",
  },
  {
    number: "02",
    icon: Frame,
    title: "Zona de silêncio é obrigatória",
    text: "Todo QR Code precisa de uma borda limpa ao redor. Aqui a margem de 4 módulos é calculada e aplicada automaticamente em cada exportação.",
  },
  {
    number: "03",
    icon: Smartphone,
    title: "Teste no mundo real",
    text: "Antes de imprimir, escaneie na tela e no papel, no tamanho final, com a câmera comum do celular. Evite QR Codes pequenos demais.",
  },
];

const FEATURES = [
  "8 tipos de conteúdo",
  "PNG até 2048 px",
  "SVG vetorial",
  "Logotipo com placa branca",
];

function BrandMark() {
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ink text-lime shadow-[0_10px_20px_-12px_rgba(14,17,22,0.9)]"
    >
      <QrCode className="size-5.25" strokeWidth={2.2} />
    </span>
  );
}

export default function Home() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-8">
        <a
          href="#topo"
          className="group inline-flex items-center gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          <BrandMark />
          <span className="flex flex-col leading-none">
            <span className="text-[19px] font-semibold tracking-[-0.035em] text-ink">
              QR Studio
            </span>
            <span className="mt-1 hidden font-mono text-[10px] uppercase tracking-[0.2em] text-muted sm:block">
              gerador de qr code
            </span>
          </span>
        </a>

        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-ink/10 bg-white/55 px-3.5 py-2 text-xs font-medium text-ink-soft backdrop-blur-sm md:inline-flex">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-success" />
            100% no seu navegador
          </span>
          <a
            href="#gerador"
            className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-3.5 text-[13px] font-semibold text-white transition hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:px-4"
          >
            Criar QR Code
            <ArrowDown aria-hidden="true" className="size-3.5 text-lime" />
          </a>
        </div>
      </header>

      <main id="topo" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 sm:px-8">
        <section className="pb-10 pt-12 sm:pb-14 sm:pt-16 lg:pt-20">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/55 py-1.5 pl-1.5 pr-3.5 text-xs font-medium text-ink-soft backdrop-blur-sm">
              <span className="grid size-5 place-items-center rounded-full bg-lime text-ink">
                <LockKeyhole aria-hidden="true" className="size-3" strokeWidth={2.4} />
              </span>
              Sem cadastro, sem upload, sem rastreio
            </span>
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-muted md:inline">
              link · texto · wi-fi · pix · e-mail · telefone · sms · whatsapp
            </span>
          </div>

          <h1 className="mt-6 max-w-[19ch] text-balance text-[2.65rem] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.6rem]">
            QR Codes bonitos,{" "}
            <span className="relative inline-block whitespace-nowrap">
              <span className="relative z-10">privados</span>
              <span
                aria-hidden="true"
                className="absolute inset-x-[-0.08em] bottom-[0.08em] z-0 h-[0.34em] -rotate-1 rounded-[0.12em] bg-lime"
              />
            </span>{" "}
            e prontos para imprimir.
          </h1>

          <div className="mt-7 flex max-w-5xl flex-col gap-6 sm:mt-8 lg:flex-row lg:items-top lg:justify-between">
            <p className="max-w-xl text-pretty text-[15px] leading-relaxed text-ink-soft sm:text-base">
              Escolha o conteúdo, ajuste cores, formato dos módulos e adicione
              seu logotipo. O QR Code aparece na hora e o arquivo é gerado no
              seu dispositivo — em PNG nítido ou SVG vetorial.
            </p>
            <ul className="grid grid-cols-2 gap-y-2 text-[13px] font-medium text-ink-soft">
              {FEATURES.map((feature) => (
                <li key={feature} className="inline-flex items-center justify-start gap-2 ">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-ink/70" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="gerador" aria-label="Gerador de QR Code" className="scroll-mt-6">
          <QrGenerator />
        </section>

        <section aria-labelledby="dicas-titulo" className="mt-16 sm:mt-20">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
                Antes de imprimir
              </span>
              <h2
                id="dicas-titulo"
                className="mt-2 text-[26px] font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]"
              >
                Três dicas para um QR Code que funciona.
              </h2>
            </div>
            <ScanLine
              aria-hidden="true"
              className="hidden size-8 text-ink/25 sm:block"
              strokeWidth={1.6}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {TIPS.map((tip) => {
              const Icon = tip.icon;

              return (
                <article
                  key={tip.number}
                  className="flex flex-col rounded-[26px] border border-ink/8 bg-card/85 p-6 shadow-[0_1px_0_0_rgba(14,17,22,0.03)] backdrop-blur-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-2xl bg-ink text-lime">
                      <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
                    </span>
                    <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-muted">
                      {tip.number}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em] text-ink">
                    {tip.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {tip.text}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-ink/8 bg-white/25">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-7 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="inline-flex items-center gap-2.5 font-medium text-ink-soft">
            <span className="grid size-7 place-items-center rounded-lg bg-ink text-lime">
              <QrCode aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
            </span>
            QR Studio
          </p>
          <p className="max-w-xl leading-relaxed sm:text-right">
            Feito para rodar inteiramente no seu navegador. Conteúdo, senhas de
            Wi-Fi e logotipos não saem do seu dispositivo e não são armazenados.
          </p>
        </div>
      </footer>
    </div>
  );
}
