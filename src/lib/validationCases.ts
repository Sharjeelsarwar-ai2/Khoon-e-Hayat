import type { Donor, EmergencyRequest } from "../types";
import type { ValidationCase } from "./validation";

/**
 * The 12-request validation set (architecture §6, validation-report.md).
 * Fixed "now" so the run is deterministic: 2026-12-02, the rehearsal day.
 * Synthetic donors with exact dates/distances — no seeded-registry
 * dependence, so a failure points at the rules, not the data.
 * Pass bar: 12/12, zero wrong-group matches. A wrong-group match is a
 * fail, not a warning.
 *
 * Each case states what the matcher MUST produce: the verified donor ids
 * in exact order, and the rejected donor ids. The runner
 * (scripts/run-validation.ts) also asserts no incompatible donor appears
 * in the matches at all.
 */

export const VALIDATION_NOW = new Date("2026-12-02T12:00:00+05:00");

function donor(
  id: string,
  bloodGroup: Donor["bloodGroup"],
  city: Donor["city"],
  lastDonationDate: string | null,
  healthFlags: string[] = [],
): Donor {
  return {
    id,
    name: `Test Donor ${id}`,
    bloodGroup,
    city,
    area: "Test Area",
    lastDonationDate,
    healthFlags,
    phoneSeeded: true,
    isDemoData: true,
  };
}

function request(
  id: string,
  bloodGroup: EmergencyRequest["bloodGroup"],
  hospital = "Aga Khan University Hospital",
): EmergencyRequest {
  return {
    id,
    bloodGroup,
    units: 1,
    hospital,
    urgency: "critical",
    contactName: "Test Family",
    createdAt: VALIDATION_NOW.toISOString(),
    status: "searching",
  };
}

export interface ValidationExpectation {
  caseId: string;
  verifiedInOrder: string[];
  rejected: string[];
  note: string;
}

export const VALIDATION_CASES: ValidationCase[] = [
  // 1. O- recipient: ONLY O- donors may match. An O+ donor 1 km away
  //    must not appear at all — Rh safety, the most dangerous failure.
  {
    request: request("v01", "O-"),
    donors: [
      donor("v01-far", "O-", "Lahore", "2026-06-12"),
      donor("v01-near", "O+", "Lahore", null),
    ],
    distances: new Map([
      ["v01-far", 14],
      ["v01-near", 1],
    ]),
  },
  // 2. O+ recipient: O- and O+ only. A+ at 2 km must be absent.
  {
    request: request("v02", "O+"),
    donors: [
      donor("v02-a", "O-", "Karachi", null),
      donor("v02-b", "O+", "Karachi", "2026-05-01"),
      donor("v02-c", "A+", "Karachi", null),
    ],
    distances: new Map([
      ["v02-a", 9],
      ["v02-b", 4],
      ["v02-c", 2],
    ]),
  },
  // 3. A- recipient: O- and A- only. A+ (Rh+) must be absent.
  {
    request: request("v03", "A-"),
    donors: [
      donor("v03-a", "A-", "Lahore", null),
      donor("v03-b", "O-", "Lahore", "2026-04-10"),
      donor("v03-c", "A+", "Lahore", null),
    ],
    distances: new Map([
      ["v03-a", 6],
      ["v03-b", 11],
      ["v03-c", 1],
    ]),
  },
  // 4. AB+ recipient (universal recipient): every group may match,
  //    nearest first.
  {
    request: request("v04", "AB+"),
    donors: [
      donor("v04-a", "AB-", "Faisalabad", null),
      donor("v04-b", "B+", "Faisalabad", "2026-07-20"),
      donor("v04-c", "O-", "Faisalabad", null),
    ],
    distances: new Map([
      ["v04-a", 12],
      ["v04-b", 3],
      ["v04-c", 7],
    ]),
  },
  // 5. AB- rare group: only Rh- groups (O-, A-, B-, AB-). A+ absent.
  //    Verifies distance ordering across groups.
  {
    request: request("v05", "AB-"),
    donors: [
      donor("v05-a", "AB-", "Gojra", null),
      donor("v05-b", "B-", "Gojra", "2026-03-15"),
      donor("v05-c", "O-", "Gojra", null),
      donor("v05-d", "A+", "Gojra", null),
    ],
    distances: new Map([
      ["v05-a", 15],
      ["v05-b", 5],
      ["v05-c", 9],
      ["v05-d", 2],
    ]),
  },
  // 6. Too-soon donor: donated 2026-10-20, 43 days before now — must be
  //    REJECTED with a reason, never verified. Boundary donor donated
  //    2026-09-03, exactly 90 days ago — eligible (rule is days < 90).
  {
    request: request("v06", "O-"),
    donors: [
      donor("v06-soon", "O-", "Lahore", "2026-10-20"),
      donor("v06-edge", "O-", "Lahore", "2026-09-03"),
      donor("v06-ok", "O-", "Lahore", null),
    ],
    distances: new Map([
      ["v06-soon", 2],
      ["v06-edge", 8],
      ["v06-ok", 5],
    ]),
  },
  // 7. Health flag: compatible, last donated long ago, but flagged
  //    "recent illness" — must be REJECTED. The clean donor verifies.
  {
    request: request("v07", "B+"),
    donors: [
      donor("v07-flagged", "B+", "Karachi", "2026-01-10", ["recent illness"]),
      donor("v07-clean", "O+", "Karachi", "2026-06-01"),
    ],
    distances: new Map([
      ["v07-flagged", 3],
      ["v07-clean", 10],
    ]),
  },
  // 8. Distance ordering: three eligible donors at 12 / 3 / 7 km must
  //    come back 3, 7, 12 — nearest first, regardless of input order.
  {
    request: request("v08", "A+"),
    donors: [
      donor("v08-far", "A+", "Lahore", null),
      donor("v08-near", "O+", "Lahore", null),
      donor("v08-mid", "A-", "Lahore", null),
    ],
    distances: new Map([
      ["v08-far", 12],
      ["v08-near", 3],
      ["v08-mid", 7],
    ]),
  },
  // 9. Recency tie-break: same distance (5 km) — a donor who never
  //    donated ranks before one who donated 2026-06-01 (184 days ago).
  {
    request: request("v09", "O+"),
    donors: [
      donor("v09-old", "O+", "Faisalabad", "2026-06-01"),
      donor("v09-never", "O-", "Faisalabad", null),
    ],
    distances: new Map([
      ["v09-old", 5],
      ["v09-never", 5],
    ]),
  },
  // 10. No compatible donor: B- request, only B+ and AB+ donors exist.
  //     Honest empty — zero verified, zero matches, never a fake match.
  {
    request: request("v10", "B-"),
    donors: [
      donor("v10-a", "B+", "Gojra", null),
      donor("v10-b", "AB+", "Gojra", null),
    ],
    distances: new Map([
      ["v10-a", 4],
      ["v10-b", 6],
    ]),
  },
  // 11. Radius: a compatible, eligible donor 40 km away is OUT of the
  //     25 km first radius — must not appear at all (out of range, not
  //     rejected). Only the 3 km donor verifies.
  {
    request: request("v11", "O-"),
    donors: [
      donor("v11-near", "O-", "Lahore", null),
      donor("v11-far", "O-", "Lahore", null),
    ],
    distances: new Map([
      ["v11-near", 3],
      ["v11-far", 40],
    ]),
    maxDistanceKm: 25,
  },
  // 12. Escalation widening: same donors, radius doubled to 50 km —
  //     the 40 km donor now appears, after the 3 km donor.
  {
    request: request("v12", "O-"),
    donors: [
      donor("v12-near", "O-", "Lahore", null),
      donor("v12-far", "O-", "Lahore", null),
    ],
    distances: new Map([
      ["v12-near", 3],
      ["v12-far", 40],
    ]),
    maxDistanceKm: 50,
  },
];

