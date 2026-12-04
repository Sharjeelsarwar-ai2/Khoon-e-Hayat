import { Building2 } from "lucide-react";
import type { RequestRecord } from "../types";
import { useLang } from "../lib/i18n";
import StatCard from "./boardui/StatCard";
import Chip from "./boardui/Chip";

export interface HospitalDeskProps {
  /** Every request submitted this session, latest first. */
  history: RequestRecord[];
  /** Verified donors for the current request. */
  verifiedCount: number;
  /** Rejected matches for the current request. */
  rejectedCount: number;
  /** Current search radius (km). */
  radiusKm: number;
  /** Inspect a row on the Live Map — switches to Live Dispatch and re-runs that request. */
  onInspect?: (record: RequestRecord) => void;
  /** History is loaded from Firestore (persistent across reloads)
      rather than this session only — changes the honesty line. */
  persistent?: boolean;
}

const STATUS_LABEL: Record<RequestRecord["status"], string> = {
  searching: "Awaiting reply",
  confirmed: "Donor en route",
  escalated: "Escalated",
  "no-donor": "No donor in range",
};

const URGENCY_STYLE: Record<RequestRecord["urgency"], string> = {
  critical: "font-bold text-blood",
  urgent: "font-semibold text-ink",
  scheduled: "text-muted",
};

/**
 * Hospital Desk — the hospital's view of the work, as the Gemini page
 * structures it: a KPI strip (BoardUI StatCards), a requests table
 * card (BoardUI dashboard-table styling, 6 columns, rows clickable
 * to inspect on the Live Map), and the National Context strip.
 * Every number is real: the counts come from the Matcher, the status
 * from the pipeline, the confirmed name and ETA from the donor's own
 * reply. No invented timings, no made-up request IDs — the table only
 * ever shows requests actually submitted in this session. There is
 * no Desk Notes box — Gemini has none either.
 */
export default function HospitalDesk({ history, verifiedCount, rejectedCount, radiusKm, onInspect, persistent = false }: HospitalDeskProps) {
  const { t } = useLang();
  // A confirmed request (donor en route) is still an active emergency —
  // it only leaves the active count when there is no donor at all.
  const activeCount = history.filter(
    (r) => r.status === "searching" || r.status === "escalated" || r.status === "confirmed",
  ).length;
  const criticalCount = history.filter(
    (r) => (r.status === "searching" || r.status === "escalated" || r.status === "confirmed") && r.urgency === "critical",
  ).length;
  const confirmedCount = history.filter((r) => r.status === "confirmed").length;
  const totalRanked = verifiedCount + rejectedCount;
  const rulePass = totalRanked > 0 ? Math.round((verifiedCount / totalRanked) * 100) : 100;

  return (
    <div>
      {/* KPI strip — real numbers only (BoardUI StatCards). */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t("desk.kpi.active")}
          value={String(activeCount)}
          pill={
            criticalCount > 0
              ? { text: t("desk.kpi.critical", { n: criticalCount }), color: "rose" }
              : { text: t("desk.kpi.noneCritical"), color: "neutral" }
          }
        />
        <StatCard
          label={t("desk.kpi.verified")}
          value={String(verifiedCount)}
          valueTone="emerald"
          pill={{ text: t("desk.kpi.rulePass", { n: rulePass }), color: "emerald" }}
        />
        <StatCard
          label={t("desk.kpi.enroute")}
          value={String(confirmedCount)}
          valueTone="blood"
          pill={
            confirmedCount > 0
              ? { text: t("desk.kpi.liveEta"), color: "amber" }
              : { text: t("desk.kpi.noneYet"), color: "neutral" }
          }
        />
        <StatCard
          label={t("desk.kpi.radius")}
          value={`${radiusKm} km`}
          pill={{ text: t("desk.kpi.maxRadius"), color: "neutral" }}
        />
      </div>

      {/* Requests table — one row per submitted request, latest first. */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-cream shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <span>
            <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
              <Building2 className="h-4 w-4 text-blood" aria-hidden="true" />
              {t("desk.tableTitle")}
            </h3>
            <p className="mt-0.5 text-xs text-muted">{t("desk.tableSubtitle")}</p>
          </span>
          <span className="rounded-lg bg-subtle px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-line">
            {t("desk.clickRow")}
          </span>
        </div>
        {history.length === 0 ? (
          <p className="px-5 py-6 text-sm leading-relaxed text-muted">{t("desk.empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-subtle text-[11px] font-bold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">{t("desk.col.request")}</th>
                  <th className="px-4 py-3">{t("desk.col.hospital")}</th>
                  <th className="px-4 py-3">{t("desk.col.blood")}</th>
                  <th className="px-4 py-3">{t("desk.col.urgency")}</th>
                  <th className="px-4 py-3">{t("desk.col.donor")}</th>
                  <th className="px-4 py-3">{t("desk.col.status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => onInspect?.(r)}
                    className={onInspect ? "cursor-pointer transition hover:bg-subtle/70" : ""}
                    title={onInspect ? t("desk.clickRow") : undefined}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blood">
                      {r.id.slice(-6).toUpperCase()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">{r.hospital}</td>
                    <td className="px-4 py-3">
                      <Chip variant="bold" color="rose">
                        {r.bloodGroup}
                      </Chip>{" "}
                      <span className="text-muted">· {r.units}u</span>
                    </td>
                    <td className={`px-4 py-3 ${URGENCY_STYLE[r.urgency]}`}>
                      {r.urgency === "critical"
                        ? t("urgency.criticalShort")
                        : r.urgency === "urgent"
                          ? t("urgency.urgentShort")
                          : t("urgency.scheduledShort")}
                    </td>
                    <td className="px-4 py-3 font-semibold text-ink">
                      {r.confirmedName ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Chip variant="bold" color={r.status === "confirmed" ? "emerald" : r.status === "no-donor" ? "neutral" : "amber"}>
                        {STATUS_LABEL[r.status]}
                      </Chip>{" "}
                      <span className="font-mono text-[11px] tabular-nums text-muted">
                        {r.status === "confirmed" && r.etaMin != null ? `${r.etaMin} min` : "—"}
                      </span>
                      {r.recurring && r.nextDueDate ? (
                        <span className="mt-1.5 block">
                          <Chip variant="bold" color="teal">
                            {t("desk.recurring")}
                          </Chip>{" "}
                          <span className="text-[11px] font-semibold text-muted">
                            {t("desk.nextDue", {
                              date: new Date(r.nextDueDate).toLocaleDateString([], {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              }),
                            })}
                          </span>
                        </span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* National Context strip — the verified Pakistan numbers. */}
      <div className="mt-4 grid grid-cols-1 items-center gap-4 rounded-2xl border border-line bg-cream p-5 shadow-soft md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blood">
            {t("desk.contextLabel")}
          </p>
          <p className="mt-0.5 text-sm font-bold text-ink">{t("desk.contextTitle")}</p>
        </div>
        {[
          { value: "5M+", label: t("desk.context.annual") },
          { value: "<25%", label: t("desk.context.voluntary"), tone: "text-blood" },
          { value: "~100,000", label: t("desk.context.thalassemia") },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-line bg-subtle p-3">
            <p className={`font-mono text-lg font-extrabold tabular-nums ${stat.tone ?? "text-ink"}`}>
              {stat.value}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">{stat.label}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-muted">
        {t("donorPhone.seededNote")} {persistent ? t("desk.persistent") : t("desk.onlySession")}
      </p>
    </div>
  );
}
