import { cn } from "@/lib/utils";

export const cardSurface =
  "rounded-xl border border-ink/10 bg-card p-5 shadow-card sm:p-7";

/**
 * Estilo base dos campos de formulário. A cor da borda é escolhida aqui para
 * evitar conflitos de utilitários; `extra` deve conter apenas espaçamentos.
 */
export function controlClass(
  invalid: boolean,
  options: { multiline?: boolean; extra?: string } = {},
): string {
  const { multiline = false, extra } = options;

  return cn(
    "w-full rounded-xl border bg-white text-sm text-ink shadow-[0_1px_0_0_rgba(14,17,22,0.03)] transition duration-150 placeholder:text-ink/35 focus:outline-none focus:ring-4 p-2",
    multiline ? "min-h-[108px] resize-y py-3 leading-relaxed" : "h-11",
    invalid
      ? "border-danger/55 bg-card focus:border-danger focus:ring-danger/15"
      : "border-ink/15 hover:border-ink/25 focus:border-ink focus:ring-lime/80",
    extra,
  );
}
