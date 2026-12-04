import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, AlarmClock, Droplets, Hospital, Inbox, Moon, Phone, PhoneCall, ShieldCheck, Sun, Users } from "lucide-react";
import RequestForm, { type RequestDraft, type SubmitMeta, type SubmitResult } from "./components/RequestForm";
import { parseRequestText } from "./agents/intake";
import AgentTrace, { type AgentStatus } from "./components/AgentTrace";
import ErrorBoundary from "./components/ErrorBoundary";
import LiveMap from "./components/LiveMap";
import RejectedMatch from "./components/RejectedMatch";
import EscalationTimer from "./components/EscalationTimer";
import DonorCard from "./components/DonorCard";
import DonorPhonePanel from "./components/DonorPhonePanel";
import PriorityDonor from "./components/PriorityDonor";
import HospitalDashboard from "./components/HospitalDashboard";
import HospitalDesk from "./components/HospitalDesk";
import EcgPill from "./components/EcgPill";
import Counter from "./components/boardui/Counter";
import ChatPanel from "./components/ChatPanel";
import RealDataGuide from "./components/RealDataGuide";
import { DonorPage, EscalationPage, HospitalPage, RejectedPage } from "./components/PanelPages";
import { SEEDED_DONORS, SEEDED_HOSPITALS, type SeededHospital } from "./lib/seed";
import { loadHistory, loadRegistry, saveRequest, updateRequest } from "./services/firestore";
import { distancesFromHospital } from "./lib/geo";
import { rankDonors } from "./agents/matcher";
import { buildContactMessage } from "./agents/coordinator";
import { INITIAL_RADIUS_KM, MAX_RADIUS_KM, widenRadius } from "./agents/escalation";
import { LangProvider, useLang } from "./lib/i18n";
import { DEMO_PRESETS, type DemoPreset } from "./lib/presets";
import type { Donor, EmergencyRequest, MatchResult, RequestRecord } from "./types";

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

/** Short hospital codes for the orchestration titles (AKUH, SKMCH, …). */
const HOSPITAL_SHORT: Record<string, string> = {
  "Aga Khan University Hospital": "AKUH Karachi",
  "Shaukat Khanum Memorial Hospital": "SKMCH Lahore",
  "Allied Hospital": "Allied Faisalabad",
  "DHQ Hospital Gojra": "DHQ Gojra",
  "Services Hospital": "Services Lahore",
};

/** City driving, ~30 km/h — an honest estimate, labelled as one. */
function etaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 30) * 60));
}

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

type ProductView = "dispatch" | "phone" | "desk";

type Theme = "light" | "dark";

/**
 * Initial theme: the stored choice wins; on first visit the system
 * preference decides (dark if the OS asks for it). Once the user
 * toggles, their explicit choice is stored and wins from then on.
 */
