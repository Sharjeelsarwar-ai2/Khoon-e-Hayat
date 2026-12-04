import { useEffect, useRef, useState } from "react";
import { AlarmClock, Check, Inbox, PhoneCall, ShieldCheck, Users, X, type LucideIcon } from "lucide-react";
import { useLang } from "../lib/i18n";
import Chip, { type ChipColor } from "./boardui/Chip";
import Counter from "./boardui/Counter";

type AgentStep = {
  key: "intake" | "matcher" | "verifier" | "coordinator" | "escalation";
  icon: LucideIcon;
  /** Colour of the agent's label pill (Gemini's per-agent colours). */
  labelColor: ChipColor;
};

const STEPS: AgentStep[] = [
  { key: "intake", icon: Inbox, labelColor: "slate" },
  { key: "matcher", icon: Users, labelColor: "emerald" },
  { key: "verifier", icon: ShieldCheck, labelColor: "rose" },
  { key: "coordinator", icon: PhoneCall, labelColor: "amber" },
  { key: "escalation", icon: AlarmClock, labelColor: "teal" },
];

export type AgentStatus = "waiting" | "queued" | "working" | "done";

export interface AgentTraceProps {
  /** -1 = idle, 0–4 = the agent working right now. */
  activeIndex: number;
  /** The pipeline ran to its end (confirmed, or no donor in range). */
  completed: boolean;
  /** Per-agent detail text — the grey line under each title. */
  details: string[];
  /** Per-agent status. */
  statuses: AgentStatus[];
  /** Short dynamic title per agent (e.g. "Parsed O- (2u) @ AKUH Karachi"). Falls back to the agent name. */
  titles?: string[];
  /** Whether the escalation has fired in this run. */
  escalated?: boolean;
  /** ms timestamp when the request started; drives the execution time. */
  startedAt?: number | null;
  /** Show the "Open Donor Phone" jump when the Coordinator is working. */
  showDonorPhone?: boolean;
  /** Switch the product view to the Donor Phone (instead of an anchor). */
  onOpenDonorPhone?: () => void;
  /** True while a donor's phone is actually ringing (a call to answer). */
  isContacting?: boolean;
  /** Answer the ringing call — the same handler the Donor Phone uses. */
  onReply?: (reply: "accepted" | "declined") => void;
}

type OrchEvent = {
  key: string;
  time: Date;
  agentIndex: number;
  title: string;
  detail: string;
  status: AgentStatus;
};

