import { Timer } from "lucide-react";

/** Countdown + what happens if nobody answers. Build day. */
export default function EscalationTimer() {
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-warn/10 text-warn">
        <Timer className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Escalation</p>
      <h2 className="mt-1 font-display text-xl">Escalation timer</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Countdown to escalation — widen the radius, raise the urgency tier, alert the hospital desk. Wires
        up on build day.
      </p>
    </section>
  );
}
