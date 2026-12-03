import { useState } from "react";
import { Check, X } from "lucide-react";
import type { MatchResult } from "../types";
import { useLang } from "../lib/i18n";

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
}

/** City driving, ~30 km/h — an honest estimate, labelled as one. */
function etaMinutes(distanceKm: number): number {
  return Math.max(5, Math.round((distanceKm / 30) * 60));
}

/**
 * Donor-phone simulator — a phone-frame chat, not a plain card.
 * The donor sees the Coordinator's alert as a chat message (the way a
 * real dispatch reaches a phone), then answers with Accept or Decline.
 * Accept shows their reply bubble and a Slot Confirmed note; decline
 * moves the Coordinator to the next verified donor.
 *
 * The donor is seeded demo data; the reply is the demo's own choice,
 * never a real person's confirmation. The chat is styled in the app's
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
}: DonorCardProps) {
  const { t } = useLang();
  // Chat timestamps — fixed once when the phone first renders.
  const [now] = useState(() => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  const active = confirmed ?? contacting;

  return (
    <div>
      {/* Phone frame — dark ink bezel, sand screen, in the app's own palette. */}
      <div className="mx-auto w-full max-w-[360px] rounded-[2.5rem] bg-ink p-2.5 shadow-lift">
        <div className="overflow-hidden rounded-[2rem] bg-[#f6eee1]">
          {/* Chat header — blood red, the Coordinator's identity. */}
          <div className="flex items-center gap-3 bg-blood px-4 py-3 text-white">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-bold ring-1 ring-white/30">
              KH
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{t("donorPhone.dispatch")}</span>
              <span className="block truncate text-[11px] text-white/75">
                {t("donorPhone.verifiedCoord")}
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
              {now}
            </span>
          </div>

          {/* Chat body. */}
          <div className="flex min-h-[300px] flex-col gap-3 px-4 py-4">
            <p className="self-center rounded-full bg-ink/5 px-3 py-1 text-[11px] font-semibold text-muted">
              {t("donorPhone.today")}
            </p>

            {active ? (
              <>
                {/* Incoming alert bubble — the message the donor sees. */}
                <div className="max-w-[92%] self-start rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 shadow-sm ring-1 ring-line">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-blood">
                    {t("donorPhone.urgent")} · {active.donor.bloodGroup}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink">{message}</p>
                  <p className="mt-1 text-right text-[10px] text-muted tabular-nums">{now}</p>
                </div>

                {confirmed ? (
                  <>
                    {/* Donor's reply bubble. */}
                    <div className="max-w-[92%] self-end rounded-2xl rounded-tr-sm bg-ok px-3.5 py-2.5 text-white shadow-sm">
                      <p className="text-[13px] leading-relaxed">{t("donorPhone.onWay")}</p>
                      <p className="mt-1 text-right text-[10px] text-white/75 tabular-nums">
                        {now} ✓✓
                      </p>
                    </div>
                    <p className="self-center rounded-2xl bg-ok/10 px-3 py-2 text-center text-[12px] font-semibold leading-relaxed text-ok ring-1 ring-ok/25">
                      {t("donorPhone.slotConfirmed", { h: hospitalName ?? "" })}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="self-center text-center text-[11px] font-semibold text-muted">
                      {t("donorPhone.contacting")} · {queuePosition} / {queueTotal}
                      {declinedCount > 0 ? ` · ${declinedCount} declined` : ""}
                    </p>
                    <p className="self-center text-[11px] text-muted">
                      {t("donorPhone.eta", {
                        km: active.distanceKm.toFixed(1),
                        min: etaMinutes(active.distanceKm),
                      })}
                    </p>
                  </>
                )}
              </>
            ) : (
              <p className="mt-6 self-center rounded-2xl bg-white px-4 py-3 text-center text-[13px] leading-relaxed text-muted ring-1 ring-line">
                {t("donorPhone.idle")}
              </p>
            )}
          </div>

          {/* Reply buttons — only while a donor is being contacted. */}
          {contacting && !confirmed && (
            <div className="flex gap-2 border-t border-line bg-cream px-4 py-3">
              <button
                type="button"
                onClick={() => onReply("accepted")}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ok px-3 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110 active:scale-[0.98]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t("donorPhone.accept")}
              </button>
              <button
                type="button"
                onClick={() => onReply("declined")}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink/5 px-3 py-2.5 text-[13px] font-semibold text-ink ring-1 ring-line transition hover:bg-ink/10 active:scale-[0.98]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t("donorPhone.decline")}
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
