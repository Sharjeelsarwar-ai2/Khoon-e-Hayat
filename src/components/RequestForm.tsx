import { useState } from "react";
import { HeartPulse } from "lucide-react";
import { BLOOD_GROUPS, type BloodGroup, type EmergencyRequest, type Urgency } from "../types";
import { SEEDED_HOSPITALS } from "../lib/seed";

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

  return (
    <form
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
      <p className="mt-3 text-center text-xs text-muted">Free-text intake (Urdu / English) wires up on build day.</p>
    </form>
  );
}
