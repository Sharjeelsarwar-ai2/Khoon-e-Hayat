import { useLang } from "../lib/i18n";

/**
 * Live ECG pill — the Gemini header telemetry badge. A small pale-pink
 * pill sitting to the right of the "Khoon-e-Hayat" wordmark, containing
 * a 32×14px ECG waveform (one classic QRS spike on a flat baseline)
 * that draws itself left to right and restarts, plus the word LIVE.
 * When a donor is confirmed, the line turns emerald green and the
 * label becomes LOCKED — the same state change Gemini's code makes.
 * Hidden on very small screens, like Gemini's.
 */
export default function EcgPill({ locked }: { locked: boolean }) {
  const { t } = useLang();
  return (
    <span
      className={`hidden items-center gap-1.5 rounded-full px-2 py-0.5 ring-1 sm:flex ${
        locked
          ? "border-emerald-200 bg-emerald-50/90 dark:border-emerald-800 dark:bg-emerald-950/60"
          : "border-blood/20 bg-blood-soft/90"
      }`}
      role="status"
      aria-label={locked ? t("ecg.locked") : t("ecg.live")}
    >
      <svg
        className="h-3.5 w-8"
        viewBox="0 0 48 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          className={`ecg-draw-path ${locked ? "ecg-stroke-locked" : "ecg-stroke-live"}`}
          d="M0 8 H12 L16 2 L20 14 L24 5 L28 8 H48"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`whitespace-nowrap font-mono text-[10px] font-bold ${
          locked ? "text-emerald-700 dark:text-emerald-300" : "text-blood-dark dark:text-red-300"
        }`}
      >
        {locked ? t("ecg.locked") : t("ecg.live")}
      </span>
    </span>
  );
}
