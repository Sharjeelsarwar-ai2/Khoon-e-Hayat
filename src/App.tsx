import { useState } from "react";
import { Droplets } from "lucide-react";
import RequestForm, { type RequestDraft } from "./components/RequestForm";
import AgentTrace from "./components/AgentTrace";
import LiveMap from "./components/LiveMap";
import RejectedMatch from "./components/RejectedMatch";
import EscalationTimer from "./components/EscalationTimer";
import DonorCard from "./components/DonorCard";
import HospitalDashboard from "./components/HospitalDashboard";
import { SEEDED_DONORS, SEEDED_HOSPITALS } from "./lib/seed";
import { distancesFromHospital } from "./lib/geo";
import { matchDonors } from "./lib/bloodRules";
import type { EmergencyRequest, MatchResult } from "./types";

/**
 * Khoon-e-Hayat Agent — emergency blood-donor coordination.
 * The Matcher is real and drives the map: submitting a request runs the
 * blood-group + verification + ranking pass and the map fits the hospital
 * and its verified matches. Free-text Intake, Coordinator calls and the
 * donor-phone simulator wire up next.
 */
export default function App() {
  const [request, setRequest] = useState<EmergencyRequest | null>(null);
  const [matches, setMatches] = useState<MatchResult[] | null>(null);

  const handleSubmit = (draft: RequestDraft) => {
    const req: EmergencyRequest = {
      ...draft,
      id: `req-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: "searching",
    };
    const hospital =
      SEEDED_HOSPITALS.find((h) => h.name === draft.hospital) ?? SEEDED_HOSPITALS[0];
    const distances = distancesFromHospital(hospital, SEEDED_DONORS);
    setMatches(matchDonors(SEEDED_DONORS, distances, req, new Date()));
    setRequest(req);
  };

  const verifiedCount = (matches ?? []).filter((m) => m.verified).length;

  return (
    <div className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-6">
      <div
        className="mb-6 h-1 w-full rounded-full bg-linear-to-r from-blood-dark via-blood to-blood-bright"
        aria-hidden="true"
      />
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-blood-bright via-blood to-blood-dark text-white shadow-glow sm:h-12 sm:w-12">
          <Droplets className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
        </span>
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-blood sm:text-[11px] sm:tracking-[0.16em]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blood opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-blood" />
            </span>
            DevFest 2026 Buildathon — Agents of Change
          </p>
          <h1 className="font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl">Khoon-e-Hayat</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
            A family phones in at 2 AM — “O-negative needed, surgery in 2 hours” — and an agent team finds,
            verifies, and confirms a donor before the family finishes panicking.
          </p>
        </div>
      </header>

      {request && (
        <p
          className="mt-5 rounded-2xl border border-blood/20 bg-linear-to-r from-blood-soft via-cream to-blood-soft px-5 py-3.5 text-sm shadow-soft"
          role="status"
        >
          Request received: <strong>{request.bloodGroup}</strong>, {request.units} unit
          {request.units === 1 ? "" : "s"}, {request.hospital}, {request.urgency}. The Matcher found{" "}
          <strong>{verifiedCount} verified donor{verifiedCount === 1 ? "" : "s"}</strong> — the map shows
          them. Free-text Intake and Coordinator calls wire up next.
        </p>
      )}

      <main className="mt-6 grid gap-4 lg:grid-cols-[340px_1fr_320px]">
        <RequestForm onSubmit={handleSubmit} />
        <LiveMap request={request} matches={matches} />
        <AgentTrace hasRequest={request !== null} />
      </main>

      <section className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <RejectedMatch />
        <EscalationTimer />
        <DonorCard />
        <HospitalDashboard />
      </section>

      <footer className="mt-8 border-t border-line pt-5 text-[13px] leading-relaxed text-muted">
        Real Leaflet map + real Matcher, wired 2 Dec 2026. Free-text Intake, Coordinator calls and the
        donor-phone simulator wire up next. Donor registry is seeded demo data — no real people, no real
        phone numbers; pin positions are approximate within each donor&apos;s city.
      </footer>
    </div>
  );
}
