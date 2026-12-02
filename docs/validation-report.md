# Validation report — 10-request run

**Status: RUN 2026-12-02 ~12:30 PKT — 10/10 PASS, zero wrong-group matches.**

Run with `npm run validate` (cases: `src/lib/validationCases.ts`, runner:
`scripts/run-validation.ts`, harness: `src/lib/validation.ts`). Fixed "now"
2026-12-02T12:00 PKT so the run is deterministic and repeatable. This run
exercises the real Matcher + Verifier logic (`src/lib/bloodRules.ts` via
`matchDonors` / `verifyMatches`) on synthetic donors — it does NOT need the
Firebase project, the Gemini key, or the wired UI, so it stays green while
wiring lands.

**Pass bar:** 10/10, zero wrong-group matches. A wrong-group match is a fail,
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

**Checks (harness: `src/lib/validation.ts`):**
1. Matching correctness — every match blood-group compatible including Rh; donors inside the 3-month window excluded, always; distance ordering correct. ✅ Covered by v01–v10 above.
2. Escalation — no-response from the first 3 donors → radius widens, urgency tier rises, on schedule. ⏳ Needs the wired app (EscalationTimer + Coordinator); rules (`shouldEscalate`, `widenRadius`) exist in `src/agents/escalation.ts`.
3. Response time — request → first confirmed donor, target under 60 seconds in the demo scenario. ⏳ Needs the wired end-to-end run.
4. Edge cases — rare group (AB-negative) → radius widens automatically; no donors in the city → honest "no verified donor in range" + next steps, never a fake match. ✅ Half covered (v05 rare group, v10 honest empty); the auto-widening on a live request still needs the wired app.
5. Fallback — pre-recorded backup video; local rules first if Gemini is slow. ⏳ Backup video to record on rehearsal day; local-rules-first is the design (Matcher/Verifier are deterministic, Gemini only parses intake text).

**Also verified 2026-12-02 ~12:30 PKT:** `npm run build` still clean (tsc + vite, ~1.1 s, no errors). The 200-donor draft (`src/data/donors.seed.200.draft.json`) re-checked: 200 donors, all 8 blood groups, Karachi 70 / Lahore 60 / Faisalabad 40 / Gojra 30, 15 flagged, ids unique — the original 12 untouched at the top.
