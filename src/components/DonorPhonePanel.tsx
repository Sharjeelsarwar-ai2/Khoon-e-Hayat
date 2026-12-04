import { PhoneCall } from "lucide-react";
import type { BloodGroup, MatchResult } from "../types";
import { useLang } from "../lib/i18n";
import CrossMatchNote from "./CrossMatchNote";

/**
 * The Coordinator's moment, shown not hidden: who is being contacted
 * right now, where they sit in the verified queue — and, like the
 * Rejected / Escalation / Hospital boxes, a "View full page" link
 * below that opens the dedicated Donor page (#/donor).
 */
export default function DonorPhonePanel({
  contacting,
  confirmed,
  queuePosition,
  queueTotal,
  requestGroup,
}: {
  contacting: MatchResult | null;
  confirmed: MatchResult | null;
  queuePosition: number;
  queueTotal: number;
  /** The requested blood group — so a cross-match donor can be labelled as one. */
  requestGroup?: BloodGroup | null;
}) {
  const { t } = useLang();
  return (
    <section className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood/10 text-blood">
        <PhoneCall className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
        {t("donorPanel.kicker")}
      </p>
      <h2 className="mt-1 font-display text-xl">{t("donorPanel.title")}</h2>
      {confirmed ? (
        <>
          <p className="mt-1.5 text-sm font-semibold leading-relaxed">
            {t("donorPanel.confirmedLine", { name: confirmed.donor.name })}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">
            {confirmed.donor.bloodGroup} · {confirmed.donor.area}, {confirmed.donor.city}
          </p>
          <CrossMatchNote
            requestGroup={requestGroup}
            donorGroup={confirmed.donor.bloodGroup}
            className="mt-1"
          />
        </>
      ) : contacting ? (
        <>
          <p className="mt-1.5 text-sm font-semibold leading-relaxed">
            {t("donorPanel.contactingLine", {
              name: contacting.donor.name,
              position: queuePosition,
              total: queueTotal,
            })}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{t("donorPanel.awaiting")}</p>
        </>
      ) : (
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{t("donorPanel.empty")}</p>
      )}
      <a
        href="#/donor"
        className="mt-3 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
      >
        {t("common.viewFull")}
      </a>
    </section>
  );
}