function readInitialTheme(): Theme {
  try {
    const stored = window.localStorage.getItem("khoon-theme");
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Storage unavailable — fall through to the system preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Read the product view from the URL hash (#/dispatch, #/phone, #/desk).
 * Anything else — including a panel hash (#/rejected etc.) — means the
 * main dashboard (Live Dispatch), which is the default view.
 */
function readViewFromHash(): ProductView {
  const hash = window.location.hash;
  if (hash === "#/phone") return "phone";
  if (hash === "#/desk") return "desk";
  return "dispatch";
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
  return (
    <LangProvider>
      <ErrorBoundary>
        <AppInner />
      </ErrorBoundary>
    </LangProvider>
  );
}

function AppInner() {
  const { t, lang, setLang, dir } = useLang();
  const panelPage = usePanelPage();

  // Theme — the `dark` class on <html> flips the Tailwind tokens.
  const [theme, setTheme] = useState<Theme>(() => readInitialTheme());
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      window.localStorage.setItem("khoon-theme", theme);
    } catch {
      // Storage unavailable — the theme still applies this session.
    }
  }, [theme]);

  // A panel page is its own view — start at the top when it opens.
  useEffect(() => {
    if (panelPage) window.scrollTo(0, 0);
  }, [panelPage]);

  const [request, setRequest] = useState<EmergencyRequest | null>(null);
  // True while an unparsed free text is being auto-parsed on submit —
  // the Find donors button stays disabled until the parse lands.
  const [autoParsing, setAutoParsing] = useState(false);
  const [matches, setMatches] = useState<MatchResult[] | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [radiusKm, setRadiusKm] = useState(INITIAL_RADIUS_KM);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [replies, setReplies] = useState<Record<string, "accepted" | "declined">>({});
  const [confirmed, setConfirmed] = useState<MatchResult | null>(null);
  const [escalated, setEscalated] = useState(false);
  const runIdRef = useRef(0);
  // Demo preset chosen in the navbar — fills the form and runs the pipeline.
  const [preset, setPreset] = useState<{ draft: RequestDraft; key: number } | null>(null);
  const presetKeyRef = useRef(0);
  // Hospital Desk: every request submitted this session, latest first.
  const [history, setHistory] = useState<RequestRecord[]>([]);
  // The donor registry + hospitals — Firestore first (3s timeout),
  // local seed as the fallback. The two hold identical data, so the
  // fallback is invisible; `registrySource` records which one is
  // live (surfaced as data-registry on the page root for checks).
  const [donors, setDonors] = useState<Donor[]>(SEEDED_DONORS);
  const [hospitals, setHospitals] = useState<SeededHospital[]>(SEEDED_HOSPITALS);
  const [registrySource, setRegistrySource] = useState<"seed" | "firestore">("seed");
  useEffect(() => {
    let cancelled = false;
    loadRegistry().then((reg) => {
      if (cancelled || !reg) return;
      setDonors(reg.donors);
      setHospitals(reg.hospitals);
      setRegistrySource("firestore");
    });
    // Desk history survives a reload — Firestore rows merge in under
    // this session's rows (local rows win on an id clash, they are
    // fresher than anything already written).
    loadHistory().then((rows) => {
      if (cancelled || rows.length === 0) return;
      setHistory((prev) => {
        const seen = new Set(prev.map((r) => r.id));
        return [...prev, ...rows.filter((r) => !seen.has(r.id))];
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  // Product view — like the Gemini app, the Donor Phone and Hospital
  // Desk are separate views, NOT sections on the main screen. The main
  // screen is Live Dispatch only. The view lives in the URL hash
  // (#/dispatch, #/phone, #/desk) so the browser back button works
  // between tabs and each view is a linkable page.
  const [view, setView] = useState<ProductView>(() => readViewFromHash());
  const [realDataOpen, setRealDataOpen] = useState(false);
  useEffect(() => {
    const onChange = () => {
      const hash = window.location.hash;
      if (hash === "#/phone") setView("phone");
      else if (hash === "#/desk") setView("desk");
      else if (hash === "#/dispatch" || hash === "#/" || hash === "") setView("dispatch");
      // Panel hashes (#/rejected etc.) are ignored here — the panel
      // page takes over the screen, and the view is left as it was.
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const switchView = (v: ProductView) => {
    window.location.hash = `#/${v}`;
    document.getElementById("product")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const updateRecord = useCallback((id: string, patch: Partial<RequestRecord>) => {
    setHistory((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    // The same outcome lands in Firestore, so the Desk row survives a
    // reload. Fire-and-forget — updateRequest never throws.
    void updateRequest(id, patch);
  }, []);

  const verified = (matches ?? []).filter((m) => m.verified);
  const rejected = (matches ?? []).filter((m) => !m.verified);
  // The donor being contacted right now — the first verified donor with
  // no reply yet. Once a donor confirms, nobody is being contacted
  // anymore (the old derivation kept returning the NEXT donor, so the
  // Coordinator looked like it moved on after a confirmation).
  const contacting =
    confirmed === null ? (verified.find((m) => !(m.donor.id in replies)) ?? null) : null;
  const declinedCount = Object.values(replies).filter((r) => r === "declined").length;
  const contactedCount = Object.keys(replies).length;

  const escalate = useCallback(async () => {
    if (!request || stage === "confirmed" || stage === "no-donor") return;
    const myRun = runIdRef.current;
    // Enter the escalating stage first so the Escalation agent shows
    // as working and the orchestration trace records the event — the
    // Activity count was stuck because this stage was never entered.
    setStage("escalating");
    await sleep(500);
    if (myRun !== runIdRef.current) return;
    const hospital =
      hospitals.find((h) => h.name === request.hospital) ?? hospitals[0];
    // Widen until the wider circle holds an uncontacted verified donor, or the max is hit.
    let radius = radiusKm;
    let results: MatchResult[] = matches ?? [];
    let remaining: MatchResult[] = [];
    while (radius < MAX_RADIUS_KM) {
      radius = Math.min(widenRadius(radius), MAX_RADIUS_KM);
      const distances = distancesFromHospital(hospital, donors);
      results = rankDonors(donors, distances, request, new Date(), radius);
      remaining = results.filter((m) => m.verified && !(m.donor.id in replies));
      if (remaining.length > 0) break;
    }
    setRadiusKm(radius);
    setMatches(results);
    setEscalated(true);
    updateRecord(request.id, { status: "escalated", radiusKm: radius });
    if (remaining.length > 0) {
      setStage("coordinating");
      setRequest({ ...request, status: "escalated" });
    } else {
      setStage("no-donor");
      setRequest({ ...request, status: "no-donor-in-range" });
      updateRecord(request.id, { status: "no-donor" });
    }
  }, [request, matches, radiusKm, replies, stage, updateRecord, donors, hospitals]);

  const handleReply = (reply: "accepted" | "declined") => {
    if (!contacting || !request) return;
    const nextReplies = { ...replies, [contacting.donor.id]: reply };
    setReplies(nextReplies);
    if (reply === "accepted") {
      setConfirmed(contacting);
      setStage("confirmed");
      setRequest({ ...request, status: "donor-confirmed" });
      updateRecord(request.id, {
        status: "confirmed",
        confirmedName: contacting.donor.name,
        etaMin: etaMinutes(contacting.distanceKm),
      });
      return;
    }
    // Declined — if nobody uncontacted is left in this radius, escalate.
    const left = verified.filter((m) => !(m.donor.id in nextReplies));
    if (left.length === 0) escalate();
  };

  const handleSubmit = async (draft: RequestDraft, meta?: SubmitMeta): Promise<SubmitResult | null> => {
    let merged = draft;
    let note: string | null = null;
    // Free text typed but never parsed: run Intake now and merge the
    // parsed fields over the form values — otherwise the typed words
    // would be silently ignored and the dropdown defaults submitted
    // instead. The button is disabled while this runs (autoParsing).
    if (meta && meta.freeText.trim() && !meta.parsed) {
      setAutoParsing(true);
      try {
        const result = await parseRequestText(meta.freeText);
        merged = { ...draft, ...result.parsed };
        note = `Auto-parsed your text on submit — ${result.note}`;
      } finally {
        setAutoParsing(false);
      }
    }
    // Duplicate guard: a preset auto-submits, and a second click on
    // "Find donors" (or the same preset) while that request is still
    // active would create a second, identical request + Desk row.
    // An identical active request is a no-op; a different request
    // still cancels the old one via the runId guard below.
    const activeStages = ["intake", "matching", "verifying", "coordinating", "escalating"];
    if (
      request &&
      activeStages.includes(stage) &&
      request.bloodGroup === merged.bloodGroup &&
      request.hospital === merged.hospital &&
      request.units === merged.units &&
      request.urgency === merged.urgency
    ) {
      return null;
    }
    const runId = ++runIdRef.current;
    // Bring the agent activity into view — after the form, the
    // orchestration panel sits above the fold on a laptop, so without
    // this the agents work unseen until the user scrolls up. The
    // panel is sticky once it is in view, so it stays put after this.
    document.getElementById("agents")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const req: EmergencyRequest = {
      ...merged,
      id: `req-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: "searching",
    };
    // Recurring schedule — thalassemia / regular transfusions: the
    // next one is due 15 days after this request. The Desk shows the
    // badge + date, and the record carries both to Firestore.
    if (req.recurring) {
      const due = new Date(req.createdAt);
      due.setDate(due.getDate() + 15);
      req.nextDueDate = due.toISOString();
    } else {
      req.nextDueDate = null;
    }
    const hospital =
      hospitals.find((h) => h.name === merged.hospital) ?? hospitals[0];
    const distances = distancesFromHospital(hospital, donors);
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
    if (runId !== runIdRef.current) return null;
    setStage("matching");
    await sleep(500);
    if (runId !== runIdRef.current) return null;
    const results = rankDonors(donors, distances, req, new Date(), INITIAL_RADIUS_KM);
    setMatches(results);
    setStage("verifying");
    await sleep(500);
    if (runId !== runIdRef.current) return null;
    const verifiedNow = results.filter((m) => m.verified);
    const rejectedNow = results.filter((m) => !m.verified);
    const record: RequestRecord = {
      id: req.id,
      hospital: req.hospital,
      bloodGroup: req.bloodGroup,
      units: req.units,
      urgency: req.urgency,
      status: verifiedNow.length === 0 ? "no-donor" : "searching",
      verifiedCount: verifiedNow.length,
      rejectedCount: rejectedNow.length,
      confirmedName: null,
      radiusKm: INITIAL_RADIUS_KM,
      createdAt: req.createdAt,
      recurring: req.recurring ?? false,
      nextDueDate: req.nextDueDate ?? null,
    };
    setHistory((prev) => [record, ...prev]);
    // The same record lands in Firestore, so the Desk row survives a
    // reload. Fire-and-forget — saveRequest never throws.
    void saveRequest(record);
    if (verifiedNow.length === 0) {
      setStage("no-donor");
      setRequest({ ...req, status: "no-donor-in-range" });
      return { draft: merged, note };
    }
    setStage("coordinating");
    return { draft: merged, note };
  };

  /** A demo preset: fill the form and run the full pipeline from one click. */
  const handlePreset = (presetId: string) => {
    const p: DemoPreset | undefined = DEMO_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    presetKeyRef.current += 1;
    setPreset({ draft: p.draft, key: presetKeyRef.current });
    void handleSubmit(p.draft);
  };

  /** Inspect a Desk row on the Live Map — switch to Live Dispatch and
      re-run that request's pipeline for real (a new run, not a replay). */
  const handleInspectRecord = (record: RequestRecord) => {
    switchView("dispatch");
    void handleSubmit({
      bloodGroup: record.bloodGroup,
      hospital: record.hospital,
      units: record.units,
      urgency: record.urgency,
      contactName: "Family member",
    });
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

  // Short dynamic titles for the orchestration entries (Gemini's
  // "Parsed O- (2u) @ AKUH Karachi" style) — all from real state.
  const titles = [
    request
      ? `Parsed ${request.bloodGroup} (${request.units}u) @ ${HOSPITAL_SHORT[request.hospital] ?? request.hospital}`
      : t("agent.intake"),
    matches
      ? `Scored ${verified.length} verified donor${verified.length === 1 ? "" : "s"}`
      : t("agent.matcher"),
    matches
      ? `${verified.length} cleared · ${rejected.length} rejected`
      : t("agent.verifier"),
    confirmed
      ? `Confirmed: ${confirmed.donor.name}`
      : contacting
        ? `Contacting ${contacting.donor.name}`
        : t("agent.coordinator"),
    escalated
      ? `Radius widened to ${radiusKm} km`
      : confirmed
        ? "Stood down — donor confirmed in time"
        : "Monitoring the countdown",
  ];

  const banner =
    request && stage !== "idle"
      ? stage === "confirmed" && confirmed
        ? `${confirmed.donor.name} confirmed — ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital}. Donor en route.`
        : stage === "no-donor"
          ? `No verified donor in range for ${request.bloodGroup} at ${request.hospital} — the radius was widened to ${radiusKm} km and still nobody could come. The hospital desk has been alerted.`
          : stage === "intake"
            ? `Reading the request — ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital}.`
            : stage === "matching"
              ? `Matching donors near ${request.hospital} — the Matcher is checking blood group, distance and eligibility.`
              : `Request received: ${request.bloodGroup}, ${request.units} unit${request.units === 1 ? "" : "s"}, ${request.hospital}, ${request.urgency}. The Matcher found ${verified.length} verified donor${verified.length === 1 ? "" : "s"} within ${radiusKm} km — the map shows them.`
      : null;

  // ---- Panel pages: each of the four cards as its own small page ----
  if (panelPage === "rejected") {
    return (
      <div id="top" dir={dir} lang={lang} className="min-h-screen w-full">
        <RejectedPage rejected={rejected} totalRanked={(matches ?? []).length} />
      </div>
    );
  }
  if (panelPage === "escalation") {
    return (
      <div id="top" dir={dir} lang={lang} className="min-h-screen w-full">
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
      <div id="top" dir={dir} lang={lang} className="min-h-screen w-full">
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
          hospitalName={request?.hospital}
          requestGroup={request?.bloodGroup}
        />
      </div>
    );
  }
  if (panelPage === "hospital") {
    return (
      <div id="top" dir={dir} lang={lang} className="min-h-screen w-full">
        <HospitalPage
          request={request}
          verifiedCount={verified.length}
          rejectedCount={rejected.length}
          confirmed={confirmed}
          escalated={escalated}
          radiusKm={radiusKm}
          hospitals={hospitals}
          persistent={registrySource === "firestore"}
          history={history}
        />
      </div>
    );
  }

  return (
    <div id="top" dir={dir} lang={lang} className="min-h-screen w-full" data-registry={registrySource}>
      {/* Top header — white, hairline border (Gemini's header): logo,
          the live ECG pill, the ONE tab bar (centred), scenario picker,
          language. No bottom nav bar. */}
      <nav className="sticky top-0 z-50 border-b border-line bg-white dark:bg-[#111827]">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-linear-to-br from-blood-bright via-blood to-blood-dark text-white shadow-glow">
              <Droplets className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              {lang === "ur" ? "خونِ حیات" : "Khoon-e-Hayat"}
            </span>
            {/* Live ECG pill — the heartbeat line beside the wordmark.
                Green + LOCKED once a donor confirms. */}
            <EcgPill locked={confirmed !== null} />
          </a>
          {/* View switcher — the ONE tab bar, centred in the header like
              Gemini. Each tab opens a dedicated page. Styled like
              Gemini's bar: a matte beige segmented pill, active tab a
              white pill with dark text and a red icon. */}
          <div
            role="tablist"
            aria-label={t("view.switcher")}
            className="order-3 flex w-full items-center gap-1 rounded-full bg-subtle p-1 ring-1 ring-line sm:order-none sm:w-auto"
          >
            {(
              [
                ["dispatch", t("view.dispatch"), Activity],
                ["phone", t("view.phone"), Phone],
                ["desk", t("view.desk"), Hospital],
              ] as const
            ).map(([key, label, Icon]) => {
              const isActive = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => switchView(key)}
                  className={`relative flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold transition sm:px-4 ${
                    isActive ? "bg-cream text-ink shadow-soft" : "text-muted hover:text-blood"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-blood" : "text-muted"}`} aria-hidden="true" />
                  {label}
                  {key === "phone" && (contacting || confirmed) && (
                    <Counter className="absolute -right-1 -top-1 ring-2 ring-white dark:ring-slate-900">1</Counter>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Demo preset — one click fills the form and runs the pipeline. */}
            <label className="flex items-center gap-1.5">
              <span className="sr-only">{t("nav.preset")}</span>
              <select
                aria-label={t("nav.preset")}
                value=""
                onChange={(e) => {
                  if (e.target.value) handlePreset(e.target.value);
                }}
                className="rounded-full border border-blood/25 bg-cream px-3 py-2 text-[13px] font-semibold text-blood-dark shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15 dark:text-red-300"
              >
                <option value="">{t("nav.presetPlaceholder")}</option>
                {DEMO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {lang === "ur" ? p.labelUr : p.labelEn}
                  </option>
                ))}
              </select>
            </label>
            {/* Theme toggle — dark mode, next to the language toggle.
                Moon in light mode, sun in dark mode; the choice is
                stored and wins over the system preference from then on. */}
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? t("nav.themeLight") : t("nav.themeDark")}
              aria-pressed={theme === "dark"}
              title={theme === "dark" ? t("nav.themeLight") : t("nav.themeDark")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream text-blood-dark ring-1 ring-blood/25 transition hover:bg-blood-soft dark:text-red-300"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            {/* Language toggle — English / Urdu (RTL). */}
            <span className="flex overflow-hidden rounded-full ring-1 ring-blood/25" role="group" aria-label="Language">
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`px-3 py-2 text-[13px] font-bold ${
                  lang === "en" ? "bg-blood text-white" : "bg-cream text-blood-dark hover:bg-blood-soft dark:text-red-300"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("ur")}
                aria-pressed={lang === "ur"}
                className={`px-3 py-2 text-[13px] font-bold ${
                  lang === "ur" ? "bg-blood text-white" : "bg-cream text-blood-dark hover:bg-blood-soft dark:text-red-300"
                }`}
              >
                اردو
              </button>
            </span>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        {/* The hero and the landing sections belong to Live Dispatch only.
            Donor Phone and Hospital Desk are dedicated pages — when one
            of those tabs is open, the page shows only that view. */}
        {view === "dispatch" && (
          <>
            {/* The red line is back above the hero — it frames the top of
                the page and ties the hero to the brand. */}
            <div
              className="mt-6 h-1 w-full rounded-full bg-linear-to-r from-blood-dark via-blood to-blood-bright"
              aria-hidden="true"
            />

            {/* Hero — compact and beautiful: a deep red card with soft,
                curved edges, a live-system badge, the pitch on the left
                and the real numbers in a compact 2×2 block on the right,
                so the live product (form + map) starts near the top of
                the first screen. */}
            <header className="hero-in relative mt-4 overflow-hidden rounded-[2rem] bg-linear-to-br from-blood-dark via-blood to-blood-bright px-6 py-5 text-white shadow-[0_8px_16px_rgb(10_20_24/0.05),0_32px_80px_-28px_rgb(127_29_29/0.45)] sm:px-8 sm:py-6">
              {/* Soft radial glow + dot texture, so the red has depth. */}
              <span
                className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-blood-dark/60 blur-3xl"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage: "radial-gradient(rgba(255,255,255,0.7) 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
                aria-hidden="true"
              />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider ring-1 ring-white/25">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                      </span>
                      {t("hero.live")}
                    </span>
                  </p>
                  <h1 className="mt-3 font-display text-3xl leading-[1.05] tracking-tight sm:text-4xl">
                    {t("hero.title")}
                  </h1>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/85 sm:text-[15px]">
                    {t("hero.tagline")}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href="#request"
                      onClick={() => setView("dispatch")}
                      className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-blood shadow-[0_10px_24px_-10px_rgb(0_0_0/0.45)] transition-colors hover:bg-cream dark:hover:bg-slate-100"
                    >
                      {t("hero.ctaRequest")}
                    </a>
                    <a
                      href="#how-it-works"
                      className="rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      {t("hero.ctaHow")}
                    </a>
                    <button
                      type="button"
                      onClick={() => setRealDataOpen(true)}
                      className="rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      {t("hero.ctaRealData")}
                    </button>
                  </div>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-2 lg:w-64">
                  {[
                    { value: "200", label: t("hero.donors") },
                    { value: "5", label: t("hero.hospitals") },
                    { value: "5", label: t("hero.agents") },
                    { value: "12/12", label: t("hero.validation") },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/20 bg-white/10 px-3 py-2 backdrop-blur-sm"
                    >
                      <p className="font-display text-lg leading-none sm:text-xl">{stat.value}</p>
                      <p className="mt-1 text-[10px] leading-snug text-white/75">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </header>

            {banner && (
              <p
                className="mt-4 rounded-2xl border border-blood/20 bg-linear-to-r from-blood-soft via-cream to-blood-soft px-5 py-3.5 text-sm shadow-soft"
                role="status"
              >
                {banner}
              </p>
            )}
          </>
        )}

        {/* The live product — the working app, front and centre. */}
        <main id="product" className="mt-8 scroll-mt-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">
            {t("product.kicker")}
          </p>
          {/* The view switcher lives in the top header — the main
              screen is Live Dispatch; Donor Phone and Hospital Desk are
              separate views reached from the header tabs. */}
          {/* Live Dispatch — kept mounted across view switches (hidden, not
              unmounted) because the Leaflet map breaks if it is destroyed
              and recreated on every tab switch. */}
          <div className={view === "dispatch" ? "" : "hidden"}>
            <div className="mt-4 grid gap-4 lg:grid-cols-[340px_1fr_320px]">
            <div className="order-1 min-w-0 space-y-4 lg:order-1">
              <RequestForm
                onSubmit={handleSubmit}
                preset={preset}
                hospitals={hospitals}
                submitting={autoParsing || ["intake", "matching", "verifying", "coordinating", "escalating"].includes(stage)}
              />
              <PriorityDonor
                donor={verified[0] ?? null}
                request={request}
                contacting={contacting}
                confirmed={confirmed}
                replies={replies}
                verifiedCount={verified.length}
                rejectedCount={rejected.length}
                hospitals={hospitals}
              />
            </div>
              <LiveMap request={request} matches={matches} radiusKm={radiusKm} visible={view === "dispatch"} dark={theme === "dark"} donors={donors} hospitals={hospitals} />
              <AgentTrace
                activeIndex={activeIndex}
                completed={completed}
                details={details}
                statuses={statuses}
                titles={titles}
                escalated={escalated}
                startedAt={startedAt}
                showDonorPhone={contacting !== null || confirmed !== null}
                onOpenDonorPhone={() => switchView("phone")}
                isContacting={contacting !== null}
                onReply={handleReply}
              />
            </div>
            <section className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="panel-in transition duration-200 hover:-translate-y-0.5" style={{ animationDelay: "0ms" }}>
                <RejectedMatch rejected={rejected} />
              </div>
              <div className="panel-in transition duration-200 hover:-translate-y-0.5" style={{ animationDelay: "60ms" }}>
                <EscalationTimer
                  startedAt={startedAt}
                  confirmed={confirmed !== null}
                  escalated={escalated}
                  radiusKm={radiusKm}
                  onEscalate={escalate}
                />
              </div>
              <div className="panel-in transition duration-200 hover:-translate-y-0.5" style={{ animationDelay: "120ms" }}>
                <HospitalDashboard
                  request={request}
                  verifiedCount={verified.length}
                  rejectedCount={rejected.length}
                  confirmed={confirmed}
                  escalated={escalated}
                  radiusKm={radiusKm}
                />
              </div>
              <div className="panel-in transition duration-200 hover:-translate-y-0.5" style={{ animationDelay: "180ms" }}>
                <DonorPhonePanel
                  contacting={contacting}
                  confirmed={confirmed}
                  queuePosition={contactedCount + 1}
                  queueTotal={verified.length}
                  requestGroup={request?.bloodGroup}
                />
              </div>
            </section>
          </div>
          {view === "phone" && (
            <section id="donor-phone" className="mx-auto mt-4 max-w-5xl py-2">
              <div className="grid items-start gap-6 md:grid-cols-12">
                {/* Explainer card — the "Seeded simulator" badge, the
                    heading, the honest intro, the live details box, and
                    the return button. */}
                <div className="rounded-2xl border border-line bg-cream p-5 shadow-soft md:col-span-5">
                  <p className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800">
                      {t("donorPhone.seeded")}
                    </span>
                    <span className="font-mono text-xs font-semibold text-muted">
                      {t("donorPhone.agent4")}
                    </span>
                  </p>
                  <h2 className="mt-4 text-lg font-extrabold leading-tight tracking-tight">
                    {t("donorPhone.title")}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{t("donorPhone.intro")}</p>
                  <div className="mt-4 space-y-2.5 rounded-xl border border-line bg-subtle p-3.5 text-xs">
                    <p className="flex justify-between gap-2">
                      <span className="text-muted">{t("donorPhone.activeRequest")}:</span>
                      <span className="font-mono font-bold text-blood">
                        {request
                          ? `${request.bloodGroup} · ${request.units}u · ${HOSPITAL_SHORT[request.hospital] ?? request.hospital}`
                          : "—"}
                      </span>
                    </p>
                    <p className="flex justify-between gap-2">
                      <span className="text-muted">{t("donorPhone.contacting")}:</span>
                      <span className="font-bold text-ink">
                        {contacting
                          ? contacting.donor.name
                          : confirmed
                            ? confirmed.donor.name
                            : "—"}
                      </span>
                    </p>
                    <p className="flex justify-between gap-2">
                      <span className="text-muted">{t("donorPhone.queue")}:</span>
                      <span className="font-mono text-ink">
                        {contacting || confirmed ? `${contactedCount + 1} of ${verified.length} verified` : "—"}
                      </span>
                    </p>
                    <p className="flex justify-between gap-2">
                      <span className="text-muted">{t("donorPhone.verification")}:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">{t("donorPhone.verified3")}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchView("dispatch")}
                    className="mt-4 w-full rounded-xl border border-line bg-cream px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-subtle"
                  >
                    {t("donorPhone.return")}
                  </button>
                </div>
                {/* The full phone — the real incoming call lives here. */}
                <div className="flex justify-center md:col-span-7">
                  <DonorCard
                    contacting={contacting}
                    confirmed={confirmed}
                    message={contacting && request ? buildContactMessage(contacting.donor, request) : ""}
                    onReply={handleReply}
                    queuePosition={contactedCount + 1}
                    queueTotal={verified.length}
                    declinedCount={declinedCount}
                    hospitalName={request?.hospital}
                    requestGroup={request?.bloodGroup}
                  />
                </div>
              </div>
            </section>
          )}
          {view === "desk" && (
            <section id="hospital-desk" className="mt-4">
              {/* Gemini's Desk page has no separate header card — the
                  KPI strip comes first, then the table card (which
                  carries its own heading), then the National Context
                  strip. All inside HospitalDesk. */}
              <HospitalDesk
                history={history}
                verifiedCount={verified.length}
                rejectedCount={rejected.length}
                radiusKm={radiusKm}
                onInspect={handleInspectRecord}
                persistent={registrySource === "firestore"}
              />
              <a
                href="#/hospital"
                className="mt-4 inline-block text-xs font-semibold text-blood underline decoration-blood/30 underline-offset-2 hover:decoration-blood"
              >
                {t("common.viewFull")}
              </a>
            </section>
          )}
        </main>

        {view === "dispatch" && (
          <>
            {/* How it works — the five-agent pipeline, as a product tour. */}
            <section id="how-it-works" className="mt-14 scroll-mt-20">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">{t("how.kicker")}</p>
          <h2 className="mt-1 font-display text-3xl leading-snug">{t("how.title")}</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{t("how.intro")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {AGENT_CARDS.map((agent, i) => (
              <article key={agent.name} className="rounded-3xl border border-line bg-cream p-5 shadow-soft">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blood-soft text-blood">
                  <agent.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                  Step {i + 1}
                </p>
                <h3 className="mt-1 font-display text-xl">
                  {t(`agent.${agent.name.toLowerCase()}`)}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{agent.detail}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Why it matters — the scale of the problem, in verified numbers. */}
        <section id="impact" className="mt-14 scroll-mt-20 rounded-3xl bg-ink p-6 text-cream shadow-lift dark:bg-[#0f172a] dark:text-slate-100 sm:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood-bright">
            {t("impact.kicker")}
          </p>
          <h2 className="mt-1 font-display text-3xl leading-snug">{t("impact.title")}</h2>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-cream/70 dark:text-slate-400">{t("impact.intro")}</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACT_STATS.map((stat) => (
              <div key={stat.value} className="rounded-2xl border border-cream/15 bg-cream/5 p-5 dark:border-white/10 dark:bg-white/5">
                <p className="font-display text-4xl text-white">{stat.value}</p>
                <p className="mt-2 text-sm leading-relaxed text-cream/70 dark:text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-14 border-t border-line py-6 text-[13px] leading-relaxed text-muted">
          <p>{t("footer.honesty")}</p>
        </footer>
          </>
        )}
      </div>

      {/* Bottom nav REMOVED (3 Dec, his call): no nav bar at the bottom.
          The view switcher lives in the top header now, like Gemini —
          one tab bar, centred in the header, each tab a dedicated page. */}

      <ChatPanel />
      <RealDataGuide open={realDataOpen} onClose={() => setRealDataOpen(false)} />
    </div>
  );
}
