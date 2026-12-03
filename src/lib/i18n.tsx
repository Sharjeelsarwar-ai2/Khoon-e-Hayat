import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

/**
 * Interface language — English / Urdu.
 * The toggle in the navbar flips the whole interface to Urdu (RTL).
 * Proper nouns (hospital names, donor names, blood groups, the
 * "Khoon-e-Hayat" wordmark) stay in Latin script — they are names,
 * not translatable labels. Long explanatory paragraphs stay English
 * in this pass; headings, labels, buttons and agent names translate.
 * Missing Urdu keys fall back to English, never to a blank string.
 */

export type Lang = "en" | "ur";

type Dict = Record<string, string>;

const EN: Dict = {
  "nav.request": "Request",
  "nav.liveMap": "Live Map",
  "nav.agents": "Agents",
  "nav.hospital": "Hospital",
  "nav.requestBlood": "Request blood",
  "nav.preset": "Scenario",
  "nav.presetPlaceholder": "Try a scenario…",
  "hero.kicker": "DevFest 2026 Buildathon — Agents of Change",
  "hero.live": "Live · All 5 agents operational",
  "hero.title": "Khoon-e-Hayat",
  "hero.tagline":
    "A family phones in at 2 AM — “O-negative needed, surgery in 2 hours” — and an agent team finds, verifies, and confirms a donor before the family finishes panicking.",
  "hero.ctaRequest": "Request blood now",
  "hero.ctaHow": "See how it works",
  "hero.donors": "donors in the registry",
  "hero.hospitals": "hospitals",
  "hero.agents": "live agents",
  "hero.validation": "validation",
  "form.kicker": "New request",
  "form.heading": "Blood needed — where, and how urgently?",
  "form.describe": "Describe the need — Urdu or English",
  "form.describePlaceholder": "e.g. O negative chahiye, 2 units, Aga Khan hospital, surgery in 2 hours",
  "form.parse": "Parse with Intake",
  "form.parsing": "Intake is reading…",
  "form.bloodGroup": "Blood group",
  "form.hospital": "Hospital",
  "form.urgency": "Urgency",
  "form.units": "Units needed",
  "form.yourName": "Your name",
  "form.yourNamePlaceholder": "e.g. Ahmed Raza",
  "form.findDonors": "Find donors",
  "form.findingDonors": "Finding donors…",
  "form.intakeFoot": "Intake reads your words (Gemini when the key is set, a local parser otherwise) and fills the form.",
  "form.voice": "Speak the request",
  "form.voiceListening": "Listening… tap to stop",
  "form.voiceUnsupported": "Voice input is not supported in this browser — type the request instead.",
  "form.voiceError": "Voice input could not start — check the microphone permission, then try again.",
  "urgency.critical": "Critical — surgery within 2 hours",
  "urgency.urgent": "Urgent — needed today",
  "urgency.scheduled": "Scheduled — planned transfusion",
  "product.kicker": "Live product — try it now",
  "view.switcher": "Product views",
  "view.dispatch": "Live Dispatch",
  "view.phone": "Donor Phone",
  "view.desk": "Hospital Desk",
  "agents.kicker": "Agents at work",
  "agents.heading": "What the agents are doing",
  "agents.idle": "Pipeline idle",
  "agents.complete": "Pipeline complete",
  "agents.running": "Request in the pipeline",
  "agent.intake": "Intake",
  "agent.matcher": "Matcher",
  "agent.verifier": "Verifier",
  "agent.coordinator": "Coordinator",
  "agent.escalation": "Escalation",
  "status.waiting": "Waiting for a request",
  "status.queued": "Queued",
  "status.working": "Working",
  "status.done": "Done",
  "agents.openDonorPhone": "Open Donor Phone →",
  "map.liveMap": "Live map",
  "map.live": "OpenStreetMap · Live",
  "map.donorsNear": "Donors near the hospital",
  "map.verifiedNear": "{n} verified donor{s} near {h}",
  "map.intro":
    "Real map — Leaflet + OpenStreetMap. Pins are approximate positions within each donor's city; tap a pin for the donor. Submit a request and the map fits the hospital and its verified matches.",
  "map.verified": "Verified",
  "map.pending": "Pending",
  "map.hospital": "Hospital",
  "map.rejected": "Rejected",
  "map.outOfRange": "Out of range",
  "map.all": "All",
  "map.matching": "Matching donors…",
  "donorPhone.kicker": "Donor phone — simulator",
  "donorPhone.title": "End-to-end donor confirmation",
  "donorPhone.intro":
    "Instead of faking real SMS or WhatsApp messages to real citizens, Khoon-e-Hayat routes the Coordinator Agent's dispatch to this interactive donor-phone simulator.",
  "donorPhone.seeded": "Seeded simulator",
  "donorPhone.agent4": "Agent #4: Coordinator",
  "donorPhone.activeRequest": "Active request",
  "donorPhone.contacting": "Currently contacting",
  "donorPhone.queue": "Queue position",
  "donorPhone.verification": "Verification",
  "donorPhone.verified3": "Cleared all 3 safety rules",
  "donorPhone.return": "← Return to Live Dispatch Map",
  "donorPhone.dispatch": "Khoon-e-Hayat Dispatch",
  "donorPhone.verifiedCoord": "Verified Coordinator · Seeded data",
  "donorPhone.today": "Today · Emergency Dispatch",
  "donorPhone.urgent": "URGENT BLOOD ALERT",
  "donorPhone.accept": "Accept",
  "donorPhone.decline": "Decline",
  "donorPhone.slotConfirmed": "Slot Confirmed: Blood Bank Desk notified at {h}. Thank you for saving a life.",
  "donorPhone.onWay": "Yes, I am on my way now. Sharing live location.",
  "call.incoming": "Incoming call…",
  "call.connected": "Connected",
  "donorPhone.idle": "Verified donor, distance, ETA, “donor en route”. Appears once the Coordinator starts contacting donors.",
  "donorPhone.seededNote": "Seeded donor — no real person, no real phone number.",
  "donorPhone.tapHint": "Answer the call to confirm the donor — decline and the Coordinator rings the next donor.",
  "donorPhone.confirmed": "{name} accepted — donor en route",
  "donorPhone.eta": "{km} km away · ETA about {min} min (estimate)",
  "escalation.kicker": "Escalation",
  "escalation.title": "Escalation timer",
  "escalation.intro": "Countdown to escalation — widen the radius, raise the urgency tier, alert the hospital desk.",
  "escalation.stoodDown": "Donor confirmed — escalation stood down. No widening needed.",
  "escalation.escalated": "Escalated. Radius widened to {km} km and the hospital desk was alerted. Contacting donors in the wider circle now.",
  "escalation.countdown": "If no donor confirms in time, the radius widens from {km} km to {km2} km and the hospital desk is alerted.",
  "escalation.simulate": "Simulate no response",
  "escalation.simulateHint": "Test control — triggers escalation now, using the same widening logic as the timer.",
  "rejected.kicker": "Verifier",
  "rejected.title": "Rejected matches",
  "hospital.kicker": "Hospital view",
  "hospital.title": "Hospital dashboard",
  "how.kicker": "How it works",
  "how.title": "Five agents, one phone call",
  "how.intro":
    "One request sets off the whole team. Each agent does one job, and every decision shows on screen — nothing happens in the dark.",
  "impact.kicker": "Why it matters",
  "impact.title": "Pakistan runs on replacement donors",
  "impact.intro":
    "Most blood in Pakistan comes from a patient's own family, called in under pressure. A verified, nearby donor — found in minutes, not hours — is the difference between a scramble and a plan.",
  "footer.honesty": "Donor registry is seeded data — no real people, no real phone numbers. Built for DevFest 2026 — Agents of Change.",
  "common.viewFull": "View full page →",
};

