import { generateText } from "../services/gemini";
import { BLOOD_GROUPS, type BloodGroup, type EmergencyRequest, type Urgency } from "../types";

/**
 * Intake Agent — parses a free-text request (Urdu / English, or a mix)
 * into a structured EmergencyRequest.
 *
 * Two paths, labelled honestly wherever they surface:
 *  - Gemini (when VITE_GEMINI_API_KEY is set — on Vercel): the model
 *    extracts group, units, hospital, urgency and contact name.
 *  - Local parser (no key, or the model call fails): deterministic
 *    regex/keyword extraction. Best-effort — the form fields stay
 *    editable, so a wrong parse is correctable in one click.
 *
 * Returns a Partial — only the fields it is confident about. The
 * caller merges it over the form's current values.
 */
export interface IntakeResult {
  parsed: Partial<EmergencyRequest>;
  source: "gemini" | "local";
  note: string;
}

const KNOWN_HOSPITALS = [
  "Aga Khan University Hospital",
  "Shaukat Khanum Memorial Hospital",
  "Allied Hospital",
  "DHQ Hospital Gojra",
  "Services Hospital",
] as const;

const HOSPITAL_KEYWORDS: Array<[string, (typeof KNOWN_HOSPITALS)[number]]> = [
  ["aga khan", "Aga Khan University Hospital"],
  ["shaukat", "Shaukat Khanum Memorial Hospital"],
  ["allied", "Allied Hospital"],
  ["dhq", "DHQ Hospital Gojra"],
  ["services", "Services Hospital"],
  ["gojra", "DHQ Hospital Gojra"],
];

function hospitalFromText(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [keyword, name] of HOSPITAL_KEYWORDS) {
    if (lower.includes(keyword)) return name;
  }
  return null;
}

function bloodGroupFromText(text: string): BloodGroup | null {
  const m = text.match(/\b(AB|A|B|O)[\s-]*(\+|-|positive|negative|pos|neg|\+ve|-ve)\b/i);
  if (!m) return null;
  const letter = m[1].toUpperCase() as "AB" | "A" | "B" | "O";
  const sign = m[2].toLowerCase();
  const rh = sign === "+" || sign === "positive" || sign === "pos" || sign === "+ve" ? "+" : "-";
  const group = `${letter}${rh}` as BloodGroup;
  return (BLOOD_GROUPS as string[]).includes(group) ? group : null;
}

function unitsFromText(text: string): number | null {
  const m = text.match(/(\d+)\s*(unit|units|bottle|bottles|bag|bags|pint|pints)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 10 ? n : null;
}

function urgencyFromText(text: string): Urgency | null {
  const lower = text.toLowerCase();
  if (
    lower.includes("critical") ||
    lower.includes("emergency") ||
    lower.includes("surgery in 2") ||
    lower.includes("life") ||
    lower.includes("2 hours") ||
    lower.includes("2 hrs")
  ) {
    return "critical";
  }
  if (lower.includes("urgent") || lower.includes("today") || lower.includes("asap") || lower.includes("abhi")) {
    return "urgent";
  }
  if (lower.includes("scheduled") || lower.includes("planned") || lower.includes("tomorrow")) {
    return "scheduled";
  }
  return null;
}

/** Deterministic local parse — no model, no key, always available. */
export function parseRequestTextLocal(text: string): Partial<EmergencyRequest> {
  const parsed: Partial<EmergencyRequest> = {};
  const bloodGroup = bloodGroupFromText(text);
  if (bloodGroup) parsed.bloodGroup = bloodGroup;
  const units = unitsFromText(text);
  if (units) parsed.units = units;
  const hospital = hospitalFromText(text);
  if (hospital) parsed.hospital = hospital;
  const urgency = urgencyFromText(text);
  if (urgency) parsed.urgency = urgency;
  return parsed;
}

function isValidPartial(p: Partial<EmergencyRequest>): boolean {
  if (p.bloodGroup && !(BLOOD_GROUPS as string[]).includes(p.bloodGroup)) return false;
  if (p.hospital && !(KNOWN_HOSPITALS as readonly string[]).includes(p.hospital)) return false;
  if (p.urgency && !["critical", "urgent", "scheduled"].includes(p.urgency)) return false;
  if (p.units !== undefined && (p.units < 1 || p.units > 10)) return false;
  return true;
}

export async function parseRequestText(text: string): Promise<IntakeResult> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Intake needs some text to parse.");

  // Gemini path — the model extracts a JSON object.
  try {
    const prompt = [
      "You are the Intake agent for Khoon-e-Hayat, an emergency blood-donor coordination system in Pakistan.",
      "Parse this request (Urdu, English, or a mix) into JSON. Known hospitals:",
      ...KNOWN_HOSPITALS.map((h) => `- ${h}`),
      "Blood groups: O-, O+, A-, A+, B-, B+, AB-, AB+.",
      "Urgency: critical (surgery within 2 hours / life-threatening), urgent (needed today), scheduled (planned transfusion).",
      "Return ONLY a JSON object, no other text:",
      '{"bloodGroup": "...", "units": 2, "hospital": "<exact name from the list, or null>", "urgency": "...", "contactName": "<name if stated, or null>"}',
      "Use null for any field not stated (units defaults to 1 when not stated).",
      `Request: """${trimmed}"""`,
    ].join("\n");
    const raw = await generateText(prompt);
    const jsonText = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(jsonText) as Partial<EmergencyRequest>;
    // Normalise nulls out, then validate against the known lists.
    for (const key of Object.keys(parsed) as Array<keyof EmergencyRequest>) {
      if (parsed[key] === null) delete parsed[key];
    }
    if (!isValidPartial(parsed)) throw new Error("Gemini returned a value outside the known lists.");
    const filled = Object.keys(parsed).length;
    return {
      parsed,
      source: "gemini",
      note:
        filled > 0
          ? `Intake parsed with Gemini: ${filled} field${filled === 1 ? "" : "s"} filled.`
          : "Gemini could not pick out any field — check the form below.",
    };
  } catch {
    // Local fallback — deterministic, always available.
    const parsed = parseRequestTextLocal(trimmed);
    const filled = Object.keys(parsed).length;
    return {
      parsed,
      source: "local",
      note:
        filled > 0
          ? `Intake parsed locally (no Gemini key on this device): ${filled} field${filled === 1 ? "" : "s"} filled — check them below.`
          : "Intake could not pick out any field from that text — fill the form below.",
    };
  }
}
