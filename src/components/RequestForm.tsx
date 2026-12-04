import { useEffect, useRef, useState } from "react";
import { HeartPulse, Mic, Sparkles } from "lucide-react";
import { BLOOD_GROUPS, type BloodGroup, type EmergencyRequest, type Urgency } from "../types";
import { SEEDED_HOSPITALS, type SeededHospital } from "../lib/seed";
import { parseRequestText } from "../agents/intake";
import { useLang } from "../lib/i18n";

export type RequestDraft = Omit<EmergencyRequest, "id" | "createdAt" | "status">;

/**
 * What the form hands App on submit, alongside the draft: the raw
 * free text and whether it was already parsed (via "Parse with
 * Intake"). App auto-parses unparsed text before running the
 * pipeline, instead of silently using the dropdown defaults.
 */
export interface SubmitMeta {
  freeText: string;
  parsed: boolean;
}

/** What App hands back after a submit: the draft it actually ran (the
    form's values plus any auto-parsed fields) and the Intake note. */
export interface SubmitResult {
  draft: RequestDraft;
  note: string | null;
}

const URGENCY_LABELS: Record<Urgency, string> = {
  critical: "Critical — surgery within 2 hours",
  urgent: "Urgent — needed today",
  scheduled: "Scheduled — planned transfusion",
};

/** Web Speech API — Chrome exposes it as webkitSpeechRecognition. */
type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; isFinal?: boolean }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition as SpeechRecognitionCtor) ?? (w.webkitSpeechRecognition as SpeechRecognitionCtor) ?? null;
}

export interface RequestFormProps {
  /** Runs the pipeline. Returns the draft actually run + the Intake
      note, so the form can show the auto-parsed fields; null when the
      submit was a no-op (duplicate of the active request). */
  onSubmit: (draft: RequestDraft, meta?: SubmitMeta) => Promise<SubmitResult | null>;
  /** A demo preset chosen in the navbar — fills the form when `key` changes. */
  preset?: { draft: RequestDraft; key: number } | null;
  /** A pipeline is running — the submit button is disabled until it resolves. */
  submitting?: boolean;
  /** Hospitals for the dropdown — the Firestore-loaded registry when
      available, the local seed otherwise (identical data). */
  hospitals?: SeededHospital[];
}

