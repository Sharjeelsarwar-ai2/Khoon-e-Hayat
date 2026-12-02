import type { MatchResult } from "../types";

/**
 * Coordinator Agent — contacts verified donors in priority order,
 * handles replies, books the slot.
 *
 * Build day: the contact step runs through the donor-phone simulator
 * view (the seeded donor accepts/declines in-app) so the loop is
 * genuinely end-to-end in the demo. Never fake a confirmation from a
 * real person.
 */
export function contactOrder(verified: MatchResult[]): MatchResult[] {
  return verified; // Already ranked: nearest, then longest since last donation.
}

export function recordReply(
  match: MatchResult,
  reply: "accepted" | "declined",
): MatchResult & { reply: "accepted" | "declined" } {
  return { ...match, reply };
}
