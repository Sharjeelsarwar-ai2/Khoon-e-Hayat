import { AlarmClock, Inbox, PhoneCall, ShieldCheck, Users, type LucideIcon } from "lucide-react";

type AgentStep = {
  name: string;
  detail: string;
  icon: LucideIcon;
};

const STEPS: AgentStep[] = [
  { name: "Intake", detail: "Parses the request — group, hospital, urgency, units", icon: Inbox },
  { name: "Matcher", detail: "Ranks donors by compatibility, distance, last donation", icon: Users },
  { name: "Verifier", detail: "Checks every pick — rejects bad matches on screen", icon: ShieldCheck },
  { name: "Coordinator", detail: "Contacts donors in priority order, books the slot", icon: PhoneCall },
  { name: "Escalation", detail: "No answer in time — widens the radius, alerts the desk", icon: AlarmClock },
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
}

const STATUS_LABEL: Record<AgentStatus, string> = {
  waiting: "Waiting for a request",
  queued: "Queued",
  working: "Working",
  done: "Done",
};

/**
 * Agent activity — a live pipeline, not a list.
 * A horizontal stepper shows where the request is; the spotlight card
 * shows the agent working right now in detail; chips below carry every
 * agent's status at a glance. Deliberately unlike OfferLens's vertical
 * agent-card list. The layout is the approved one — only the data
 * driving it is live now.
 */
export default function AgentTrace({ activeIndex, completed, details, statuses }: AgentTraceProps) {
  const spotlightIndex = activeIndex === -1 ? 0 : activeIndex;
  const current = STEPS[spotlightIndex];
  const CurrentIcon = current.icon;
  const currentStatus = activeIndex === -1 ? "waiting" : statuses[spotlightIndex];
  const isIdle = activeIndex === -1;

  return (
    <section id="agents" className="rounded-3xl border border-line bg-cream p-6 shadow-soft" aria-label="Agent trace">
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">Agents at work</p>
      <h2 className="mt-1 font-display text-2xl leading-snug">What the agents are doing</h2>

      {/* Horizontal pipeline stepper — 5 nodes, one line, no list. */}
      <div className="relative mt-6 flex justify-between" aria-hidden="true">
        <span className="absolute left-4 right-4 top-3.5 h-px bg-line" />
        {STEPS.map((step, i) => {
          const isActive = i === activeIndex;
          const isDone = statuses[i] === "done";
          return (
            <span key={step.name} className="relative z-10">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                  isActive
                    ? "bg-blood text-white shadow-glow"
                    : isDone
                      ? "bg-ok text-white"
                      : "bg-white text-muted ring-1 ring-line"
                }`}
              >
                {i + 1}
              </span>
            </span>
          );
        })}
      </div>
      <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
        {isIdle ? "Pipeline idle" : completed ? "Pipeline complete" : "Request in the pipeline"}
      </p>

      {/* Spotlight — the agent working right now, in detail. */}
      <div className="mt-5 rounded-2xl bg-blood-soft/70 p-4 ring-1 ring-blood/15">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blood text-white shadow-glow">
            <CurrentIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{current.name}</span>
            <span
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                !isIdle ? "bg-blood/10 text-blood" : "bg-ink/5 text-muted"
              }`}
            >
              {STATUS_LABEL[currentStatus]}
            </span>
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted">{details[spotlightIndex]}</p>
      </div>

      {/* Every agent's status at a glance. */}
      <div className="mt-4 flex flex-wrap gap-2">
        {STEPS.map((step, i) => {
          const isActive = i === activeIndex;
          const isDone = statuses[i] === "done";
          const dot = isActive ? "bg-blood" : isDone ? "bg-ok" : "bg-line";
          return (
            <span
              key={step.name}
              className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isActive ? "bg-blood/10 text-blood ring-1 ring-blood/25" : "bg-ink/5 text-muted"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
              {step.name}
            </span>
          );
        })}
      </div>
    </section>
  );
}
