import { AlarmClock, Check, Inbox, PhoneCall, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { useLang } from "../lib/i18n";

type AgentStep = {
  key: "intake" | "matcher" | "verifier" | "coordinator" | "escalation";
  detail: string;
  icon: LucideIcon;
};

const STEPS: AgentStep[] = [
  { key: "intake", detail: "Parses the request — group, hospital, urgency, units", icon: Inbox },
  { key: "matcher", detail: "Ranks donors by compatibility, distance, last donation", icon: Users },
  { key: "verifier", detail: "Checks every pick — rejects bad matches on screen", icon: ShieldCheck },
  { key: "coordinator", detail: "Contacts donors in priority order, books the slot", icon: PhoneCall },
  { key: "escalation", detail: "No answer in time — widens the radius, alerts the desk", icon: AlarmClock },
];

export type AgentStatus = "waiting" | "queued" | "working" | "done";

export interface AgentTraceProps {
  /** -1 = idle, 0–4 = the agent working right now. */
  activeIndex: number;
  /** The pipeline ran to its end (confirmed, or no donor in range). */
  completed: boolean;
  /** Per-agent detail text — overrides the static description. */
  details: string[];
  /** Per-agent status. */
  statuses: AgentStatus[];
  /** Show the "Open Donor Phone" jump when the Coordinator is in the spotlight. */
  showDonorPhone?: boolean;
  /** Switch the product view to the Donor Phone (instead of an anchor). */
  onOpenDonorPhone?: () => void;
}

/**
 * Agent activity — a VERTICAL timeline, so anyone can see the agents
 * working step by step, top to bottom. Each agent is a row: icon,
 * name, live status, and what it is doing right now. The agent that
 * is working is highlighted in blood red with a pulsing dot; finished
 * agents get a green check; waiting ones stay muted. The Coordinator
 * row carries the "Open Donor Phone" jump when it is working.
 */
export default function AgentTrace({
  activeIndex,
  completed,
  details,
  statuses,
  showDonorPhone,
  onOpenDonorPhone,
}: AgentTraceProps) {
  const { t } = useLang();
  const isIdle = activeIndex === -1;

  const statusLabel = (s: AgentStatus) =>
    s === "waiting"
      ? t("status.waiting")
      : s === "queued"
        ? t("status.queued")
        : s === "working"
          ? t("status.working")
          : t("status.done");

  return (
    <section id="agents" className="rounded-3xl border border-line bg-cream p-6 shadow-soft" aria-label="Agent trace">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">{t("agents.kicker")}</p>
      <h2 className="mt-1 font-display text-2xl leading-snug">{t("agents.heading")}</h2>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        {isIdle ? t("agents.idle") : completed ? t("agents.complete") : t("agents.running")}
      </p>

      {/* Vertical activity timeline — one row per agent, top to bottom. */}
      <ol className="relative mt-5 space-y-3">
        <span className="absolute bottom-6 left-[22px] top-6 w-px bg-line" aria-hidden="true" />
        {STEPS.map((step, i) => {
          const status = statuses[i];
          const isActive = i === activeIndex;
          const isDone = status === "done";
          const Icon = step.icon;
          return (
            <li
              key={step.key}
              className={`relative flex gap-3 rounded-2xl p-3 transition ${
                isActive ? "bg-blood-soft/70 ring-1 ring-blood/15" : ""
              }`}
            >
              <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    isActive
                      ? "bg-blood text-white shadow-glow"
                      : isDone
                        ? "bg-ok text-white"
                        : "bg-white text-muted ring-1 ring-line"
                  }`}
                >
                  {isDone && !isActive ? (
                    <Check className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                {isActive && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood opacity-60" />
                    <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-blood ring-2 ring-cream" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">
                    {i + 1}. {t(`agent.${step.key}`)}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isActive
                        ? "bg-blood text-white"
                        : isDone
                          ? "bg-ok/10 text-ok"
                          : "bg-ink/5 text-muted"
                    }`}
                  >
                    {statusLabel(status)}
                  </span>
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted">{details[i]}</span>
                {showDonorPhone && step.key === "coordinator" && isActive && (
                  <button
                    type="button"
                    onClick={onOpenDonorPhone}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blood px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-blood-dark"
                  >
                    {t("agents.openDonorPhone")}
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
