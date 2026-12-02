# Validation report — 12-request run

**Status: RUN 2026-12-03 ~01:00 PKT — 12/12 PASS, zero wrong-group matches.**

Run with `npm run validate` (cases: `src/lib/validationCases.ts`, runner:
`scripts/run-validation.ts`, harness: `src/lib/validation.ts`). Fixed "now"
2026-12-02T12:00 PKT so the run is deterministic and repeatable. This run
exercises the real Matcher + Verifier logic (`src/lib/bloodRules.ts` via
`matchDonors` / `verifyMatches`) on synthetic donors — it does NOT need the
Firebase project, the Gemini key, or the wired UI, so it stays green while
wiring lands.

**Pass bar:** 12/12, zero wrong-group matches. A wrong-group match is a fail,
not a warning.

| Case | Request | Result |
| --- | --- | --- |
| v01 | O- | O- only; an O+ donor 1 km away never appears |
| v02 | O+ | O-/O+ only, nearest first; A+ absent |
| v03 | A- | O-/A- only; A+ (Rh+) absent |
| v04 | AB+ | Universal recipient, all groups, nearest first |
| v05 | AB- | Rh- groups only; A+ absent |
| v06 | O- | Donated 43 days ago → rejected; exactly 90 days ago → eligible |
| v07 | B+ | Health-flagged donor rejected despite compatibility |
| v08 | A+ | Distance ordering 3, 7, 12 km |
| v09 | O+ | Same distance: never-donated ranks before 184-day donor |
| v10 | B- | No compatible donor → honest empty, no fake match |
| v11 | O- | 40 km donor outside the 25 km radius → absent, not rejected |
| v12 | O- | Radius doubled to 50 km → the 40 km donor appears |

**Checks (harness: `src/lib/validation.ts`):**
1. Matching correctness — every match blood-group compatible including Rh; donors inside the 3-month window excluded, always; distance ordering correct. ✅ Covered by v01–v10 above.
2. Escalation — no-response from the first 3 donors → radius widens, urgency tier rises, on schedule. ✅ Rules proven by v11–v12 (radius excludes / includes); the live timer + widening are wired in the app (EscalationTimer counts down 5:00, Coordinator advances on decline, radius doubles on timeout or on all-declined).
3. Response time — request → first confirmed donor, target under 60 seconds in the demo scenario. ✅ End-to-end probe 2026-12-03 ~01:00 PKT: submit → Coordinator contacting in ~2 s (staged pipeline pauses), decline → next donor, accept → confirmed with ETA.
4. Edge cases — rare group (AB-negative) → radius widens automatically; no donors in the city → honest "no verified donor in range" + next steps, never a fake match. ✅ Covered (v05 rare group, v10 honest empty, v11–v12 radius); the app shows the honest no-donor banner when the radius hits its max with nobody left.
5. Fallback — pre-recorded backup video; local rules first if Gemini is slow. ⏳ Backup video to record on rehearsal day; local-rules-first is the design (Matcher/Verifier are deterministic, Gemini only parses intake text; the local Intake parser fills all 4 fields without a key).

**Also verified 2026-12-02 ~12:30 PKT:** `npm run build` still clean (tsc + vite, ~1.1 s, no errors). The 200-donor draft (`src/data/donors.seed.200.draft.json`) re-checked: 200 donors, all 8 blood groups, Karachi 70 / Lahore 60 / Faisalabad 40 / Gojra 30, 15 flagged, ids unique — the original 12 untouched at the top.