function fmtClock(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

/**
 * Multi-Agent Orchestration — the Gemini panel, wired to our real
 * pipeline. A vertical white card: heading + subtitle, Pipeline /
 * Activity tabs, a 5-step pipeline strip, an execution row, then one
 * entry per agent (timestamp + coloured label pill + status pill,
 * bold title, grey detail). The Activity tab shows the same events
 * as a timeline, newest first. Every time and count is real: the
 * timestamps are when the UI saw each agent move, the execution time
 * is measured from the request start to the Coordinator starting,
 * and the Activity count is the number of agents that have run.
 * Status colours: Completed = emerald, In Progress = amber,
 * Monitoring = teal, Armed = emerald, Escalated = rose.
 */
export default function AgentTrace({
  activeIndex,
  details,
  statuses,
  titles,
  escalated = false,
  startedAt = null,
  showDonorPhone,
  onOpenDonorPhone,
  isContacting = false,
  onReply,
}: AgentTraceProps) {
  const { t } = useLang();
  const isIdle = activeIndex === -1;
  const [tab, setTab] = useState<"pipeline" | "activity">("pipeline");
  const [events, setEvents] = useState<OrchEvent[]>([]);
  const [agentTimes, setAgentTimes] = useState<Record<number, Date>>({});
  const [executionMs, setExecutionMs] = useState<number | null>(null);
  const prevStartedAt = useRef<number | null | undefined>(undefined);

  // A new request starts a new trace — clear the old events/times.
  useEffect(() => {
    if (startedAt !== prevStartedAt.current) {
      prevStartedAt.current = startedAt;
      setEvents([]);
      setAgentTimes({});
      setExecutionMs(null);
    }
  }, [startedAt]);

  // Record an event + a start time whenever an agent moves to
  // working/done. The execution time is measured when the
  // Coordinator first starts working (the pipeline has run through
  // Intake → Matcher → Verifier by then).
  useEffect(() => {
    setEvents((prev) => {
      const additions: OrchEvent[] = [];
      statuses.forEach((s, i) => {
        if (s === "working" || s === "done") {
          const key = `${i}:${s}`;
          if (!prev.some((e) => e.key === key) && !additions.some((e) => e.key === key)) {
            additions.push({
              key,
              time: new Date(),
              agentIndex: i,
              title: titles?.[i] ?? t(`agent.${STEPS[i].key}`),
              detail: details[i],
              status: s,
            });
          }
        }
      });
      return additions.length > 0 ? [...prev, ...additions] : prev;
    });
    setAgentTimes((prev) => {
      const next = { ...prev };
      let changed = false;
      statuses.forEach((s, i) => {
        if ((s === "working" || s === "done") && !next[i]) {
          next[i] = new Date();
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    if (statuses[3] === "working" && startedAt) {
      setExecutionMs((prev) => prev ?? Date.now() - startedAt);
    }
  }, [statuses, details, titles, startedAt, t]);

  const statusOf = (i: number, s: AgentStatus): { label: string; color: ChipColor } => {
    if (i === 4) {
      // Once the escalation has fired in this run, the agent stays
      // "Escalated" — even after the pipeline returns to coordinating
      // in the wider radius. It never goes back to Armed/Monitoring.
      if (escalated || s === "working") return { label: t("orchestration.escalated"), color: "rose" };
      if (s === "done") return { label: t("orchestration.completed"), color: "emerald" };
      // Queued while the pipeline runs: early stages it is only
      // monitoring the countdown; once a donor is being contacted the
      // countdown is armed and will widen if nobody confirms.
      if (s === "queued" && activeIndex !== -1)
        return activeIndex <= 2
          ? { label: t("orchestration.monitoring"), color: "teal" }
          : { label: t("orchestration.armed"), color: "emerald" };
      return { label: t("status.waiting"), color: "neutral" };
    }
    if (s === "done") return { label: t("orchestration.completed"), color: "emerald" };
    if (s === "working") return { label: t("orchestration.inProgress"), color: "amber" };
    if (s === "queued") return { label: t("status.queued"), color: "neutral" };
    return { label: t("status.waiting"), color: "neutral" };
  };

  // Activity: the latest event per agent, newest first.
  const activityEvents = (() => {
    const latest = new Map<number, OrchEvent>();
    for (const e of events) latest.set(e.agentIndex, e);
    return [...latest.values()].sort((a, b) => b.time.getTime() - a.time.getTime());
  })();

  const executionLabel =
    executionMs === null ? "—" : `${(executionMs / 1000).toFixed(1)}s`;

  const entryCard = (i: number, time?: Date, eventTitle?: string, eventDetail?: string) => {
    const step = STEPS[i];
    const status = statuses[i];
    const { label, color } = statusOf(i, status);
    const isActive = i === activeIndex;
    const Icon = step.icon;
    return (
      <li
        key={`${step.key}:${status}`}
        className="orch-entry-in rounded-xl border border-line bg-cream p-3"
      >
        <span className="flex items-center gap-2">
          <span className="font-mono text-[11px] tabular-nums text-muted">
            {time ? fmtClock(time) : "—"}
          </span>
          <Chip variant="caption" color={step.labelColor}>
            {t(`agent.${step.key}`)}
          </Chip>
          <Chip variant="bold" color={color} className="ml-auto">
            {label}
          </Chip>
        </span>
        <span className="mt-2 flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink/5 text-muted">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 text-sm font-bold leading-snug">
            {eventTitle ?? titles?.[i] ?? t(`agent.${step.key}`)}
          </span>
        </span>
        <span className="mt-1 block text-xs leading-relaxed text-muted">
          {eventDetail ?? details[i]}
        </span>
        {showDonorPhone && step.key === "coordinator" && isActive && (
          <span className="mt-2 flex flex-wrap items-center gap-2">
            {isContacting && onReply && (
              <>
                <button
                  type="button"
                  onClick={() => onReply("accepted")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("donorPhone.accept")}
                </button>
                <button
                  type="button"
                  onClick={() => onReply("declined")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-rose-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("donorPhone.decline")}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onOpenDonorPhone}
              className="inline-flex items-center gap-1.5 rounded-full bg-blood px-3.5 py-2 text-xs font-semibold text-white shadow-glow transition hover:bg-blood-dark"
            >
              {t("agents.openDonorPhone")}
            </button>
          </span>
        )}
      </li>
    );
  };

  return (
    <section
      id="agents"
      className="order-2 rounded-2xl border border-line bg-cream shadow-soft lg:order-3 lg:sticky lg:top-28 lg:self-start"
      aria-label={t("orchestration.title")}
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="text-[15px] font-bold leading-tight">{t("orchestration.title")}</h2>
          <p className="mt-0.5 text-xs text-muted">{t("orchestration.subtitle")}</p>
        </div>
        {/* Pipeline / Activity pill tabs (BoardUI pill-tab pattern). */}
        <div
          className="flex shrink-0 items-center gap-1 rounded-full bg-subtle p-1 ring-1 ring-line"
          role="tablist"
          aria-label={t("orchestration.title")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "pipeline"}
            onClick={() => setTab("pipeline")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              tab === "pipeline" ? "bg-cream text-ink shadow-soft" : "text-muted hover:text-blood"
            }`}
          >
            {t("orchestration.pipeline")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "activity"}
            onClick={() => setTab("activity")}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              tab === "activity" ? "bg-cream text-ink shadow-soft" : "text-muted hover:text-blood"
            }`}
          >
            {t("orchestration.activity")}
            <Counter>{activityEvents.length}</Counter>
          </button>
        </div>
      </div>

      {/* 5-step pipeline strip — always visible above the entries, in
          both tabs, like Gemini: numbered circles joined by lines. */}
      <ol className="flex items-start px-5 pt-4" aria-label={t("orchestration.pipeline")}>
        {STEPS.map((step, i) => {
          const status = statuses[i];
          const isDone = status === "done";
          const isActive = i === activeIndex;
          const prevDone = i > 0 && statuses[i - 1] === "done";
          return (
            <li key={step.key} className="flex min-w-0 flex-1 flex-col items-center">
              <span className="relative flex w-full items-center justify-center">
                {i > 0 && (
                  <span
                    className={`absolute right-1/2 top-1/2 h-0.5 w-1/2 -translate-y-1/2 ${
                      prevDone ? "bg-emerald-500" : "bg-line"
                    }`}
                    aria-hidden="true"
                  />
                )}
                {i < STEPS.length - 1 && (
                  <span
                    className={`absolute left-1/2 top-1/2 h-0.5 w-1/2 -translate-y-1/2 ${
                      isDone ? "bg-emerald-500" : "bg-line"
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                    isDone
                      ? "bg-emerald-600 text-white"
                      : isActive
                        ? "bg-blood text-white shadow-glow"
                        : "bg-cream text-muted ring-1 ring-line"
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood opacity-40"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{i + 1}</span>
                </span>
              </span>
              <span
                className={`mt-1.5 text-center text-[10px] font-semibold leading-tight ${
                  isActive ? "text-blood" : "text-muted"
                }`}
              >
                {t(`agent.${step.key}`)}
              </span>
            </li>
          );
        })}
      </ol>
      {/* Execution row — real measured time, and the sync pill. */}
      <div className="flex items-center justify-between gap-2 border-b border-line px-5 pb-3 pt-3 text-xs">
        <p className="text-muted">
          {t("orchestration.execution")}{" "}
          <span className="font-mono font-bold text-ink tabular-nums">{executionLabel}</span>{" "}
          <span className="text-muted">· {t("orchestration.target")}</span>
        </p>
        <Chip variant="bold" color="emerald">
          {t("orchestration.synced")}
        </Chip>
      </div>

      {tab === "pipeline" ? (
        <ol className="space-y-2.5 px-5 py-4">
          {STEPS.map((_, i) => entryCard(i, agentTimes[i]))}
        </ol>
      ) : (
        <ol className="space-y-2.5 px-5 py-4">
          {activityEvents.length === 0 ? (
            <li className="rounded-xl border border-line bg-subtle px-4 py-5 text-center text-sm text-muted">
              {isIdle ? t("agents.idle") : t("orchestration.activityEmpty")}
            </li>
          ) : (
            activityEvents.map((e) => entryCard(e.agentIndex, e.time, e.title, e.detail))
          )}
        </ol>
      )}
    </section>
  );
}
