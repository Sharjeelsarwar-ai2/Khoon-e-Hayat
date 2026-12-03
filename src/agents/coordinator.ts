import type { Donor, EmergencyRequest, MatchResult } from "../types";

/**
 * Coordinator Agent — contacts verified donors in priority order,
 * handles replies, books the slot.
 *
 * The contact step runs through the donor-phone simulator view (the
 * seeded donor accepts/declines in-app) so the loop is genuinely
 * end-to-end in the demo. Never fake a confirmation from a real
 * person — the message is labelled a demo message and no real SMS
 * is ever sent.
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

const URGENCY_PHRASE: Record<EmergencyRequest["urgency"], string> = {
  critical: "surgery is within 2 hours — this is urgent",
  urgent: "it is needed today",
  scheduled: "it is a planned transfusion",
};

/** The message the donor sees on their (simulated) phone. Template-based — deterministic, no model call. */
export function buildContactMessage(donor: Donor, request: EmergencyRequest): string {
  return (
    `Khoon-e-Hayat: ${request.hospital} needs ${request.units} unit${request.units === 1 ? "" : "s"} ` +
    `of ${request.bloodGroup} blood — ${URGENCY_PHRASE[request.urgency]}. ` +
    `Hi ${donor.name.split(" ")[0]}, you are the nearest verified ${request.bloodGroup} donor ` +
    `(${donor.area}, ${donor.city}). Reply YES if you can come, or NO if you can't. ` +
    `(Sample message — no real SMS sent.)`
  );
}
