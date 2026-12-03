import { Check, HeartHandshake, PhoneCall, X } from "lucide-react";
import type { MatchResult } from "../types";

export interface DonorCardProps {
  /** The donor the Coordinator is contacting right now (simulator). */
  contacting: MatchResult | null;
  /** The donor who accepted. */
  confirmed: MatchResult | null;
  /** The message shown on the donor's (simulated) phone. */
  message: string;
  onReply: (reply: "accepted" | "declined") => void;
  queuePosition: number;
  queueTotal: number;
  declinedCount: number;
}

/** City driving, ~30 km/h — an honest estimate, labelled as one. */
function etaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 30) * 60));
}

/**
 * Confirmed donor — and, while the Coordinator works, the donor-phone
 * simulator: the message the donor sees, and their reply. The donor is
 * seeded demo data; the reply is the demo's own choice, never a real
 * person's confirmation.
 */
export default function DonorCard({
  contacting,
  confirmed,
  message,
  onReply,
  queuePosition,
  queueTotal,
  declinedCount,
}: DonorCardProps) {
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ok/10 text-ok">
        <HeartHandshake className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Confirmed donor</p>
      <h2 className="mt-1 font-display text-xl">Donor card</h2>

      {confirmed ? (
        <>
          <p className="mt-3 rounded-xl bg-ok/10 px-3 py-2.5 text-sm font-semibold text-ok ring-1 ring-ok/25">
            {confirmed.donor.name} accepted — donor en route
          </p>
          <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
            <li>
              <strong>{confirmed.donor.bloodGroup}</strong> · {confirmed.donor.area},{" "}
              {confirmed.donor.city}
            </li>
            <li className="text-muted">
              {confirmed.distanceKm.toFixed(1)} km away · ETA about {etaMinutes(confirmed.distanceKm)}{" "}
              min (estimate)
            </li>
            <li className="text-muted">Seeded demo donor — no real person, no real phone number.</li>
          </ul>
        </>
      ) : contacting ? (
        <>
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-blood-soft/70 px-3 py-2 text-xs font-semibold text-blood ring-1 ring-blood/15">
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            Donor phone — simulator · {queuePosition} of {queueTotal} verified
            {declinedCount > 0 ? ` · ${declinedCount} declined` : ""}
          </p>
          <p className="mt-3 text-sm font-semibold">
            {contacting.donor.name} · {contacting.donor.bloodGroup} · {contacting.distanceKm.toFixed(1)}{" "}
            km away
          </p>
          <p className="mt-2 rounded-xl bg-white px-3 py-2.5 text-[13px] leading-relaxed text-muted ring-1 ring-line">
            {message}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onReply("accepted")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ok px-3 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Donor accepts
            </button>
            <button
              type="button"
              onClick={() => onReply("declined")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink/5 px-3 py-2.5 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-ink/10 active:scale-[0.98]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Donor declines
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">
            Tap the donor&apos;s reply — the Coordinator moves to the next donor on a decline.
          </p>
        </>
      ) : (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Verified donor, distance, ETA, “donor en route”. Appears once the Coordinator starts contacting
          donors.
        </p>
      )}
      <a
        href="#/donor"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        View full page →
      </a>
    </section>
  );
}
