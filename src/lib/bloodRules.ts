import type { BloodGroup, Donor, EmergencyRequest, MatchResult } from "../types";

/**
 * Blood rules — deterministic, testable, no AI.
 * A wrong blood group is dangerous, not just wrong, so the
 * compatibility matrix and the eligibility checks live here,
 * not inside any model call. The Verifier agent calls these.
 */

/** Donor groups a recipient of `recipient` can safely receive from. */
const COMPATIBLE_DONORS: Record<BloodGroup, BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

export function canReceive(recipient: BloodGroup, donorGroup: BloodGroup): boolean {
  return COMPATIBLE_DONORS[recipient].includes(donorGroup);
}

/** Minimum gap between donations: 3 months. */
export const MIN_DONATION_GAP_DAYS = 90;

export function daysSince(dateIso: string | null, now: Date): number | null {
  if (!dateIso) return null;
  const ms = now.getTime() - new Date(dateIso).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

/**
 * Returns the reason a donor is NOT eligible, or null when eligible.
 * Order matters: group incompatibility is checked by the Matcher
 * before this runs; here we check recency and health flags.
 */
export function rejectionReason(donor: Donor, now: Date): string | null {
  if (donor.healthFlags.length > 0) {
    return `Health flag: ${donor.healthFlags.join(", ")}`;
  }
  const days = daysSince(donor.lastDonationDate, now);
  if (days !== null && days < MIN_DONATION_GAP_DAYS) {
    const weeks = Math.max(1, Math.round(days / 7));
    return `Donated ${weeks} week${weeks === 1 ? "" : "s"} ago — under 3 months`;
  }
  return null;
}

export function isEligible(donor: Donor, now: Date): boolean {
  return rejectionReason(donor, now) === null;
}

export interface RankedCandidate {
  donor: Donor;
  distanceKm: number;
}

/**
 * Rank verified candidates: compatible first (callers must filter by
 * canReceive before passing donors in), then nearest, then longest
 * since last donation. Donors who never donated rank first on recency.
 */
export function rankCandidates(candidates: RankedCandidate[], now: Date): RankedCandidate[] {
  return [...candidates].sort((a, b) => {
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    const aDays = daysSince(a.donor.lastDonationDate, now) ?? Number.POSITIVE_INFINITY;
    const bDays = daysSince(b.donor.lastDonationDate, now) ?? Number.POSITIVE_INFINITY;
    return bDays - aDays;
  });
}

/** Full match pass for one request: filter, verify, rank.
 * `maxDistanceKm` limits the search radius (escalation widens it);
 * default is no limit. Donors beyond the radius never appear — they
 * are out of range, not rejected, so they are absent, not listed. */
export function matchDonors(
  donors: Donor[],
  distances: Map<string, number>,
  request: EmergencyRequest,
  now: Date,
  maxDistanceKm: number = Number.POSITIVE_INFINITY,
): MatchResult[] {
  const compatible = donors.filter((d) => canReceive(request.bloodGroup, d.bloodGroup));
  const ranked = rankCandidates(
    compatible
      .map((d) => ({ donor: d, distanceKm: distances.get(d.id) ?? Number.POSITIVE_INFINITY }))
      .filter((c) => c.distanceKm <= maxDistanceKm),
    now,
  );
  return ranked.map(({ donor, distanceKm }) => {
    const reason = rejectionReason(donor, now);
    return reason
      ? { donor, distanceKm, verified: false, rejectedReason: reason }
      : { donor, distanceKm, verified: true };
  });
}
