import type { ReactNode } from "react";

interface StepHeaderProps {
  step: string;
  title: string;
  description: string;
  icon?: ReactNode;
}

export function StepHeader({ step, title, description, icon }: StepHeaderProps) {
  return (
    <div className="mb-5 flex items-start gap-3.5 sm:mb-6">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink font-mono text-md font-semibold tracking-[0.08em] text-lime">
        {step}
      </span>
      <div className="min-w-0">
        <h2 className="text-md font-semibold leading-tight tracking-tight text-ink">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-snug text-muted">{description}</p>
      </div>
      {icon ? (
        <span aria-hidden="true" className="ml-auto mt-0.5 hidden text-ink/25 sm:block">
          {icon}
        </span>
      ) : null}
    </div>
  );
}
