import { Building2 } from "lucide-react";
import type { RequestRecord } from "../types";
import { useLang } from "../lib/i18n";

export interface HospitalDeskProps {
  /** Every request submitted this session, latest first. */
  history: RequestRecord[];
  /** Verified donors for the current request. */
  verifiedCount: number;
  /** Rejected matches for the current request. */
  rejectedCount: number;
  /** Current search radius (km). */
  radiusKm: number;
}

const STATUS_STYLE: Record<RequestRecord["status"], string> = {
  searching: "bg-blood-soft text-blood ring-blood/20",
  confirmed: "bg-ok/10 text-ok ring-ok/25",
  escalated: "bg-warn/10 text-warn ring-warn/25",
  "no-donor": "bg-ink/5 text-muted ring-line",
};

const STATUS_LABEL: Record<RequestRecord["status"], string> = {
  searching: "Awaiting reply",
  confirmed: "Donor en route",
  escalated: "Escalated",
  "no-donor": "No donor in range",
};

/**
 * Hospital Desk — the hospital's view of the work, as a table, not a
 * summary card. Every number is real: the counts come from the Matcher,
 * the status from the pipeline, the confirmed name from the donor's own
 * reply. No invented timings, no made-up request IDs — the table only
 * ever shows requests actually submitted in this session.
 */
export default function HospitalDesk({ history, verifiedCount, rejectedCount, radiusKm }: HospitalDeskProps) {
  const { t } = useLang();
  // A confirmed request (donor en route) is still an active emergency —
  // it only leaves the active count when there is no donor at all.
  const activeCount = history.filter(
    (r) => r.status === "searching" || r.status === "escalated" || r.status === "confirmed",
  ).length;
  const confirmedCount = history.filter((r) => r.status === "confirmed").length;
  const totalRanked = verifiedCount + rejectedCount;
  const rulePass = totalRanked > 0 ? Math.round((verifiedCount / totalRanked) * 100) : 100;

  const kpis = [
    { value: String(activeCount), label: "Active emergency requests" },
    { value: `${verifiedCount}`, label: `Verified donors cleared · ${rulePass}% rule pass` },
    { value: String(confirmedCount), label: "Donors en route" },
    { value: `${radiusKm} km`, label: "Current search radius" },
  ];

  return (
    <div>
      {/* KPI strip — real numbers only. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-line bg-cream p-4 shadow-soft">
            <p className="font-display text-3xl leading-none">{kpi.value}</p>
            <p className="mt-2 text-[13px] leading-snug text-muted">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Request table — one row per submitted request, latest first. */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
        <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
          <Building2 className="h-5 w-5 text-blood" aria-hidden="true" />
          <h3 className="font-display text-xl">Requests</h3>
          <span className="ml-auto rounded-full bg-blood-soft px-2.5 py-1 text-xs font-semibold text-blood ring-1 ring-blood/15">
            {history.length} submitted
          </span>
        </div>
        {history.length === 0 ? (
          <p className="px-5 py-6 text-sm leading-relaxed text-muted">
            No requests yet. Submit a request — or pick a scenario — and it appears here with its live
            status, verified count, and confirmed donor.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-3 font-semibold">Request</th>
                  <th className="px-3 py-3 font-semibold">Hospital</th>
                  <th className="px-3 py-3 font-semibold">Need</th>
                  <th className="px-3 py-3 font-semibold">Verified</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Donor</th>
                </tr>
              </thead>
              <tbody>
                {history.map((r) => (
                  <tr key={r.id} className="border-b border-line/60 last:border-b-0">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-blood">
                      {r.id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-3 py-3 font-semibold">{r.hospital}</td>
                    <td className="px-3 py-3 text-muted">
                      {r.bloodGroup} · {r.units} unit{r.units === 1 ? "" : "s"} · {r.urgency}
                    </td>
                    <td className="px-3 py-3 text-muted">
                      {r.verifiedCount} verified · {r.rejectedCount} rejected
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${STATUS_STYLE[r.status]}`}
                      >
                        {STATUS_LABEL[r.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-semibold">
                      {r.confirmedName ? `${r.confirmedName} — en route` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        {t("donorPhone.seededNote")} The desk shows only requests submitted in this session.
      </p>
    </div>
  );
}