const UR: Dict = {
  "nav.request": "درخواست",
  "nav.liveMap": "لائیو نقشہ",
  "nav.agents": "ایجنٹس",
  "nav.hospital": "ہسپتال",
  "nav.requestBlood": "خون کی درخواست کریں",
  "nav.preset": "منظرنامہ",
  "nav.presetPlaceholder": "منظرنامہ آزمائیں…",
  "hero.kicker": "ڈیو فیسٹ 2026 بلڈاتھون — ایجنٹس آف چینج",
  "hero.live": "لائیو · پانچوں ایجنٹ فعال ہیں",
  "hero.title": "خونِ حیات",
  "hero.tagline":
    "رات 2 بجے ایک خاندان فون کرتا ہے — 'O- نیگیٹو چاہیے، 2 گھنٹے میں سرجری ہے' — اور ایجنٹ ٹیم خاندان کے گھبرانے سے پہلے ڈونر تلاش کر کے، تصدیق کر کے، کنفرم کر دیتی ہے۔",
  "hero.ctaRequest": "ابھی خون کی درخواست کریں",
  "hero.ctaHow": "دیکھیں یہ کیسے کام کرتا ہے",
  "hero.donors": "ڈونر رجسٹری میں",
  "hero.hospitals": "ہسپتال",
  "hero.agents": "لائیو ایجنٹس",
  "hero.validation": "توثیق",
  "form.kicker": "نئی درخواست",
  "form.heading": "خون چاہیے — کہاں، اور کتنا فوری؟",
  "form.describe": "ضرورت بیان کریں — اردو یا انگریزی",
  "form.describePlaceholder": "مثلاً O نیگیٹو چاہیے، 2 یونٹس، آغا خان ہسپتال، 2 گھنٹے میں سرجری",
  "form.parse": "انٹیک سے پڑھیں",
  "form.parsing": "انٹیک پڑھ رہا ہے…",
  "form.bloodGroup": "بلڈ گروپ",
  "form.hospital": "ہسپتال",
  "form.urgency": "فوری ضرورت",
  "form.units": "یونٹس درکار",
  "form.yourName": "آپ کا نام",
  "form.yourNamePlaceholder": "مثلاً احمد رضا",
  "form.findDonors": "ڈونر تلاش کریں",
  "form.findingDonors": "ڈونر تلاش ہو رہے ہیں…",
  "form.intakeFoot": "انٹیک آپ کے الفاظ پڑھتا ہے (چابی ہو تو Gemini، ورنہ مقامی پارسر) اور فارم بھر دیتا ہے۔",
  "form.voice": "درخواست بول کر بتائیں",
  "form.voiceListening": "سن رہا ہے… روکنے کے لیے دبائیں",
  "form.voiceUnsupported": "اس براؤزر میں آواز سے ان پٹ ممکن نہیں — درخواست لکھ کر بتائیں۔",
  "form.voiceError": "آواز سے ان پٹ شروع نہ ہو سکا — مائیکروفون کی اجازت دیکھیں، پھر دوبارہ کوشش کریں۔",
  "urgency.critical": "انتہائی فوری — 2 گھنٹے میں سرجری",
  "urgency.urgent": "فوری — آج چاہیے",
  "urgency.scheduled": "طے شدہ — منصوبہ بند منتقلی",
  "product.kicker": "لائیو پروڈکٹ — ابھی آزمائیں",
  "view.switcher": "پروڈکٹ کے مناظر",
  "view.dispatch": "لائیو ڈسپیچ",
  "view.phone": "ڈونر فون",
  "view.desk": "ہسپتال ڈیسک",
  "agents.kicker": "ایجنٹس کام کر رہے ہیں",
  "agents.heading": "ایجنٹس کیا کر رہے ہیں",
  "agents.idle": "پائپ لائن خالی ہے",
  "agents.complete": "پائپ لائن مکمل",
  "agents.running": "درخواست پائپ لائن میں ہے",
  "agent.intake": "انٹیک",
  "agent.matcher": "میچر",
  "agent.verifier": "ویریفائر",
  "agent.coordinator": "کوآرڈینیٹر",
  "agent.escalation": "ایسکلیشن",
  "status.waiting": "درخواست کا انتظار",
  "status.queued": "قطار میں",
  "status.working": "کام کر رہا ہے",
  "status.done": "مکمل",
  "agents.openDonorPhone": "ڈونر فون کھولیں →",
  "map.liveMap": "لائیو نقشہ",
  "map.live": "اوپن اسٹریٹ میپ · لائیو",
  "map.donorsNear": "ہسپتال کے قریب ڈونر",
  "map.verifiedNear": "{h} کے قریب {n} تصدیق شدہ ڈونر{s}",
  "map.intro":
    "اصل نقشہ — Leaflet + اوپن اسٹریٹ میپ۔ پن ڈونر کے شہر کے اندر اندازاً جگہ دکھاتے ہیں؛ ڈونر دیکھنے کے لیے پن دبائیں۔ درخواست بھیجیں تو نقشہ ہسپتال اور اس کے تصدیق شدہ میچ دکھاتا ہے۔",
  "map.verified": "تصدیق شدہ",
  "map.pending": "زیر التواء",
  "map.hospital": "ہسپتال",
  "map.rejected": "مسترد شدہ",
  "map.outOfRange": "حد سے باہر",
  "map.all": "سب",
  "map.matching": "ڈونر ملائے جا رہے ہیں…",
  "donorPhone.kicker": "ڈونر فون — سمیلیٹر",
  "donorPhone.title": "ڈونر کی مکمل تصدیق",
  "donorPhone.intro":
    "اصل شہریوں کو جعلی SMS یا واٹس ایپ بھیجنے کے بجائے، خونِ حیات کوآرڈینیٹر ایجنٹ کی کال اس انٹرایکٹو ڈونر فون سمیلیٹر پر بھیجتا ہے۔",
  "donorPhone.seeded": "سیڈڈ سمیلیٹر",
  "donorPhone.agent4": "ایجنٹ نمبر 4: کوآرڈینیٹر",
  "donorPhone.activeRequest": "فعال درخواست",
  "donorPhone.contacting": "اس وقت رابطہ",
  "donorPhone.queue": "قطار میں نمبر",
  "donorPhone.verification": "تصدیق",
  "donorPhone.verified3": "تینوں حفاظتی اصول پاس",
  "donorPhone.return": "← لائیو ڈسپیچ نقشے پر واپس",
  "donorPhone.dispatch": "خونِ حیات ڈسپیچ",
  "donorPhone.verifiedCoord": "تصدیق شدہ کوآرڈینیٹر · سیڈڈ ڈیٹا",
  "donorPhone.today": "آج · ہنگامی ڈسپیچ",
  "donorPhone.urgent": "فوری خون الرٹ",
  "donorPhone.accept": "قبول کریں",
  "donorPhone.decline": "انکار",
  "donorPhone.slotConfirmed": "سلاٹ کنفرم: {h} میں بلڈ بینک ڈیسک کو اطلاع دے دی گئی۔ زندگی بچانے کا شکریہ۔",
  "donorPhone.onWay": "جی، میں ابھی آ رہا ہوں۔ لائیو لوکیشن شیئر کر رہا ہوں۔",
  "call.incoming": "آنے والی کال…",
  "call.connected": "منسلک",
  "donorPhone.idle": "تصدیق شدہ ڈونر، فاصلہ، ETA، 'ڈونر راستے میں'۔ کوآرڈینیٹر کے رابطہ شروع کرنے پر ظاہر ہوتا ہے۔",
  "donorPhone.seededNote": "سیڈڈ ڈونر — کوئی اصل شخص نہیں، کوئی اصل فون نمبر نہیں۔",
  "donorPhone.tapHint": "کال کا جواب دے کر ڈونر کی تصدیق کریں — انکار پر کوآرڈینیٹر اگلے ڈونر کو کال کرتا ہے۔",
  "donorPhone.confirmed": "{name} نے قبول کر لیا — ڈونر راستے میں",
  "donorPhone.eta": "{km} کلومیٹر دور · تقریباً {min} منٹ (اندازہ)",
  "escalation.kicker": "ایسکلیشن",
  "escalation.title": "ایسکلیشن ٹائمر",
  "escalation.intro": "ایسکلیشن تک الٹی گنتی — دائرہ بڑھائیں، فوری درجہ بڑھائیں، ہسپتال ڈیسک کو اطلاع دیں۔",
  "escalation.stoodDown": "ڈونر کنفرم — ایسکلیشن رک گئی۔ مزید وسعت کی ضرورت نہیں۔",
  "escalation.escalated": "ایسکلیشن ہو گئی۔ دائرہ {km} کلومیٹر تک بڑھا دیا گیا اور ہسپتال ڈیسک کو اطلاع دے دی گئی۔ اب وسیع دائرے میں ڈونرز سے رابطہ ہو رہا ہے۔",
  "escalation.countdown": "اگر وقت پر کوئی ڈونر کنفرم نہ کرے تو دائرہ {km} کلومیٹر سے {km2} کلومیٹر تک بڑھ جائے گا اور ہسپتال ڈیسک کو اطلاع دی جائے گی۔",
  "escalation.simulate": "کوئی جواب نہ ملنے کی نقل کریں",
  "escalation.simulateHint": "ٹیسٹ کنٹرول — ٹائمر والے ہی اصول سے ابھی ایسکلیشن شروع کرتا ہے۔",
  "rejected.kicker": "ویریفائر",
  "rejected.title": "مسترد شدہ میچ",
  "hospital.kicker": "ہسپتال کا منظر",
  "hospital.title": "ہسپتال ڈیش بورڈ",
  "how.kicker": "یہ کیسے کام کرتا ہے",
  "how.title": "پانچ ایجنٹس، ایک فون کال",
  "how.intro":
    "ایک درخواست پوری ٹیم کو حرکت میں لاتی ہے۔ ہر ایجنٹ ایک کام کرتا ہے، اور ہر فیصلہ اسکرین پر نظر آتا ہے — کچھ بھی اندھیرے میں نہیں ہوتا۔",
  "impact.kicker": "یہ کیوں اہم ہے",
  "impact.title": "پاکستان میں خون خاندان کے افراد دیتے ہیں",
  "impact.intro":
    "پاکستان میں زیادہ تر خون مریض کے اپنے خاندان سے آتا ہے، دباؤ میں بلایا جاتا ہے۔ قریب کا تصدیق شدہ ڈونر — منٹوں میں ملے، گھنٹوں میں نہیں — یہی فرق ہے ہڑبڑاہٹ اور منصوبے میں۔",
  "footer.honesty": "ڈونر رجسٹری سیڈڈ ڈیٹا ہے — کوئی اصل شخص نہیں، کوئی اصل فون نمبر نہیں۔ ڈیو فیسٹ 2026 — ایجنٹس آف چینج کے لیے بنایا گیا۔",
  "common.viewFull": "مکمل صفحہ دیکھیں →",
};

const STRINGS: Record<Lang, Dict> = { en: EN, ur: UR };

export interface LangValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** Translate a key; falls back to English, then to the key itself. Supports {name} placeholders. */
  t: (key: string, vars?: Record<string, string | number>) => string;
  dir: "ltr" | "rtl";
}

const LangContext = createContext<LangValue>({
  lang: "en",
  setLang: () => {},
  t: (key: string) => STRINGS.en[key] ?? key,
  dir: "ltr",
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const value = useMemo<LangValue>(() => {
    const t = (key: string, vars?: Record<string, string | number>) => {
      let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      }
      return s;
    };
    return { lang, setLang, t, dir: lang === "ur" ? "rtl" : "ltr" };
  }, [lang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangValue {
  return useContext(LangContext);
}
