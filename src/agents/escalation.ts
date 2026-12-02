/**
 * Escalation Agent — if no confirmation within the window: widen the
 * radius, raise the urgency tier, alert the hospital desk.
 * The timer wiring lands on build day; the rules are already real.
 */

export const ESCALATION_WINDOW_MS = 5 * 60 * 1000; // 5 minutes, demo value

export function shouldEscalate(elapsedMs: number, confirmed: boolean): boolean {
  return !confirmed && elapsedMs >= ESCALATION_WINDOW_MS;
}

/** Each escalation doubles the search radius. */
export function widenRadius(currentKm: number): number {
  return currentKm * 2;
}
