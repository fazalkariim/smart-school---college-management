import type { ReactNode } from "react";

export type Tone = "good" | "neutral" | "warn" | "bad";

const TONES: Record<Tone, string> = {
  good: "bg-brand-wash text-brand-deep",
  neutral: "bg-rule/60 text-muted",
  warn: "bg-pencil-wash text-pencil",
  bad: "bg-margin-wash text-margin",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  );
}
