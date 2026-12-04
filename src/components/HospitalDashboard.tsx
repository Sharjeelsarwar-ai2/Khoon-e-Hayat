import { Building2 } from "lucide-react";
import type { EmergencyRequest, MatchResult } from "../types";
import { useLang } from "../lib/i18n";
import CrossMatchNote from "./CrossMatchNote";

export interface HospitalDashboardProps {
  request: EmergencyRequest | null;
  verifiedCount: number;
  rejectedCount: number;
  confirmed: MatchResult | null;
  escalated: boolean;
  radiusKm: number;
}

/** Active requests, confirmations, donor en route — the hospital's view. */
export default function HospitalDashboard({
  request,
  verifiedCount,
  rejectedCount,
  confirmed,
  escalated,
  radiusKm,
}: HospitalDashboardProps) {
  const { t } = useLang();
  return (
    <section id="hospital" className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ink/5 text-ink">
        <Building2 className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
        {t("hospital.kicker")}
      </p>
      <h2 className="mt-1 font-display text-xl">{t("hospital.title")}</h2>
      {request === null ? (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Active requests, confirmations, donors en route. Appears once a request comes in.
        </p>
      ) : (
        <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
          <li>
            <strong>{request.hospital}</strong>
          </li>
          <li className="text-muted">
            {request.bloodGroup} · {request.units} unit{request.units === 1 ? "" : "s"} ·{" "}
            {request.urgency}
          </li>
          <li className="text-muted">
            {verifiedCount} verified · {rejectedCount} rejected · searching within {radiusKm} km
          </li>
          <li className="text-muted">
            {confirmed
              ? `${confirmed.donor.name} confirmed — en route.`
              : escalated
                ? "Escalated — wider radius, desk alerted."
                : "Coordinator is contacting donors in priority order."}
          </li>
          {confirmed && request && (
            <li>
              <CrossMatchNote requestGroup={request.bloodGroup} donorGroup={confirmed.donor.bloodGroup} />
            </li>
          )}
        </ul>
      )}
      <a
        href="#/hospital"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        {t("common.viewFull")}
      </a>
    </section>
  );
}
