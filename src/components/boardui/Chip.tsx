import type { HTMLAttributes } from "react";

/**
 * Status chip — adapted from BoardUI's `chip` component (bold / subtle /
 * caption variants, semantic colour pairs). BoardUI's own chip uses its
 * theme tokens (bg-status-lime-background, …), which do not exist in
 * this Vite project, so the pairs are re-expressed in our tokens.
 * Colours follow the Gemini orchestration panel: Completed = emerald,
 * In Progress = amber, Monitoring = teal, Escalated = rose, agent
 * labels = slate, Coordinator = blood.
 */
export type ChipColor = "emerald" | "amber" | "teal" | "rose" | "slate" | "blood" | "neutral";
export type ChipVariant = "bold" | "subtle" | "caption";

const CHIP_COLORS: Record<ChipColor, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800",
  amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800",
  teal: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:ring-teal-800",
  rose: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800",
  slate: "bg-slate-800 text-white ring-slate-800 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-700",
  blood: "bg-blood text-white ring-blood",
  neutral: "bg-ink/5 text-muted ring-line",
};

const CHIP_VARIANTS: Record<ChipVariant, string> = {
  bold: "py-0.5 text-[11px] font-bold",
  subtle: "py-1 text-[11px] font-bold",
  caption: "py-1 text-[10px] font-semibold uppercase tracking-wider",
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: ChipVariant;
  color?: ChipColor;
}

export default function Chip({ variant = "bold", color = "neutral", className = "", ...props }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-1.5 ring-1 ${CHIP_VARIANTS[variant]} ${CHIP_COLORS[color]} ${className}`}
      {...props}
    />
  );
}
