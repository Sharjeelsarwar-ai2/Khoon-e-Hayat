import { AlarmClock, Building2, Check, HeartHandshake, PhoneCall, Timer, XCircle } from "lucide-react";
import EscalationTimer from "./EscalationTimer";
import DonorCard from "./DonorCard";
import HospitalDesk from "./HospitalDesk";
import StatCard from "./boardui/StatCard";
import { useLang } from "../lib/i18n";
import { SEEDED_HOSPITALS, type SeededHospital } from "../lib/seed";
import { ESCALATION_WINDOW_MS, INITIAL_RADIUS_KM, MAX_RADIUS_KM } from "../agents/escalation";
import type { BloodGroup, EmergencyRequest, MatchResult, RequestRecord } from "../types";

/**
 * The four panels as their own small pages — every record on screen,
 * nothing truncated behind a "+ N more". Reached from the dashboard
 * cards ("View full page") via hash routes (#/rejected, #/escalation,
 * #/donor, #/hospital). They share the live App state, so the data is
 * the same request the dashboard is showing.
 */

function PageShell({
  kicker,
  title,
  intro,
  children,
}: {
  kicker: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page-in mx-auto w-full max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <a
        href="#/"
        className="inline-flex items-center gap-1.5 rounded-full border border-blood/30 bg-cream px-4 py-2 text-sm font-semibold text-blood-dark transition-colors hover:bg-blood-soft dark:text-red-300"
      >
        ← Back to dashboard
      </a>
      <header className="mt-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">{kicker}</p>
        <h1 className="mt-1 font-display text-4xl leading-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{intro}</p>
      </header>
      <div className="mt-6">{children}</div>
      <p className="mt-8 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
        Donor registry is seeded demo data — no real people, no real phone numbers.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function RejectedPage({
  rejected,
  totalRanked,
}: {
  rejected: MatchResult[];
  totalRanked: number;
}) {
  const { t } = useLang();
  const rulePass = totalRanked > 0 ? Math.round(((totalRanked - rejected.length) / totalRanked) * 100) : 100;
  return (
    <PageShell
      kicker="Verifier"
      title="Rejected matches"
      intro="Every donor the Verifier turned down, with the reason on screen. A rejection is a safety decision, never a dead end — the Matcher keeps going down the list."
    >
      <div className="panel-in grid grid-cols-2 gap-3 sm:grid-cols-3" style={{ animationDelay: "0ms" }}>
        <StatCard label={t("pageStats.rejected")} value={String(rejected.length)} valueTone="blood" />
        <StatCard label={t("pageStats.ranked")} value={String(totalRanked)} />
        <StatCard label={t("pageStats.rulePass")} value={`${rulePass}%`} valueTone="emerald" />
      </div>
      {rejected.length === 0 ? (
        <div
          className="panel-in mt-4 rounded-3xl border border-line bg-cream p-6 shadow-soft"
          style={{ animationDelay: "80ms" }}
        >
          <p className="text-sm leading-relaxed text-muted">
            Nothing rejected yet. Bad matches appear here with their reason — e.g. “Donated 6 weeks ago —
            under 3 months” or “Health flag: recent illness”.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {rejected.map((m, i) => (
            <li
              key={m.donor.id}
              className="panel-in rounded-2xl border border-line bg-cream p-4 shadow-soft"
              style={{ animationDelay: `${80 + Math.min(i, 5) * 60}ms` }}
            >
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <XCircle className="h-4 w-4 shrink-0 text-blood" aria-hidden="true" />
                  {m.donor.name} · {m.donor.bloodGroup}
                  <span className="font-normal text-muted">
                    · {m.distanceKm.toFixed(1)} km · {m.donor.area}, {m.donor.city}
                  </span>
                </p>
                <p className="mt-1 pl-6 text-sm leading-relaxed text-muted">{m.rejectedReason}</p>
              </li>
            ))}
          </ul>
      )}
    </PageShell>
  );
}

/* ------------------------------------------------------------------ */

export function EscalationPage({
  startedAt,
  confirmed,
  escalated,
  radiusKm,
  onEscalate,
}: {
  startedAt: number | null;
  confirmed: boolean;
  escalated: boolean;
  radiusKm: number;
  onEscalate: () => void;
}) {
  const { t } = useLang();
  const state = confirmed
    ? t("pageStats.stoodDown")
    : escalated
      ? t("pageStats.escalated")
      : startedAt !== null
        ? t("pageStats.monitoring")
        : t("pageStats.armed");
  const stateTone = escalated ? "blood" : confirmed ? "emerald" : "ink";
  return (
    <PageShell
      kicker="Escalation"
      title="Escalation"
      intro="The safety net. If no donor confirms inside the window, the radius widens and the hospital desk is alerted — so a request never silently dies."
    >
      <div className="panel-in grid grid-cols-2 gap-3 sm:grid-cols-3" style={{ animationDelay: "0ms" }}>
        <StatCard label={t("pageStats.radiusNow")} value={`${radiusKm} km`} />
        <StatCard label={t("pageStats.window")} value={`${ESCALATION_WINDOW_MS / 60000}:00`} />
        <StatCard label={t("pageStats.state")} value={state} valueTone={stateTone} />
      </div>
      <div className="panel-in mt-4" style={{ animationDelay: "80ms" }}>
        <EscalationTimer
          startedAt={startedAt}
          confirmed={confirmed}
          escalated={escalated}
          radiusKm={radiusKm}
          onEscalate={onEscalate}
          showViewFull={false}
        />
      </div>
      <div
        className="panel-in mt-4 rounded-3xl border border-line bg-cream p-6 shadow-soft"
        style={{ animationDelay: "160ms" }}
      >
        <h2 className="font-display text-xl">How escalation works</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
          <li>
            <strong className="text-ink">The window is 5 minutes.</strong> The Coordinator contacts verified
            donors in priority order; each donor answers on their (simulated) phone.
          </li>
          <li>
            <strong className="text-ink">No answer in time?</strong> The search radius widens from{" "}
            {INITIAL_RADIUS_KM} km, doubling each time (25 → 50 → 100 → 200 → 400 → 800 → 1600 km), and
            the hospital desk is alerted.
          </li>
          <li>
            <strong className="text-ink">Maximum reach is {MAX_RADIUS_KM} km</strong> — the whole country.
            If still nobody can come, the request is marked no-donor-in-range and the desk takes over.
          </li>
          <li>
            <strong className="text-ink">A donor confirms in time?</strong> Escalation stands down. Its
            standby duty is done, and the trace shows all five agents complete.
          </li>
        </ul>
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-blood-soft/70 px-3 py-2.5 text-sm font-semibold text-blood ring-1 ring-blood/15">
          <Timer className="h-4 w-4 shrink-0" aria-hidden="true" />
          Current search radius: {radiusKm} km{escalated ? " — widened by escalation" : " (starting radius)"}
        </p>
      </div>
    </PageShell>
  );
}

/* ------------------------------------------------------------------ */

export function DonorPage({
  contacting,
  confirmed,
  message,
  onReply,
  queuePosition,
  queueTotal,
  declinedCount,
  verified,
  replies,
  hospitalName,
  requestGroup,
}: {
  contacting: MatchResult | null;
  confirmed: MatchResult | null;
  message: string;
  onReply: (reply: "accepted" | "declined") => void;
  queuePosition: number;
  queueTotal: number;
  declinedCount: number;
  verified: MatchResult[];
  replies: Record<string, "accepted" | "declined">;
  hospitalName?: string;
  /** The requested blood group — so a cross-match donor can be labelled as one. */
  requestGroup?: BloodGroup | null;
}) {
  const { t } = useLang();
  const contacted = declinedCount + (contacting ? 1 : 0) + (confirmed ? 1 : 0);
  return (
    <PageShell
      kicker="Confirmed donor"
      title="Donor card"
      intro="The donor the Coordinator is talking to — the message on their phone, their reply, and the whole verified queue in priority order."
    >
      <div className="panel-in grid grid-cols-2 gap-3 sm:grid-cols-4" style={{ animationDelay: "0ms" }}>
        <StatCard label={t("pageStats.verified")} value={String(verified.length)} valueTone="emerald" />
        <StatCard label={t("pageStats.contacted")} value={String(contacted)} />
        <StatCard label={t("pageStats.confirmed")} value={confirmed ? "1" : "0"} valueTone="emerald" />
        <StatCard label={t("pageStats.declined")} value={String(declinedCount)} valueTone="blood" />
      </div>
      <div className="panel-in mt-4" style={{ animationDelay: "80ms" }}>
        <DonorCard
          contacting={contacting}
          confirmed={confirmed}
          message={message}
          onReply={onReply}
          queuePosition={queuePosition}
          queueTotal={queueTotal}
          declinedCount={declinedCount}
          hospitalName={hospitalName}
          requestGroup={requestGroup}
        />
      </div>
      <div
        className="panel-in mt-4 rounded-3xl border border-line bg-cream p-6 shadow-soft"
        style={{ animationDelay: "160ms" }}
      >
        <h2 className="flex items-center gap-2 font-display text-xl">
          <PhoneCall className="h-5 w-5 text-blood" aria-hidden="true" />
          Verified queue — {verified.length} donor{verified.length === 1 ? "" : "s"} in priority order
        </h2>
        {verified.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            No verified donors yet. The queue appears once the Matcher and Verifier finish a request.
          </p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {verified.map((m, i) => {
              const status = confirmed?.donor.id === m.donor.id
                ? "accepted"
                : replies[m.donor.id] === "declined"
                  ? "declined"
                  : contacting?.donor.id === m.donor.id
                    ? "contacting"
                    : "queued";
              return (
                <li
                  key={m.donor.id}
                  className="panel-in flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-cream px-4 py-3 ring-1 ring-line"
                  style={{ animationDelay: `${200 + Math.min(i, 5) * 60}ms` }}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blood-soft font-mono text-xs font-bold text-blood">
                    {i + 1}
                  </span>
                  <span className="text-sm font-semibold">
                    {m.donor.name} · {m.donor.bloodGroup}
                  </span>
                  <span className="text-sm text-muted">
                    {m.distanceKm.toFixed(1)} km · {m.donor.area}, {m.donor.city}
                  </span>
                  <span
                    className={
                      status === "accepted"
                        ? "ml-auto rounded-full bg-ok/10 px-2.5 py-1 text-xs font-semibold text-ok ring-1 ring-ok/25"
                        : status === "declined"
                          ? "ml-auto rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold text-muted ring-1 ring-line"
                          : status === "contacting"
                            ? "ml-auto rounded-full bg-blood-soft px-2.5 py-1 text-xs font-semibold text-blood ring-1 ring-blood/20"
                            : "ml-auto rounded-full bg-cream px-2.5 py-1 text-xs font-semibold text-muted ring-1 ring-line"
                    }
                  >
                    {status === "accepted"
                      ? "Accepted — en route"
                      : status === "declined"
                        ? "Declined"
                        : status === "contacting"
                          ? "Contacting now"
                          : "Queued"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-4 text-[13px] leading-relaxed text-muted">
          The Coordinator works down this list in order. A decline moves to the next donor; when the list
          runs out, Escalation widens the radius. Seeded donors — no real people, no real phone
          numbers.
        </p>
      </div>
    </PageShell>
  );
}

/* ------------------------------------------------------------------ */

export function HospitalPage({
  request,
  verifiedCount,
  rejectedCount,
  confirmed,
  escalated,
  radiusKm,
  history,
  hospitals = SEEDED_HOSPITALS,
  persistent = false,
}: {
  request: EmergencyRequest | null;
  verifiedCount: number;
  rejectedCount: number;
  confirmed: MatchResult | null;
  escalated: boolean;
  radiusKm: number;
  history: RequestRecord[];
  /** Hospitals in the network — the Firestore-loaded registry when
      available, the local seed otherwise (identical data). */
  hospitals?: SeededHospital[];
  /** History is loaded from Firestore (persistent across reloads). */
  persistent?: boolean;
}) {
  return (
    <PageShell
      kicker="Hospital view"
      title="Hospital dashboard"
      intro="What the receiving hospital sees: the active request, how many donors are verified and rejected, and whether a donor is on the way."
    >
      <div className="panel-in" style={{ animationDelay: "0ms" }}>
        <HospitalDesk
          history={history}
          verifiedCount={verifiedCount}
          rejectedCount={rejectedCount}
          radiusKm={radiusKm}
          persistent={persistent}
        />
      </div>
      <div
        className="panel-in mt-4 rounded-3xl border border-line bg-cream p-6 shadow-soft"
        style={{ animationDelay: "80ms" }}
      >
        {request === null ? (
          <p className="text-sm leading-relaxed text-muted">
            No active request yet. Once a request comes in, this page shows the hospital, the blood group and
            units needed, the urgency, and the live counts.
          </p>
        ) : (
          <ul className="space-y-2 text-sm leading-relaxed">
            <li>
              <strong className="text-base">{request.hospital}</strong>
            </li>
            <li className="text-muted">
              {request.bloodGroup} · {request.units} unit{request.units === 1 ? "" : "s"} ·{" "}
              {request.urgency} · requested{" "}
              {new Date(request.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </li>
            <li className="text-muted">
              {verifiedCount} verified · {rejectedCount} rejected · searching within {radiusKm} km
            </li>
            {request.recurring && request.nextDueDate ? (
              <li className="font-semibold text-teal-700 dark:text-teal-300">
                Recurring — next transfusion due{" "}
                {new Date(request.nextDueDate).toLocaleDateString([], {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </li>
            ) : null}
            <li className="font-semibold text-ink">
              {confirmed
                ? `${confirmed.donor.name} confirmed — en route.`
                : escalated
                  ? "Escalated — wider radius, hospital desk alerted."
                  : "Coordinator is contacting donors in priority order."}
            </li>
          </ul>
        )}
      </div>
      <div
        className="panel-in mt-4 rounded-3xl border border-line bg-cream p-6 shadow-soft"
        style={{ animationDelay: "160ms" }}
      >
        <h2 className="flex items-center gap-2 font-display text-xl">
          <Building2 className="h-5 w-5 text-blood" aria-hidden="true" />
          Hospitals in the network — {hospitals.length}
        </h2>
        <ul className="mt-4 space-y-2.5">
          {hospitals.map((h) => (
            <li key={h.id} className="rounded-2xl bg-cream px-4 py-3 ring-1 ring-line">
              <p className="text-sm font-semibold">{h.name}</p>
              <p className="mt-0.5 text-sm text-muted">{h.city}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-[13px] leading-relaxed text-muted">
          <AlarmClock className="h-4 w-4 shrink-0" aria-hidden="true" />
          The hospital desk is alerted automatically if escalation fires or no donor can be found in range.
        </p>
      </div>
      <p
        className="panel-in mt-4 flex items-center gap-2 rounded-2xl bg-ok/10 px-4 py-3 text-sm font-semibold text-ok ring-1 ring-ok/25"
        style={{ animationDelay: "240ms" }}
      >
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />
        Every confirmation on this page is simulated — a seeded donor, never a real person.
      </p>
    </PageShell>
  );
}
