/**
 * Speech — text-to-speech for the donor call confirmation, in the app's
 * language. English mode speaks English (en-US), Urdu mode speaks Urdu
 * (ur-PK). Uses the Web Speech API (speechSynthesis), which needs a user
 * gesture — the Accept tap is that gesture, so it plays.
 *
 * Graceful by design: if the browser has no speech synthesis, or no
 * voice for the language, it does nothing (the text is still shown on
 * screen). Never throws.
 */

export type SpeechLang = "en" | "ur";

function pickVoice(lang: SpeechLang): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;
  const want = lang === "ur" ? ["ur-PK", "ur"] : ["en-US", "en"];
  for (const prefix of want) {
    const v = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix.toLowerCase()));
    if (v) return v;
  }
  return null;
}

/** Speak a sentence in the app's language. No-op when speech is unavailable. */
export function speak(text: string, lang: SpeechLang): void {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "ur" ? "ur-PK" : "en-US";
    const voice = pickVoice(lang);
    if (voice) utter.voice = voice;
    utter.rate = 1;
    utter.pitch = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Speech is a convenience, never a crash.
  }
}

/** The confirmation the app reads out loud when a donor accepts the call. */
export function confirmationSentence(
  donorName: string,
  hospital: string,
  etaMin: number,
  lang: SpeechLang,
): string {
  if (lang === "ur") {
    return `${donorName} ${hospital} کی طرف روانہ ہو گئے ہیں۔ اندازاً ${etaMin} منٹ میں پہنچیں گے۔`;
  }
  return `${donorName} is on the way to ${hospital}. Estimated arrival ${etaMin} minutes.`;
}

/** Warm up the voice list (browsers load it asynchronously). */
export function warmUpVoices(): void {
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  } catch {
    // Ignore.
  }
}
