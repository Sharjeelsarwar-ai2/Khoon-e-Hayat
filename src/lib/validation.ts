import { canReceive, matchDonors } from "./bloodRules";
import type { Donor, EmergencyRequest, MatchResult } from "../types";

/**
 * The 12-request validation runner (architecture §6).
 * Non-negotiable before any UI polish: every match must be
 * blood-group compatible including Rh, donors inside the 3-month
 * window must be excluded, always. Pass = 12/12, zero wrong-group
 * matches. A wrong-group match is a fail, not a warning.
 *
 * The 12-request test set itself is written on build day (Sat 29 Nov
 * per the plan); this runner is the harness it plugs into.
 */
export interface ValidationCase {
  request: EmergencyRequest;
  donors: Donor[];
  distances: Map<string, number>;
  /** Optional search radius — the escalation radius under test. Default: no limit. */
  maxDistanceKm?: number;
}

export interface ValidationResult {
  requestId: string;
  passed: boolean;
  failures: string[];
  matches: MatchResult[];
}

export function runValidationCase(testCase: ValidationCase, now: Date): ValidationResult {
  const failures: string[] = [];
  const matches = matchDonors(
    testCase.donors,
    testCase.distances,
    testCase.request,
    now,
    testCase.maxDistanceKm,
  );

  // 1. Every verified match must be blood-group compatible — checked
  //    again here, independent of the matcher. Defence in depth.
  for (const m of matches) {
    if (m.verified && !canReceive(testCase.request.bloodGroup, m.donor.bloodGroup)) {
      failures.push(
        `WRONG GROUP: ${m.donor.name} (${m.donor.bloodGroup}) matched for ${testCase.request.bloodGroup}`,
      );
    }
  }

  // 2. No donor inside the 3-month window may be verified.
  for (const m of matches) {
    if (m.verified && m.donor.lastDonationDate) {
      const days = Math.floor(
        (now.getTime() - new Date(m.donor.lastDonationDate).getTime()) / (1000 * 60 * 60 * 24),
      );
      if (days < 90) {
        failures.push(`TOO SOON: ${m.donor.name} donated ${days} days ago but is verified`);
      }
    }
  }

  // 3. No donor with a health flag may be verified.
  for (const m of matches) {
    if (m.verified && m.donor.healthFlags.length > 0) {
      failures.push(`HEALTH FLAG: ${m.donor.name} (${m.donor.healthFlags.join(", ")}) is verified`);
    }
  }

  return { requestId: testCase.request.id, passed: failures.length === 0, failures, matches };
}
