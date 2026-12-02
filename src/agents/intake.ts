import type { EmergencyRequest } from "../types";

/**
 * Intake Agent — parses a free-text request (Urdu / English) into a
 * structured EmergencyRequest. Gemini prompt lands on build day;
 * until then the typed form in RequestForm.tsx is the intake.
 */
export async function parseRequestText(text: string): Promise<Partial<EmergencyRequest>> {
  void text;
  throw new Error("Intake agent not wired yet — build day (Mon 1 Dec).");
}
