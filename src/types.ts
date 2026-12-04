export type BloodGroup = "O-" | "O+" | "A-" | "A+" | "B-" | "B+" | "AB-" | "AB+";

export const BLOOD_GROUPS: BloodGroup[] = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export type Urgency = "critical" | "urgent" | "scheduled";

export interface Donor {
  id: string;
  name: string; // Seeded demo name — realistic, plausible, correct group distribution
  bloodGroup: BloodGroup;
  city: "Karachi" | "Lahore" | "Gojra" | "Faisalabad";
  area: string; // Real area name, e.g. Gulshan-e-Iqbal
  lastDonationDate: string | null; // null = never donated
  healthFlags: string[]; // e.g. ["recent illness"] — any flag blocks verification
  phoneSeeded: boolean; // Always true in the demo — never a real person's number
  isDemoData: true; // Labelled honestly everywhere it appears
}

export interface EmergencyRequest {
  id: string;
  bloodGroup: BloodGroup;
  units: number;
  hospital: string;
  urgency: Urgency; // e.g. surgery in 2 hours = critical
  contactName: string;
  createdAt: string;
  status: "searching" | "donor-confirmed" | "escalated" | "no-donor-in-range" | "closed";
  /** Repeat every 15 days (thalassemia / regular transfusions). */
  recurring?: boolean;
  /** ISO date of the next transfusion — createdAt + 15 days when recurring. */
  nextDueDate?: string | null;
}

export interface MatchResult {
  donor: Donor;
  distanceKm: number;
  verified: boolean;
  rejectedReason?: string; // e.g. "Donated 6 weeks ago — under 3 months"
}

/**
 * One row of the Hospital Desk's request table — a real submitted
 * request from this session, with its live outcome. Nothing here is
 * invented: the counts come from the Matcher, the status from the
 * pipeline, the confirmed name from the donor's own reply.
 */
export interface RequestRecord {
  id: string;
  hospital: string;
  bloodGroup: BloodGroup;
  units: number;
  urgency: Urgency;
  status: "searching" | "confirmed" | "escalated" | "no-donor";
  verifiedCount: number;
  rejectedCount: number;
  confirmedName: string | null;
  /** ETA in minutes, set when a donor confirms (from the donor's real distance). */
  etaMin?: number | null;
  radiusKm: number;
  createdAt: string; // ISO timestamp
  /** Repeat every 15 days (thalassemia / regular transfusions). */
  recurring?: boolean;
  /** ISO date of the next transfusion — createdAt + 15 days when recurring. */
  nextDueDate?: string | null;
}
