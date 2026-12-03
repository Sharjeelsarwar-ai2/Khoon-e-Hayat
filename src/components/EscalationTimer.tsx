import { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { ESCALATION_WINDOW_MS } from "../agents/escalation";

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
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Escalation</p>
      <h2 className="mt-1 font-display text-xl">Escalation timer</h2>
      {startedAt === null ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Countdown to escalation — widen the radius, raise the urgency tier, alert the hospital desk.
        </p>
      ) : confirmed ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Donor confirmed — escalation stood down. No widening needed.
        </p>
      ) : escalated ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          <strong className="text-ink">Escalated.</strong> Radius widened to {radiusKm} km and the hospital
          desk was alerted. Contacting donors in the wider circle now.
        </p>
      ) : (
        <>
          <p className="mt-2 font-display text-4xl leading-none tabular-nums" aria-live="polite">
            {fmt(remaining)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            If no donor confirms in time, the radius widens from {radiusKm} km to {radiusKm * 2} km and the
            hospital desk is alerted.
          </p>
        </>
      )}
      <a
        href="#/escalation"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        View full page →
      </a>
    </section>
  );
}
