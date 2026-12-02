import { rejectionReason } from "../lib/bloodRules";
import type { MatchResult } from "../types";

/**
 * Verifier Agent — THE checking step. Re-checks every ranked match
 * against the eligibility rules right now and splits the list into
 * verified and rejected-with-reason. A wrong blood group is dangerous,
 * not just wrong, so this runs independent of the Matcher.
 */
export interface VerificationOutcome {
  verified: MatchResult[];
  rejected: MatchResult[];
}

export function verifyMatches(matches: MatchResult[], now: Date): VerificationOutcome {
  const verified: MatchResult[] = [];
  const rejected: MatchResult[] = [];
  for (const m of matches) {
    const reason = rejectionReason(m.donor, now);
    if (reason) rejected.push({ ...m, verified: false, rejectedReason: reason });
    else verified.push({ ...m, verified: true, rejectedReason: undefined });
  }
  return { verified, rejected };
}
