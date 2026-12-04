import { daysSince } from "../lib/bloodRules";
import { SEEDED_HOSPITALS, type SeededHospital } from "../lib/seed";
import { useLang } from "../lib/i18n";
import Chip from "./boardui/Chip";
import CrossMatchNote from "./CrossMatchNote";
import type { EmergencyRequest, MatchResult } from "../types";

/**
 * City driving, ~30 km/h — the same estimate the app uses everywhere
 * else (App + DonorCard), so the ETA here always matches the phone.
 */
function etaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 30) * 60));
}

export interface PriorityDonorProps {
  /** The first verified donor in the queue — the one the Coordinator
      contacts first. Null when no request has run yet, or when no
      verified donor exists for it. */
  donor: MatchResult | null;
  request: EmergencyRequest | null;
  /** The donor being contacted right now (null once someone confirms). */
  contacting: MatchResult | null;
  /** The donor who accepted. */
  confirmed: MatchResult | null;
  /** Replies so far — a declined priority donor reads "Declined". */
  replies: Record<string, "accepted" | "declined">;
  verifiedCount: number;
  rejectedCount: number;
  /** Hospitals for the city lookup — the Firestore-loaded registry
      when available, the local seed otherwise (identical data). */
  hospitals?: SeededHospital[];
}

/**
 * Priority Donor — Gemini's left-column card, with our real data.
 * The first verified donor in the queue: name, blood group, area,
 * distance + ETA, last donation, and the request's live counts.
 * Nothing here is invented: the donor is the head of the Matcher's
 * queue, the distance is the real haversine distance from the
 * hospital, the ETA is the app's own driving estimate, and the last
 * donation comes from the seed record. The donor is seeded data, so
 * the card says "Seeded donor" — never "Demo Donor".
 */
export default function PriorityDonor({
  donor,
  request,
  contacting,
  confirmed,
  replies,
  verifiedCount,
  rejectedCount,
  hospitals = SEEDED_HOSPITALS,
}: PriorityDonorProps) {
  const { t } = useLang();

  // The pill follows the priority donor's own state: confirmed when
  // they accept, declined when they turn the Coordinator down, and
  // awaiting reply while their phone is ringing (contacting).
  let pillColor: "neutral" | "emerald" | "rose" | "amber" = "amber";
  let pillLabel = t("priority.awaitingReply");
  if (!donor) {
    pillColor = "neutral";
    pillLabel = t("priority.noRequest");
  } else if (confirmed?.donor.id === donor.donor.id) {
    pillColor = "emerald";
    pillLabel = t("priority.confirmed");
  } else if (replies[donor.donor.id] === "declined") {
    pillColor = "rose";
    pillLabel = t("priority.declined");
  } else if (contacting?.donor.id !== donor.donor.id) {
    // Not reached yet (the matching/verifying window) — the
    // Coordinator is about to call, so the reply is still awaited.
    pillColor = "amber";
    pillLabel = t("priority.awaitingReply");
  }

  const heading = (
    <div className="flex items-center justify-between gap-2">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
        {t("priority.title")}
      </p>
      <Chip variant="bold" color={pillColor}>
        {pillLabel}
      </Chip>
    </div>
  );

  // No request yet, or no verified donor for it — the empty state.
  // No donor row, no invented donor.
  if (!donor || !request) {
    return (
      <section
        className="rounded-3xl border border-line bg-cream p-5 shadow-soft"
        aria-label={t("priority.title")}
      >
        {heading}
        <p className="mt-3 text-sm leading-relaxed text-muted">{t("priority.empty")}</p>
      </section>
    );
  }

  const initials = donor.donor.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const days = daysSince(donor.donor.lastDonationDate, new Date());
  const lastDonatedLabel =
    days === null
      ? t("priority.neverDonated")
      : days === 0
        ? t("priority.lastDonatedToday")
        : t("priority.lastDonatedDays", { n: days });
  const hospitalCity =
    hospitals.find((h) => h.name === request.hospital)?.city ?? donor.donor.city;

  return (
    <section
      className="rounded-3xl border border-line bg-cream p-5 shadow-soft"
      aria-label={t("priority.title")}
    >
      {heading}

      <div className="mt-4 flex items-start gap-3">
        {/* Dark disc avatar with the donor's initials, like Gemini's. */}
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white dark:bg-slate-700 dark:ring-1 dark:ring-white/20"
          aria-hidden="true"
        >
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[15px] font-bold leading-snug">{donor.donor.name}</span>
            <span className="rounded-md border border-blood/40 px-1.5 py-0.5 text-[11px] font-bold text-blood">
              {donor.donor.bloodGroup}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {donor.donor.area}, {donor.donor.city}
          </span>
        </span>
        <span className="ml-auto shrink-0 text-right">
          <span className="block font-mono text-sm font-bold tabular-nums">
            {donor.distanceKm.toFixed(1)} km
          </span>
          <span className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {t("priority.eta", { n: etaMinutes(donor.distanceKm) })}
          </span>
        </span>
      </div>

      <CrossMatchNote
        requestGroup={request?.bloodGroup}
        donorGroup={donor.donor.bloodGroup}
        className="mt-2"
      />

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
        <p className="text-muted">
          {t("priority.lastDonated")}:{" "}
          <span className="font-semibold text-ink">{lastDonatedLabel}</span>
        </p>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800">
          {t("priority.seeded")}
        </span>
      </div>

      <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-muted">
        {hospitalCity} — {request.hospital}
        <span className="mx-1.5" aria-hidden="true">
          ·
        </span>
        {t("priority.counts", { n: verifiedCount, m: rejectedCount })}
      </p>
    </section>
  );
}
