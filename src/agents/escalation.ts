/**
 * Escalation Agent — if no confirmation within the window: widen the
 * radius, raise the urgency tier, alert the hospital desk.
 * The timer wiring lands on build day; the rules are already real.
 */

export const ESCALATION_WINDOW_MS = 5 * 60 * 1000; // 5 minutes, demo value

/** First search radius — same-city donors, roughly. */
export const INITIAL_RADIUS_KM = 25;

/** Widest radius — effectively nationwide for Pakistan. */
export const MAX_RADIUS_KM = 1600;

export function shouldEscalate(elapsedMs: number, confirmed: boolean): boolean {
  return !confirmed && elapsedMs >= ESCALATION_WINDOW_MS;
}

/** Each escalation doubles the search radius. */
export function widenRadius(currentKm: number): number {
  return currentKm * 2;
}
