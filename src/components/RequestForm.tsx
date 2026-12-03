import { useState } from "react";
import { HeartPulse, Sparkles } from "lucide-react";
import { BLOOD_GROUPS, type BloodGroup, type EmergencyRequest, type Urgency } from "../types";
import { SEEDED_HOSPITALS } from "../lib/seed";
import { parseRequestText } from "../agents/intake";

export type RequestDraft = Omit<EmergencyRequest, "id" | "createdAt" | "status">;

const URGENCY_LABELS: Record<Urgency, string> = {
  critical: "Critical — surgery within 2 hours",
  urgent: "Urgent — needed today",
  scheduled: "Scheduled — planned transfusion",
};

export default function RequestForm({ onSubmit }: { onSubmit: (draft: RequestDraft) => void }) {
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O-");
  const [hospital, setHospital] = useState(SEEDED_HOSPITALS[0].name);
  const [urgency, setUrgency] = useState<Urgency>("critical");
  const [units, setUnits] = useState(2);
  const [contactName, setContactName] = useState("");
  const [freeText, setFreeText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [intakeNote, setIntakeNote] = useState<string | null>(null);

  const handleParse = async () => {
    if (!freeText.trim() || parsing) return;
    setParsing(true);
    try {
      const { parsed, note } = await parseRequestText(freeText);
      if (parsed.bloodGroup) setBloodGroup(parsed.bloodGroup);
      if (parsed.hospital) setHospital(parsed.hospital);
      if (parsed.urgency) setUrgency(parsed.urgency);
      if (parsed.units) setUnits(parsed.units);
      if (parsed.contactName) setContactName(parsed.contactName);
      setIntakeNote(note);
    } catch (e) {
      setIntakeNote(e instanceof Error ? e.message : "Intake could not parse that text.");
    } finally {
      setParsing(false);
    }
  };

  return (
    <form
      id="request"
      className="rounded-3xl border border-line bg-cream p-6 shadow-lift ring-1 ring-blood/10"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ bloodGroup, hospital, urgency, units, contactName: contactName.trim() || "Family member" });
      }}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">New request</p>
      <h2 className="mt-1 font-display text-2xl leading-snug">Blood needed — where, and how urgently?</h2>
      <span className="mt-2 block h-0.5 w-10 rounded-full bg-linear-to-r from-blood to-blood-bright" aria-hidden="true" />

      <label className="mt-5 block text-[13px] font-semibold">
        Describe the need — Urdu or English
        <textarea
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          rows={2}
          placeholder="e.g. O negative chahiye, 2 units, Aga Khan hospital, surgery in 2 hours"
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
        />
      </label>
      <button
        type="button"
        onClick={handleParse}
        disabled={!freeText.trim() || parsing}
        className="mt-2 flex items-center gap-1.5 rounded-full bg-ink/5 px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-ink/10 disabled:opacity-40"
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        {parsing ? "Intake is reading…" : "Parse with Intake"}
      </button>
      {intakeNote && (
        <p className="mt-2 rounded-xl bg-blood-soft/70 px-3 py-2 text-xs leading-relaxed text-blood ring-1 ring-blood/15" role="status">
          {intakeNote}
        </p>
      )}

      <label className="mt-5 block text-[13px] font-semibold">
        Blood group
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
        >
          {BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        Hospital
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={hospital}
          onChange={(e) => setHospital(e.target.value)}
        >
          {SEEDED_HOSPITALS.map((h) => (
            <option key={h.id} value={h.name}>
              {h.name} — {h.city}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        Urgency
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={urgency}
          onChange={(e) => setUrgency(e.target.value as Urgency)}
        >
          {(Object.keys(URGENCY_LABELS) as Urgency[]).map((u) => (
            <option key={u} value={u}>
              {URGENCY_LABELS[u]}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        Units needed
        <input
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          type="number"
          min={1}
          max={10}
          value={units}
          onChange={(e) => setUnits(Math.max(1, Number(e.target.value) || 1))}
        />
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        Your name
        <input
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          type="text"
          placeholder="e.g. Ahmed Raza"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
        />
      </label>

      <button
        type="submit"
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-blood-dark via-blood to-blood-bright px-4 py-3.5 font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98]"
      >
        <HeartPulse className="h-5 w-5" aria-hidden="true" />
        Find donors
      </button>
      <p className="mt-3 text-center text-xs text-muted">
        Intake reads your words (Gemini when the key is set, a local parser otherwise) and fills the form.
      </p>
    </form>
  );
}
