import { useEffect, useRef, useState } from "react";
import { Zap } from "lucide-react";
import { ESCALATION_WINDOW_MS, INITIAL_RADIUS_KM, widenRadius } from "../agents/escalation";
import { useLang } from "../lib/i18n";

export interface EscalationTimerProps {
  /** ms timestamp when the request started; null before any request. */
  startedAt: number | null;
  confirmed: boolean;
  escalated: boolean;
  radiusKm: number;
  onEscalate: () => void;
  /**
   * The dashboard panel links to the full page ("View full page").
   * On the full page itself the link would point at the page you are
   * already on, so the Escalation page passes false.
   */
  showViewFull?: boolean;
}

function fmt(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const RING_R = 30;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Escalation timer — the Gemini ring card. A circular countdown ring
 * (grey track, amber arc shrinking as time runs out, remaining time
 * in mono in the centre), heading "ESCALATION TIMER", and the honest
 * subtitle for our system: the radius widens from 25 km to 50 km
 * (×2) and the hospital desk is alerted. Below a divider: the live
 * radius box and the "Simulate No-Response" button, which wires to
 * the same widening logic as the timer. At zero the ring goes grey
 * at 00:00 and the Escalation agent flips to Escalated. Fires
 * onEscalate once when the window runs out.
 */
export default function EscalationTimer({ startedAt, confirmed, escalated, radiusKm, onEscalate, showViewFull = true }: EscalationTimerProps) {
  const { t } = useLang();
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);

  useEffect(() => {
    if (startedAt === null || confirmed) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startedAt, confirmed]);

  useEffect(() => {
    firedRef.current = false;
  }, [startedAt]);

  const remaining = startedAt === null ? ESCALATION_WINDOW_MS : ESCALATION_WINDOW_MS - (now - startedAt);
  const fraction = Math.max(0, Math.min(1, remaining / ESCALATION_WINDOW_MS));

  useEffect(() => {
    if (startedAt !== null && !confirmed && !escalated && remaining <= 0 && !firedRef.current) {
      firedRef.current = true;
      onEscalate();
    }
  }, [startedAt, confirmed, escalated, remaining, onEscalate]);

  return (
    <section className="rounded-2xl border border-line bg-cream p-5 shadow-soft">
      <div className="flex items-center gap-4">
        {/* Countdown ring — grey track, amber arc, mono time inside. */}
        <span className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center" aria-hidden="true">
          <svg className="h-[72px] w-[72px] -rotate-90" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={RING_R} fill="none" className="esc-track" strokeWidth="5" />
            <circle
              cx="36"
              cy="36"
              r={RING_R}
              fill="none"
              stroke={escalated ? undefined : "#f59e0b"}
              className={escalated ? "esc-arc-grey" : undefined}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={RING_C}
              strokeDashoffset={RING_C * (1 - fraction)}
            />
          </svg>
          <span className="absolute font-mono text-sm font-bold tabular-nums text-ink">
            {startedAt === null ? fmt(ESCALATION_WINDOW_MS) : fmt(remaining)}
          </span>
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-sm font-bold leading-tight">
            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
            {t("escalation.timerTitle")}
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-muted">
            {t("escalation.subtitle", { km: INITIAL_RADIUS_KM, km2: widenRadius(INITIAL_RADIUS_KM) })}
          </span>
        </span>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        {startedAt === null ? (
          <p className="text-sm leading-relaxed text-muted">{t("escalation.intro")}</p>
        ) : confirmed ? (
          <p className="text-sm leading-relaxed text-muted">{t("escalation.stoodDown")}</p>
        ) : escalated ? (
          <p className="text-sm leading-relaxed text-muted">
            {t("escalation.escalated", { km: radiusKm })}
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-muted">
            {t("escalation.countdown", { km: radiusKm, km2: radiusKm * 2 })}
          </p>
        )}
        <div className="mt-3 flex items-stretch gap-2.5">
          <span className="flex items-center rounded-xl bg-subtle px-3.5 py-2.5 text-xs font-semibold text-muted ring-1 ring-line">
            {t("escalation.radius", { km: radiusKm })}
          </span>
          <button
            type="button"
            onClick={onEscalate}
            disabled={startedAt === null || confirmed || escalated}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800 dark:hover:bg-amber-950"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            {t("escalation.simulate")}
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{t("escalation.simulateHint")}</p>
      </div>
      {showViewFull && (
        <a
          href="#/escalation"
          className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
        >
          {t("common.viewFull")}
        </a>
      )}
    </section>
  );
}
