import { useEffect, useState } from "react";
import { Phone, PhoneOff } from "lucide-react";
import type { BloodGroup, MatchResult } from "../types";
import { useLang } from "../lib/i18n";
import { confirmationSentence, speak, warmUpVoices } from "../lib/speech";
import { startRing, stopRing } from "../lib/ringtone";
import Avatar from "./boardui/Avatar";
import CrossMatchNote from "./CrossMatchNote";

export interface DonorCardProps {
  /** The donor the Coordinator is contacting right now (simulator). */
  contacting: MatchResult | null;
  /** The donor who accepted. */
  confirmed: MatchResult | null;
  /** The message shown on the donor's (simulated) phone. */
  message: string;
  onReply: (reply: "accepted" | "declined") => void;
  queuePosition: number;
  queueTotal: number;
  declinedCount: number;
  /** Hospital name, for the "Slot Confirmed" line. */
  hospitalName?: string;
  /** The requested blood group — so a cross-match donor can be labelled as one. */
  requestGroup?: BloodGroup | null;
}

/** City driving, ~30 km/h — an honest estimate, labelled as one. */
function etaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 30) * 60));
}

function formatCallTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Donor-phone simulator — a REAL incoming call, not a chat.
 * When the Coordinator contacts a donor, the donor's phone RINGS:
 * a full incoming-call screen with the donor's name, the request, and
 * Accept / Decline. Accept answers the call — the donor confirms, the
 * app reads the confirmation out loud (English in English mode, Urdu
 * in Urdu mode), and the call timer runs while the donor is on the way.
 * Decline ends the call and the Coordinator rings the next donor.
 *
 * The donor is seeded data; the reply is the simulator's own choice,
 * never a real person's confirmation. The call is styled in the app's
 * own blood-red / sand palette — no WhatsApp green, no new colours.
 */
