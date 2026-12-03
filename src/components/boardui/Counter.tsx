import type { HTMLAttributes } from "react";

/**
 * Numeric counter pill — adapted from BoardUI's `counter` component
 * (nav counts / unread totals): a tiny rounded pill, 12px semibold.
 * Used for the Activity tab count and the Donor Phone "1" badge.
 */
export type CounterColor = "blood" | "neutral";

const COUNTER_COLORS: Record<CounterColor, string> = {
  blood: "bg-blood-bright text-white",
  neutral: "bg-ink/10 text-muted",
};

export interface CounterProps extends HTMLAttributes<HTMLSpanElement> {
  color?: CounterColor;
}

export default function Counter({ color = "blood", className = "", ...props }: CounterProps) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded px-1 py-px text-[11px] font-bold leading-4 whitespace-nowrap ${COUNTER_COLORS[color]} ${className}`}
      {...props}
    />
  );
}