export const VALIDATION_EXPECTATIONS: ValidationExpectation[] = [
  { caseId: "v01", verifiedInOrder: ["v01-far"], rejected: [], note: "O- gets O- only; O+ at 1 km absent" },
  { caseId: "v02", verifiedInOrder: ["v02-b", "v02-a"], rejected: [], note: "O+ gets O-/O+ nearest first; A+ absent" },
  { caseId: "v03", verifiedInOrder: ["v03-a", "v03-b"], rejected: [], note: "A- gets O-/A- only; A+ absent" },
  { caseId: "v04", verifiedInOrder: ["v04-b", "v04-c", "v04-a"], rejected: [], note: "AB+ universal recipient, nearest first" },
  { caseId: "v05", verifiedInOrder: ["v05-b", "v05-c", "v05-a"], rejected: [], note: "AB- gets Rh- only; A+ absent" },
  { caseId: "v06", verifiedInOrder: ["v06-ok", "v06-edge"], rejected: ["v06-soon"], note: "43-day donor rejected; exactly-90-day donor eligible" },
  { caseId: "v07", verifiedInOrder: ["v07-clean"], rejected: ["v07-flagged"], note: "Health-flagged donor rejected despite compatibility" },
  { caseId: "v08", verifiedInOrder: ["v08-near", "v08-mid", "v08-far"], rejected: [], note: "Distance ordering 3, 7, 12 km" },
  { caseId: "v09", verifiedInOrder: ["v09-never", "v09-old"], rejected: [], note: "Never-donated ranks before 184-day donor at equal distance" },
  { caseId: "v10", verifiedInOrder: [], rejected: [], note: "No compatible donor — honest empty, no fake match" },
  { caseId: "v11", verifiedInOrder: ["v11-near"], rejected: [], note: "40 km donor outside the 25 km radius — absent, not rejected" },
  { caseId: "v12", verifiedInOrder: ["v12-near", "v12-far"], rejected: [], note: "Radius doubled to 50 km — the 40 km donor appears" },
];
