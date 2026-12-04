import Chip, { type ChipColor } from "./Chip";

/**
 * KPI stat card — adapted from BoardUI's `stat-cards` plain variant
 * (label, display-size value, delta chip). The Gemini Hospital Desk
 * layout is: label on top, then a row with a big mono value on the
 * left and a small pill on the right. Every value here is real —
 * the card takes its numbers from the caller, never invented ones.
 */
export interface StatCardProps {
  label: string;
  value: string;
  valueTone?: "ink" | "emerald" | "blood";
  pill?: { text: string; color: ChipColor };
}

const VALUE_TONES: Record<NonNullable<StatCardProps["valueTone"]>, string> = {
  ink: "text-ink",
  emerald: "text-emerald-700 dark:text-emerald-400",
  blood: "text-blood",
};

export default function StatCard({ label, value, valueTone = "ink", pill }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-line bg-cream p-4 shadow-soft">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-2 flex items-baseline justify-between gap-2">
        <span className={`whitespace-nowrap font-mono text-xl font-extrabold tabular-nums sm:text-2xl ${VALUE_TONES[valueTone]}`}>
          {value}
        </span>
        {pill && (
          <Chip variant="bold" color={pill.color} className="shrink-0">
            {pill.text}
          </Chip>
        )}
      </p>
    </div>
  );
}
