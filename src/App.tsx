import { useCallback, useEffect, useRef, useState } from "react";
import { AlarmClock, Droplets, Inbox, PhoneCall, ShieldCheck, Users } from "lucide-react";
import RequestForm, { type RequestDraft } from "./components/RequestForm";
import AgentTrace, { type AgentStatus } from "./components/AgentTrace";
import LiveMap from "./components/LiveMap";
import RejectedMatch from "./components/RejectedMatch";
import EscalationTimer from "./components/EscalationTimer";
import DonorCard from "./components/DonorCard";
import HospitalDashboard from "./components/HospitalDashboard";
import { DonorPage, EscalationPage, HospitalPage, RejectedPage } from "./components/PanelPages";
import Reveal from "./components/Reveal";
import { SEEDED_DONORS, SEEDED_HOSPITALS } from "./lib/seed";
import { distancesFromHospital } from "./lib/geo";
import { rankDonors } from "./agents/matcher";
import { buildContactMessage } from "./agents/coordinator";
import { INITIAL_RADIUS_KM, MAX_RADIUS_KM, widenRadius } from "./agents/escalation";
import type { EmergencyRequest, MatchResult } from "./types";

type Stage =
  | "idle"
  | "intake"
  | "matching"
  | "verifying"
  | "coordinating"
  | "escalating"
  | "confirmed"
  | "no-donor";

const STAGE_INDEX: Record<Stage, number> = {
  idle: -1,
  intake: 0,
  matching: 1,
  verifying: 2,
  coordinating: 3,
  escalating: 4,
  confirmed: 3,
  "no-donor": 4,
};

const STATIC_DETAILS = [
  "Parses the request — group, hospital, urgency, units",
  "Ranks donors by compatibility, distance, last donation",
  "Checks every pick — rejects bad matches on screen",
  "Contacts donors in priority order, books the slot",
  "No answer in time — widens the radius, alerts the desk",
];

const AGENT_CARDS = [
  { name: "Intake", icon: Inbox, detail: STATIC_DETAILS[0] },
  { name: "Matcher", icon: Users, detail: STATIC_DETAILS[1] },
  { name: "Verifier", icon: ShieldCheck, detail: STATIC_DETAILS[2] },
  { name: "Coordinator", icon: PhoneCall, detail: STATIC_DETAILS[3] },
  { name: "Escalation", icon: AlarmClock, detail: STATIC_DETAILS[4] },
];

const IMPACT_STATS = [
  { value: "5M+", label: "blood donations needed in Pakistan every year" },
  { value: "<25%", label: "of donations are voluntary and unpaid" },
  { value: "~100,000", label: "thalassemia major patients need a transfusion every 15 days" },
  { value: "5,000–6,000", label: "babies born with beta-thalassemia major every year" },
];

/** Real photography (stock / hospital press photos) — the faces of the
 * problem: a donor giving, a doctor with a patient, a hospital team at
 * the bedside. Served locally from public/images, not hotlinked. */
const ON_THE_GROUND = [
  {
    src: "/images/donor-giving-blood.webp",
    alt: "A donor giving blood — arm extended, collection bag filling",
    title: "A donor giving blood",
    text: "One unit, one chair, fifteen minutes. The donor squeezes a stress ball while the bag fills — the simplest, most direct way a stranger saves a life.",
  },
  {
    src: "/images/doctor-with-patient.webp",
    alt: "A doctor in a white coat holding the hand of a patient in a hospital bed",
    title: "The patient waiting",
    text: "In the bed, the wait is the worst part. A verified donor found in minutes — not hours of phone calls to relatives — is what turns a scramble into a plan.",
  },
  {
    src: "/images/hospital-team-patient.webp",
    alt: "A doctor and a nurse attending to a smiling patient in a hospital bed",
    title: "The hospital team",
    text: "The receiving hospital gets the request, the match, and the confirmation in one place — and the desk is alerted automatically if escalation fires.",
  },
];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

type PanelPage = "rejected" | "escalation" | "donor" | "hospital" | null;

