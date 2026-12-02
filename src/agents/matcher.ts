import { matchDonors } from "../lib/bloodRules";
import type { Donor, EmergencyRequest, MatchResult } from "../types";

/**
 * Matcher Agent — ranks donors by compatibility (incl. Rh), distance,
 * then longest since last donation. The ranking itself is deterministic
 * TypeScript (bloodRules.ts); the agent's job is orchestrating it.
 */
export function rankDonors(
  donors: Donor[],
  distances: Map<string, number>,
  request: EmergencyRequest,
  now: Date,
  maxDistanceKm: number = Number.POSITIVE_INFINITY,
): MatchResult[] {
  return matchDonors(donors, distances, request, now, maxDistanceKm);
}
