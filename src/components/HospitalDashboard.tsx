import { Building2 } from "lucide-react";

/** Active requests, confirmations, donor en route. Build day. */
export default function HospitalDashboard() {
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink/5 text-ink">
        <Building2 className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Hospital view</p>
      <h2 className="mt-1 font-display text-xl">Hospital dashboard</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Active requests, confirmations, donors en route. Wires up on build day.
      </p>
    </section>
  );
}