/** Hash routes for the four panel pages: #/rejected, #/escalation, #/donor, #/hospital. */
function usePanelPage(): PanelPage {
  const read = (): PanelPage => {
    const hash = window.location.hash;
    if (!hash.startsWith("#/")) return null;
    const name = hash.slice(2);
    return name === "rejected" || name === "escalation" || name === "donor" || name === "hospital"
      ? name
      : null;
  };
  const [page, setPage] = useState<PanelPage>(read);
  useEffect(() => {
    const onChange = () => setPage(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return page;
}

/**
 * Khoon-e-Hayat Agent — emergency blood-donor coordination.
 * All five agents are live: Intake parses free text (Gemini, with a
 * local fallback), Matcher + Verifier run the real blood rules,
 * Coordinator contacts verified donors through the donor-phone
 * simulator, and Escalation widens the radius when nobody confirms.
 * The donor registry is seeded demo data — no real people.
 */
export default function App() {
  const panelPage = usePanelPage();

  // A panel page is its own view — start at the top when it opens.
  useEffect(() => {
    if (panelPage) window.scrollTo(0, 0);
  }, [panelPage]);

  const [request, setRequest] = useState<EmergencyRequest | null>(null);
  const [matches, setMatches] = useState<MatchResult[] | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [radiusKm, setRadiusKm] = useState(INITIAL_RADIUS_KM);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [replies, setReplies] = useState<Record<string, "accepted" | "declined">>({});
  const [confirmed, setConfirmed] = useState<MatchResult | null>(null);
  const [escalated, setEscalated] = useState(false);
  const runIdRef = useRef(0);

  const verified = (matches ?? []).filter((m) => m.verified);
  const rejected = (matches ?? []).filter((m) => !m.verified);
  const contacting = verified.find((m) => !(m.donor.id in replies)) ?? null;
  const declinedCount = Object.values(replies).filter((r) => r === "declined").length;
  const contactedCount = Object.keys(replies).length;

  const escalate = useCallback(() => {
    if (!request || stage === "confirmed" || stage === "no-donor") return;
    const hospital =
      SEEDED_HOSPITALS.find((h) => h.name === request.hospital) ?? SEEDED_HOSPITALS[0];
    // Widen until the wider circle holds an uncontacted verified donor, or the max is hit.
    let radius = radiusKm;
    let results: MatchResult[] = matches ?? [];
    let remaining: MatchResult[] = [];
    while (radius < MAX_RADIUS_KM) {
      radius = Math.min(widenRadius(radius), MAX_RADIUS_KM);
      const distances = distancesFromHospital(hospital, SEEDED_DONORS);
      results = rankDonors(SEEDED_DONORS, distances, request, new Date(), radius);
      remaining = results.filter((m) => m.verified && !(m.donor.id in replies));
      if (remaining.length > 0) break;
    }
    setRadiusKm(radius);
    setMatches(results);
    setEscalated(true);
    if (remaining.length > 0) {
      setStage("coordinating");
      setRequest({ ...request, status: "escalated" });
    } else {
      setStage("no-donor");
      setRequest({ ...request, status: "no-donor-in-range" });
    }
  }, [request, matches, radiusKm, replies, stage]);

  const handleReply = (reply: "accepted" | "declined") => {
    if (!contacting || !request) return;
    const nextReplies = { ...replies, [contacting.donor.id]: reply };
    setReplies(nextReplies);
    if (reply === "accepted") {
      setConfirmed(contacting);
      setStage("confirmed");
      setRequest({ ...request, status: "donor-confirmed" });
      return;
    }
    // Declined — if nobody uncontacted is left in this radius, escalate.
    const left = verified.filter((m) => !(m.donor.id in nextReplies));
    if (left.length === 0) escalate();
  };

  const handleSubmit = async (draft: RequestDraft) => {
    const runId = ++runIdRef.current;
    const req: EmergencyRequest = {
      ...draft,
      id: `req-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: "searching",
    };
    const hospital =
      SEEDED_HOSPITALS.find((h) => h.name === draft.hospital) ?? SEEDED_HOSPITALS[0];
    const distances = distancesFromHospital(hospital, SEEDED_DONORS);
    setReplies({});
    setConfirmed(null);
    setEscalated(false);
    setRadiusKm(INITIAL_RADIUS_KM);
    setRequest(req);
    setStartedAt(Date.now());
    setMatches(null);
    // The pipeline steps through visibly (short pauses) so the trace shows each agent working.
    setStage("intake");
    await sleep(500);
    if (runId !== runIdRef.current) return;
    setStage("matching");
    await sleep(500);
    if (runId !== runIdRef.current) return;
    const results = rankDonors(SEEDED_DONORS, distances, req, new Date(), INITIAL_RADIUS_KM);
    setMatches(results);
    setStage("verifying");
    await sleep(500);
    if (runId !== runIdRef.current) return;
    const verifiedNow = results.filter((m) => m.verified);
    if (verifiedNow.length === 0) {
      setStage("no-donor");
      setRequest({ ...req, status: "no-donor-in-range" });
      return;
    }
    setStage("coordinating");
  };

  // ---- AgentTrace data ----
  const activeIndex = STAGE_INDEX[stage];
  const completed = stage === "confirmed" || stage === "no-donor";
  const statuses: AgentStatus[] = (() => {
    switch (stage) {
      case "idle":
        return ["waiting", "waiting", "waiting", "waiting", "waiting"];
      case "intake":
        return ["working", "queued", "queued", "queued", "queued"];
      case "matching":
        return ["done", "working", "queued", "queued", "queued"];
      case "verifying":
        return ["done", "done", "working", "queued", "queued"];
      case "coordinating":
        return ["done", "done", "done", "working", "queued"];
      case "escalating":
        return ["done", "done", "done", "done", "working"];
      case "confirmed":
        // Escalation stood down — its standby duty is complete, so it
        // reads "done" too. It never fires when a donor confirms in time.
        return ["done", "done", "done", "done", "done"];
      case "no-donor":
        return ["done", "done", "done", "done", "done"];
    }
  })();
  const details = [
    request
      ? `Parsed: ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital} (${request.urgency})`
      : STATIC_DETAILS[0],
    matches
      ? `Ranked ${verified.length} verified donor${verified.length === 1 ? "" : "s"} within ${radiusKm} km — nearest first`
      : STATIC_DETAILS[1],
    matches
      ? `Checked every pick — ${rejected.length} rejected${rejected.length > 0 ? " (see below)" : ", none rejected"}`
      : STATIC_DETAILS[2],
    confirmed
      ? `Confirmed: ${confirmed.donor.name} is on the way`
      : contacting
        ? `Contacting ${contacting.donor.name} (${contactedCount + 1} of ${verified.length}) — awaiting reply`
        : stage === "coordinating" || stage === "escalating"
          ? "Contacting donors in priority order"
          : STATIC_DETAILS[3],
    escalated
      ? `Radius widened to ${radiusKm} km, hospital desk alerted`
      : confirmed
        ? "Not needed — donor confirmed in time"
        : "Standing by — fires if no donor confirms in time",
  ];

  const banner =
    request && stage !== "idle"
      ? stage === "confirmed" && confirmed
        ? `${confirmed.donor.name} confirmed — ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital}. Donor en route.`
        : stage === "no-donor"
          ? `No verified donor in range for ${request.bloodGroup} at ${request.hospital} — the radius was widened to ${radiusKm} km and still nobody could come. The hospital desk has been alerted.`
          : `Request received: ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital}, ${request.urgency}. The Matcher found ${verified.length} verified donor${verified.length === 1 ? "" : "s"} within ${radiusKm} km — the map shows them.`
      : null;

  // ---- Panel pages: each of the four cards as its own small page ----
  if (panelPage === "rejected") {
    return (
      <div id="top" className="min-h-screen w-full">
        <RejectedPage rejected={rejected} totalRanked={(matches ?? []).length} />
      </div>
    );
  }
  if (panelPage === "escalation") {
    return (
      <div id="top" className="min-h-screen w-full">
        <EscalationPage
          startedAt={startedAt}
          confirmed={confirmed !== null}
          escalated={escalated}
          radiusKm={radiusKm}
          onEscalate={escalate}
        />
      </div>
    );
  }
  if (panelPage === "donor") {
    return (
      <div id="top" className="min-h-screen w-full">
        <DonorPage
          contacting={contacting}
          confirmed={confirmed}
          message={contacting && request ? buildContactMessage(contacting.donor, request) : ""}
          onReply={handleReply}
          queuePosition={contactedCount + 1}
          queueTotal={verified.length}
          declinedCount={declinedCount}
          verified={verified}
          replies={replies}
        />
      </div>
    );
  }
  if (panelPage === "hospital") {
    return (
      <div id="top" className="min-h-screen w-full">
        <HospitalPage
          request={request}
          verifiedCount={verified.length}
          rejectedCount={rejected.length}
          confirmed={confirmed}
          escalated={escalated}
          radiusKm={radiusKm}
        />
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen w-full">
      {/* Sticky product navbar — logo, section nav, and the primary CTA. */}
      <nav className="sticky top-0 z-50 border-b border-line/70 bg-[#f6eee1]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-linear-to-br from-blood-bright via-blood to-blood-dark text-white shadow-glow">
              <Droplets className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">Khoon-e-Hayat</span>
          </a>
          <div className="flex items-center gap-3">
            <div
              aria-label="Sections"
              className="hidden items-center gap-1.5 rounded-full border border-blood/25 bg-blood/15 px-2 py-2 shadow-[0_10px_28px_-12px_rgb(185_28_28/0.45)] backdrop-blur-md md:flex"
            >
              <a
                href="#request"
                className="rounded-full bg-[#f6eee1] px-4 py-2 text-sm font-medium text-blood-dark shadow-sm transition-colors hover:bg-blood hover:text-white"
              >
                Request
              </a>
              <a
                href="#map"
                className="rounded-full bg-[#f6eee1] px-4 py-2 text-sm font-medium text-blood-dark shadow-sm transition-colors hover:bg-blood hover:text-white"
              >
                Live Map
              </a>
              <a
                href="#agents"
                className="rounded-full bg-[#f6eee1] px-4 py-2 text-sm font-medium text-blood-dark shadow-sm transition-colors hover:bg-blood hover:text-white"
              >
                Agents
              </a>
              <a
                href="#hospital"
                className="rounded-full bg-[#f6eee1] px-4 py-2 text-sm font-medium text-blood-dark shadow-sm transition-colors hover:bg-blood hover:text-white"
              >
                Hospital
              </a>
            </div>
            <a
              href="#request"
              className="shrink-0 rounded-full bg-blood px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgb(185_28_28/0.5)] transition-colors hover:bg-blood-dark"
            >
              Request blood
            </a>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div
          className="mt-6 h-1 w-full rounded-full bg-linear-to-r from-blood-dark via-blood to-blood-bright"
          aria-hidden="true"
        />

        {/* Hero — the pitch: what it is, why now, and the way in. */}
        <header className="pb-8 pt-8 sm:pt-10">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-blood sm:text-[11px] sm:tracking-[0.16em]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blood" />
            </span>
            DevFest 2026 Buildathon — Agents of Change
          </p>
          <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Khoon-e-Hayat</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
            A family phones in at 2 AM — “O-negative needed, surgery in 2 hours” — and an agent team finds,
            verifies, and confirms a donor before the family finishes panicking.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#request"
              className="rounded-full bg-blood px-5 py-3 text-[15px] font-semibold text-white shadow-[0_10px_24px_-10px_rgb(185_28_28/0.55)] transition-colors hover:bg-blood-dark"
            >
              Request blood now
            </a>
            <a
              href="#how-it-works"
              className="rounded-full border border-blood/30 bg-cream px-5 py-3 text-[15px] font-semibold text-blood-dark transition-colors hover:bg-blood-soft"
            >
              See how it works
            </a>
          </div>
          <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>
              <strong className="font-semibold text-ink">200</strong> donors in the demo registry
            </span>
            <span aria-hidden="true" className="text-blood/50">
              ·
            </span>
            <span>
              <strong className="font-semibold text-ink">5</strong> hospitals
            </span>
            <span aria-hidden="true" className="text-blood/50">
              ·
            </span>
            <span>
              <strong className="font-semibold text-ink">5</strong> live agents
            </span>
            <span aria-hidden="true" className="text-blood/50">
              ·
            </span>
            <span>
              <strong className="font-semibold text-ink">12/12</strong> validation
            </span>
          </p>
          {/* Hero image — a real donor giving blood. */}
          <figure className="mt-8 overflow-hidden rounded-3xl shadow-lift ring-1 ring-line">
            <img
              src="/images/donor-giving-blood.webp"
              alt="A donor giving blood — arm extended, collection bag filling"
              className="h-56 w-full object-cover sm:h-72"
              loading="eager"
            />
            <figcaption className="bg-cream px-5 py-3 text-[13px] leading-relaxed text-muted">
              A donor giving blood. One unit, one chair, fifteen minutes — the simplest way a stranger
              saves a life.
            </figcaption>
          </figure>
        </header>

        {banner && (
          <p
            className="mt-2 rounded-2xl border border-blood/20 bg-linear-to-r from-blood-soft via-cream to-blood-soft px-5 py-3.5 text-sm shadow-soft"
            role="status"
          >
            {banner}
          </p>
        )}

        {/* The live product — the working app, front and centre. */}
        <main className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
            Live product — try it now
          </p>
          <div className="mt-3 grid gap-4 lg:grid-cols-[340px_1fr_320px]">
            <RequestForm onSubmit={handleSubmit} />
            <LiveMap request={request} matches={matches} />
            <AgentTrace activeIndex={activeIndex} completed={completed} details={details} statuses={statuses} />
          </div>
        </main>

        <section className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RejectedMatch rejected={rejected} />
          <EscalationTimer
            startedAt={startedAt}
            confirmed={confirmed !== null}
            escalated={escalated}
            radiusKm={radiusKm}
            onEscalate={escalate}
          />
          <DonorCard
            contacting={contacting}
            confirmed={confirmed}
            message={contacting && request ? buildContactMessage(contacting.donor, request) : ""}
            onReply={handleReply}
            queuePosition={contactedCount + 1}
            queueTotal={verified.length}
            declinedCount={declinedCount}
          />
          <HospitalDashboard
            request={request}
            verifiedCount={verified.length}
            rejectedCount={rejected.length}
            confirmed={confirmed}
            escalated={escalated}
            radiusKm={radiusKm}
          />
        </section>

        {/* How it works — the five-agent pipeline, as a product tour. */}
        <section id="how-it-works" className="mt-14 scroll-mt-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">How it works</p>
          <h2 className="mt-1 font-display text-3xl leading-snug">Five agents, one phone call</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            One request sets off the whole team. Each agent does one job, and every decision shows on screen —
            nothing happens in the dark.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {AGENT_CARDS.map((agent, i) => (
              <article key={agent.name} className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood-soft text-blood">
                  <agent.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  Step {i + 1}
                </p>
                <h3 className="mt-1 font-display text-xl">{agent.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{agent.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {/* On the ground — real photographs, revealed as you scroll. */}
        <section id="on-the-ground" className="mt-14 scroll-mt-20">
          <Reveal>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">On the ground</p>
            <h2 className="mt-1 font-display text-3xl leading-snug">Real people, real hospitals</h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
              This is who the system serves: a donor in a chair, a patient in a bed, a hospital team
              waiting on a match. The photos are real; the donors in the demo registry are seeded
              stand-ins.
            </p>
          </Reveal>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {ON_THE_GROUND.map((card, i) => (
              <Reveal key={card.src} delay={i * 120}>
                <figure className="h-full overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
                  <img
                    src={card.src}
                    alt={card.alt}
                    className="h-52 w-full object-cover"
                    loading="lazy"
                  />
                  <figcaption className="p-5">
                    <h3 className="font-display text-xl">{card.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{card.text}</p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
          <Reveal delay={150}>
            <figure className="mt-4 overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
              <div className="grid items-center gap-0 md:grid-cols-[280px_1fr]">
                <img
                  src="/images/donor-heart.jpg"
                  alt="A donor holding a red heart while giving blood"
                  className="h-48 w-full object-cover md:h-full"
                  loading="lazy"
                />
                <figcaption className="p-5 sm:p-6">
                  <h3 className="font-display text-xl">The gift, in one picture</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    A donor holds a red heart while the blood flows. That is the whole product in one
                    image: a stranger&apos;s fifteen minutes, and a patient who gets to go home.
                  </p>
                </figcaption>
              </div>
            </figure>
          </Reveal>
        </section>

        {/* Why it matters — the scale of the problem, in verified numbers. */}
        <section id="impact" className="mt-14 scroll-mt-20 rounded-3xl bg-ink p-6 text-cream shadow-lift sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood-bright">Why it matters</p>
          <h2 className="mt-1 font-display text-3xl leading-snug">Pakistan runs on replacement donors</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-cream/70">
            Most blood in Pakistan comes from a patient&apos;s own family, called in under pressure. A verified,
            nearby donor — found in minutes, not hours — is the difference between a scramble and a plan.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACT_STATS.map((stat) => (
              <div key={stat.value} className="rounded-2xl border border-cream/15 bg-cream/5 p-5">
                <p className="font-display text-4xl text-white">{stat.value}</p>
                <p className="mt-2 text-sm leading-relaxed text-cream/70">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-14 border-t border-line py-6 text-[13px] leading-relaxed text-muted">
          <p>
            All five agents live: Intake (free text, Gemini or local parser), Matcher + Verifier (real blood
            rules, 12/12 validation), Coordinator (donor-phone simulator), Escalation (radius widens on no
            answer). Donor registry is seeded demo data — no real people, no real phone numbers; pin positions
            are approximate within each donor&apos;s city.
          </p>
          <p className="mt-2">Built for DevFest 2026 — Agents of Change.</p>
        </footer>
      </div>
    </div>
  );
}
