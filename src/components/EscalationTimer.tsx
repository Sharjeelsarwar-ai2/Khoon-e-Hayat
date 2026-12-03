import { useEffect, useRef, useState } from "react";
import { Timer, Zap } from "lucide-react";
import { ESCALATION_WINDOW_MS } from "../agents/escalation";
import { useLang } from "../lib/i18n";

export interface EscalationTimerProps {
  /** ms timestamp when the request started; null before any request. */
  startedAt: number | null;
  confirmed: boolean;
  escalated: boolean;
  radiusKm: number;
  onEscalate: () => void;
}

function fmt(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Countdown + what happens if nobody answers. Fires onEscalate once when the window runs out. */
export default function EscalationTimer({ startedAt, confirmed, escalated, radiusKm, onEscalate }: EscalationTimerProps) {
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

  useEffect(() => {
    if (startedAt !== null && !confirmed && !escalated && remaining <= 0 && !firedRef.current) {
      firedRef.current = true;
      onEscalate();
    }
  }, [startedAt, confirmed, escalated, remaining, onEscalate]);

  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-warn/10 text-warn">
        <Timer className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
        {t("escalation.kicker")}
      </p>
      <h2 className="mt-1 font-display text-xl">{t("escalation.title")}</h2>
      {startedAt === null ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{t("escalation.intro")}</p>
      ) : confirmed ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{t("escalation.stoodDown")}</p>
      ) : escalated ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          {t("escalation.escalated", { km: radiusKm })}
        </p>
      ) : (
        <>
          <p className="mt-2 font-display text-4xl leading-none tabular-nums" aria-live="polite">
            {fmt(remaining)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("escalation.countdown", { km: radiusKm, km2: radiusKm * 2 })}
          </p>
          {/* Demo control — fire escalation now, with the timer's own logic. */}
          <button
            type="button"
            onClick={onEscalate}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-blood/10 px-3 py-2.5 text-[13px] font-semibold text-blood ring-1 ring-blood/25 transition hover:bg-blood hover:text-white active:scale-[0.98]"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            {t("escalation.simulate")}
          </button>
          <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
            {t("escalation.simulateHint")}
          </p>
        </>
      )}
      <a
        href="#/escalation"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        {t("common.viewFull")}
      </a>
    </section>
  );
}
