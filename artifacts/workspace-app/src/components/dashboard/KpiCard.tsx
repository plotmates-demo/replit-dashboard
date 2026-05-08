import type { ReactNode } from "react";

interface KpiCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  loading?: boolean;
  accent?: boolean;
  testId?: string;
}

export function KpiCard({
  label,
  value,
  hint,
  loading,
  accent,
  testId,
}: KpiCardProps) {
  return (
    <article
      data-testid={testId}
      className={`border border-foreground bg-white p-5 pm-shadow flex flex-col gap-2 ${
        accent ? "pm-shadow-accent" : ""
      }`}
    >
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
        {label}
      </p>
      <p className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
        {loading ? <span className="text-muted-foreground/40">—</span> : value}
      </p>
      {hint ? (
        <p className="text-xs text-muted-foreground mt-auto">{hint}</p>
      ) : null}
    </article>
  );
}