export default function DonorCard({
  contacting,
  confirmed,
  message,
  onReply,
  queuePosition,
  queueTotal,
  declinedCount,
  hospitalName,
  requestGroup,
}: DonorCardProps) {
  const { t, lang } = useLang();
  // Chat timestamps — fixed once when the phone first renders.
  const [now] = useState(() => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  const active = confirmed ?? contacting;
  // Call state: ringing until the donor answers, connected after Accept.
  const [callConnected, setCallConnected] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const contactingId = contacting?.donor.id ?? null;

  // A new donor being contacted = a new incoming call (ringing again).
  useEffect(() => {
    setCallConnected(false);
    setCallSeconds(0);
  }, [contactingId]);

  // Ring while the call is incoming; stop on answer, decline, or confirm.
  useEffect(() => {
    warmUpVoices();
    if (contacting && !confirmed && !callConnected) {
      startRing();
    } else {
      stopRing();
    }
    return () => stopRing();
  }, [contacting, confirmed, callConnected]);

  // Call timer — runs while the call is connected.
  useEffect(() => {
    if (!callConnected) return;
    const id = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [callConnected]);

  const answerCall = () => {
    if (!contacting) return;
    stopRing();
    setCallConnected(true);
    const eta = etaMinutes(contacting.distanceKm);
    speak(confirmationSentence(contacting.donor.name, hospitalName ?? "", eta, lang), lang);
    onReply("accepted");
  };

  const declineCall = () => {
    stopRing();
    onReply("declined");
  };

  const initials = active
    ? active.donor.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <div>
      {/* Phone frame — Gemini's full phone: dark slate gradient bezel,
          very large corner radius, ~370px wide, with a black notch pill
          at the top of the screen. The call itself stays ours (blood-red
          header, real ring + TTS) — not a WhatsApp chat. */}
      <div className="mx-auto w-full max-w-[370px] rounded-[3rem] bg-gradient-to-b from-slate-800 to-slate-950 p-3 shadow-lift">
        <div className="flex min-h-[560px] flex-col overflow-hidden rounded-[2.3rem] bg-subtle dark:bg-[#0b141a]">
          {/* Call header — blood red, the Coordinator's identity. */}
          <div className="bg-blood px-4 pb-3 pt-2 text-white">
            <span className="mx-auto mb-2.5 block h-5 w-24 rounded-full bg-slate-950" aria-hidden="true" />
            <span className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold ring-1 ring-white/30">
                KH
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">{t("donorPhone.dispatch")}</span>
                <span className="block truncate text-[11px] text-white/75">
                  {t("donorPhone.verifiedCoord")}
                </span>
              </span>
              <span className="shrink-0 rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums">
                {now}
              </span>
            </span>
          </div>

          {/* Call body. */}
          <div className="flex min-h-[360px] flex-1 flex-col px-4 py-5">
            {active ? (
              <>
                {/* Donor avatar — pulsing rings while the phone rings. */}
                <div className="relative mx-auto mt-2 flex h-24 w-24 items-center justify-center">
                  {!confirmed && !callConnected && (
                    <>
                      <span className="absolute inset-0 animate-ping rounded-full bg-blood/25" aria-hidden="true" />
                      <span
                        className="absolute inset-0 animate-ping rounded-full bg-blood/15 [animation-delay:0.5s]"
                        aria-hidden="true"
                      />
                    </>
                  )}
                  {/* BoardUI Avatar (initials disc) with the pulsing rings. */}
                  <Avatar
                    size="lg"
                    tint="blood"
                    initials={initials}
                    className="relative shadow-glow ring-4 ring-blood-soft"
                  />
                </div>
                <p className="mt-3 text-center font-display text-2xl leading-snug">{active.donor.name}</p>
                <p className="mt-0.5 text-center text-sm font-semibold text-blood">
                  {active.donor.bloodGroup} · {active.donor.area}, {active.donor.city}
                </p>
                <CrossMatchNote
                  requestGroup={requestGroup}
                  donorGroup={active.donor.bloodGroup}
                  className="mt-1 justify-center"
                />
                {confirmed || callConnected ? (
                  <>
                    <p className="mt-2 text-center text-sm font-semibold text-ok">
                      {t("call.connected")} · {formatCallTime(callSeconds)}
                    </p>
                    <p className="mt-1 text-center text-[13px] leading-relaxed text-muted">
                      {t("donorPhone.onWay")}
                    </p>
                    <p className="mt-2 self-center rounded-2xl bg-ok/10 px-3 py-2 text-center text-[12px] font-semibold leading-relaxed text-ok ring-1 ring-ok/25">
                      {t("donorPhone.slotConfirmed", { h: hospitalName ?? "" })}
                    </p>
                    <p className="mt-3 text-center text-[12px] text-muted">
                      {t("donorPhone.eta", {
                        km: active.distanceKm.toFixed(1),
                        min: etaMinutes(active.distanceKm),
                      })}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-center text-sm font-semibold text-blood">
                      {t("call.incoming")}
                    </p>
                    <p className="mx-auto mt-3 max-w-[280px] rounded-2xl bg-white px-3.5 py-2.5 text-center text-[13px] leading-relaxed text-ink shadow-sm ring-1 ring-line dark:bg-[#1f2c34]">
                      {message}
                    </p>
                    <p className="mt-3 text-center text-[11px] font-semibold text-muted">
                      {t("donorPhone.contacting")} · {queuePosition} / {queueTotal}
                      {declinedCount > 0 ? ` · ${declinedCount} declined` : ""}
                    </p>
                  </>
                )}
              </>
            ) : (
              <p className="mt-6 self-center rounded-2xl bg-white px-4 py-3 text-center text-[13px] leading-relaxed text-muted ring-1 ring-line dark:bg-[#1f2c34]">
                {t("donorPhone.idle")}
              </p>
            )}
          </div>

          {/* Call buttons — only while a donor is being contacted. */}
          {contacting && !confirmed && (
            <div className="flex items-end justify-around border-t border-line bg-cream px-6 py-4">
              <button
                type="button"
                onClick={declineCall}
                aria-label={t("donorPhone.decline")}
                className="flex flex-col items-center gap-1.5 transition active:scale-95"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blood text-white shadow-glow">
                  <PhoneOff className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-blood">{t("donorPhone.decline")}</span>
              </button>
              <button
                type="button"
                onClick={answerCall}
                aria-label={t("donorPhone.accept")}
                className="flex flex-col items-center gap-1.5 transition active:scale-95"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok text-white shadow-glow">
                  <Phone className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold text-ok">{t("donorPhone.accept")}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Below the phone — queue status + the honesty line. */}
      <div className="mx-auto mt-3 max-w-[360px] text-center">
        {contacting && !confirmed && (
          <p className="text-[11px] text-muted">{t("donorPhone.tapHint")}</p>
        )}
        {confirmed && (
          <p className="rounded-xl bg-ok/10 px-3 py-2 text-[13px] font-semibold text-ok ring-1 ring-ok/25">
            {t("donorPhone.confirmed", { name: confirmed.donor.name })}
          </p>
        )}
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{t("donorPhone.seededNote")}</p>
      </div>
    </div>
  );
}
