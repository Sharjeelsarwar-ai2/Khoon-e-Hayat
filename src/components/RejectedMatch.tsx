import { XCircle } from "lucide-react";

/** The verify moment, shown not hidden: rejected match + reason. Build day. */
export default function RejectedMatch() {
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood/10 text-blood">
        <XCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Verifier</p>
      <h2 className="mt-1 font-display text-xl">Rejected matches</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        Bad matches appear here with their reason — e.g. “Donated 6 weeks ago — under 3 months”. Wires up on
        build day.
      </p>
    </section>
  );
}