export default function RequestForm({ onSubmit, preset, submitting = false, hospitals = SEEDED_HOSPITALS }: RequestFormProps) {
  const { t } = useLang();
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>("O-");
  const [hospital, setHospital] = useState(hospitals[0]?.name ?? SEEDED_HOSPITALS[0].name);
  const [urgency, setUrgency] = useState<Urgency>("critical");
  const [units, setUnits] = useState(2);
  const [contactName, setContactName] = useState("");
  // Repeat every 15 days — thalassemia / regular transfusions. The
  // next due date (createdAt + 15 days) is computed on submit and
  // shown on the Desk.
  const [recurring, setRecurring] = useState(false);
  const [freeText, setFreeText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [intakeNote, setIntakeNote] = useState<string | null>(null);
  // The exact text last parsed via "Parse with Intake". The form is
  // "parsed" when the text is empty or unchanged since that parse —
  // editing the text after parsing makes it unparsed again, so a
  // submit auto-parses the new words.
  const parsedTextRef = useRef("");

  // ---- Real voice input (browser speech recognition, Urdu + English) ----
  const [voiceSupported] = useState(() => getSpeechRecognition() !== null);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"ur-PK" | "en-US">("ur-PK");
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recogRef = useRef<InstanceType<SpeechRecognitionCtor> | null>(null);

  // A preset fills the form (the navbar select runs the pipeline itself).
  const appliedPresetKey = useRef<number>(-1);
  useEffect(() => {
    if (!preset || preset.key === appliedPresetKey.current) return;
    appliedPresetKey.current = preset.key;
    setBloodGroup(preset.draft.bloodGroup);
    setHospital(preset.draft.hospital);
    setUrgency(preset.draft.urgency);
    setUnits(preset.draft.units);
    setContactName(preset.draft.contactName);
    setRecurring(preset.draft.recurring ?? false);
  }, [preset]);

  useEffect(() => () => recogRef.current?.stop(), []);

  const toggleVoice = () => {
    if (listening) {
      recogRef.current?.stop();
      return;
    }
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setVoiceNote(t("form.voiceUnsupported"));
      return;
    }
    const recog = new Ctor();
    recog.lang = voiceLang;
    recog.interimResults = true;
    recog.continuous = false;
    recog.onresult = (e) => {
      let text = "";
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0]?.transcript ?? "";
      if (text.trim()) setFreeText(text.trim());
    };
    recog.onerror = (e) => {
      setListening(false);
      if (e.error !== "aborted" && e.error !== "no-speech") setVoiceNote(t("form.voiceError"));
    };
    recog.onend = () => setListening(false);
    recogRef.current = recog;
    setVoiceNote(null);
    setListening(true);
    try {
      recog.start();
    } catch {
      setListening(false);
      setVoiceNote(t("form.voiceError"));
    }
  };

  const handleParse = async () => {
    if (!freeText.trim() || parsing) return;
    setParsing(true);
    try {
      const { parsed, note } = await parseRequestText(freeText);
      if (parsed.bloodGroup) setBloodGroup(parsed.bloodGroup);
      if (parsed.hospital) setHospital(parsed.hospital);
      if (parsed.urgency) setUrgency(parsed.urgency);
      if (parsed.units) setUnits(parsed.units);
      if (parsed.contactName) setContactName(parsed.contactName);
      parsedTextRef.current = freeText;
      setIntakeNote(note);
    } catch (e) {
      setIntakeNote(e instanceof Error ? e.message : "Intake could not parse that text.");
    } finally {
      setParsing(false);
    }
  };

  const urgencyLabel = (u: Urgency) =>
    u === "critical" ? t("urgency.critical") : u === "urgent" ? t("urgency.urgent") : t("urgency.scheduled");

  return (
    <form
      id="request"
      className="rounded-3xl border border-line bg-cream p-6 shadow-lift ring-1 ring-blood/10"
      onSubmit={async (e) => {
        e.preventDefault();
        const draft: RequestDraft = {
          bloodGroup,
          hospital,
          urgency,
          units,
          contactName: contactName.trim() || "Family member",
          recurring,
        };
        const meta: SubmitMeta = {
          freeText,
          parsed: !freeText.trim() || freeText === parsedTextRef.current,
        };
        const res = await onSubmit(draft, meta);
        if (!res) return;
        // Show the draft App actually ran (form values + auto-parsed
        // fields), so the visible form matches the pipeline. The name
        // field only syncs when a real name was used — an empty name
        // stays empty instead of filling itself with "Family member".
        setBloodGroup(res.draft.bloodGroup);
        setHospital(res.draft.hospital);
        setUrgency(res.draft.urgency);
        setUnits(res.draft.units);
        if (res.draft.contactName !== "Family member") setContactName(res.draft.contactName);
        if (res.note) setIntakeNote(res.note);
      }}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-blood">{t("form.kicker")}</p>
      <h2 className="mt-1 font-display text-2xl leading-snug">{t("form.heading")}</h2>
      <span className="mt-2 block h-0.5 w-10 rounded-full bg-linear-to-r from-blood to-blood-bright" aria-hidden="true" />

      <label className="mt-5 block text-[13px] font-semibold">
        {t("form.describe")}
        <textarea
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] text-sm shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          rows={2}
          placeholder={t("form.describePlaceholder")}
          value={freeText}
          onChange={(e) => setFreeText(e.target.value)}
        />
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleParse}
          disabled={!freeText.trim() || parsing}
          className="flex items-center gap-1.5 rounded-full bg-ink/5 px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-ink/10 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {parsing ? t("form.parsing") : t("form.parse")}
        </button>
        {voiceSupported && (
          <span className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVoice}
              title={t("form.voice")}
              aria-pressed={listening}
              aria-label={t("form.voice")}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                listening
                  ? "bg-blood text-white shadow-glow"
                  : "bg-blood/10 text-blood ring-1 ring-blood/25 hover:bg-blood/20"
              }`}
            >
              <Mic className={`h-3.5 w-3.5 ${listening ? "animate-pulse" : ""}`} aria-hidden="true" />
              {listening ? t("form.voiceListening") : t("form.voice")}
            </button>
            <span className="flex overflow-hidden rounded-full ring-1 ring-line" role="group" aria-label="Voice language">
              {(["ur-PK", "en-US"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setVoiceLang(l)}
                  aria-pressed={voiceLang === l}
                  className={`px-2 py-1 text-[11px] font-bold ${
                    voiceLang === l ? "bg-blood text-white" : "bg-white text-muted hover:bg-blood-soft dark:bg-[#0b1120]"
                  }`}
                >
                  {l === "ur-PK" ? "اردو" : "EN"}
                </button>
              ))}
            </span>
          </span>
        )}
      </div>
      {voiceNote && (
        <p className="mt-2 rounded-xl bg-blood-soft/70 px-3 py-2 text-xs leading-relaxed text-blood ring-1 ring-blood/15" role="status">
          {voiceNote}
        </p>
      )}
      {intakeNote && (
        <p className="mt-2 rounded-xl bg-blood-soft/70 px-3 py-2 text-xs leading-relaxed text-blood ring-1 ring-blood/15" role="status">
          {intakeNote}
        </p>
      )}

      <label className="mt-5 block text-[13px] font-semibold">
        {t("form.bloodGroup")}
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
        >
          {BLOOD_GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        {t("form.hospital")}
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={hospital}
          onChange={(e) => setHospital(e.target.value)}
        >
          {hospitals.map((h) => (
            <option key={h.id} value={h.name}>
              {h.name} — {h.city}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        {t("form.urgency")}
        <select
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          value={urgency}
          onChange={(e) => setUrgency(e.target.value as Urgency)}
        >
          {(Object.keys(URGENCY_LABELS) as Urgency[]).map((u) => (
            <option key={u} value={u}>
              {urgencyLabel(u)}
            </option>
          ))}
        </select>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        {t("form.units")}
        <input
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          type="number"
          min={1}
          max={10}
          value={units}
          onChange={(e) => setUnits(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
        />
      </label>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 shadow-sm transition hover:bg-subtle/50 dark:bg-[#0b1120]">
        <input
          type="checkbox"
          checked={recurring}
          onChange={(e) => setRecurring(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-[#b91c1c]"
        />
        <span>
          <span className="block text-[13px] font-semibold">{t("form.recurring")}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-muted">{t("form.recurringHint")}</span>
        </span>
      </label>

      <label className="mt-4 block text-[13px] font-semibold">
        {t("form.yourName")}
        <input
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 dark:bg-[#0b1120] shadow-sm transition focus:border-blood focus:outline-none focus:ring-4 focus:ring-blood/15"
          type="text"
          placeholder={t("form.yourNamePlaceholder")}
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
        />
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-blood-dark via-blood to-blood-bright px-4 py-3.5 font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:brightness-100"
      >
        <HeartPulse className="h-5 w-5" aria-hidden="true" />
        {submitting ? t("form.findingDonors") : t("form.findDonors")}
      </button>
    </form>
  );
}
