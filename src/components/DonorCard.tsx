import { HeartHandshake } from "lucide-react";

/** Verified donor, distance, ETA. Build day. */
export default function DonorCard() {
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ok/10 text-ok">
        <HeartHandshake className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Confirmed donor</p>
      <h2 className="mt-1 font-display text-xl">Donor card</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Verified donor, distance, ETA, “donor en route”. Wires up on build day.
      </p>
    </section>
  );
}
