# Khoon-e-Hayat Agent

Emergency blood-donor coordination — DevFest 2026 Buildathon ("Agents of Change"), GDG Live Pakistan.

**Pitch:** A family phones in at 2 AM — "O-negative needed, surgery in 2 hours" — and an agent team finds, verifies, and confirms a donor before the family finishes panicking.

**Live:** https://khoon-e-hayat.vercel.app

## Status

**Finished and live — 4 Dec 2026.** All five agents wired, the real Leaflet map live, Gemini Intake working, the donor-phone simulator end-to-end, Firestore carrying the registry and request history, Urdu + voice input, dark mode, and the Real Data guide. Submission due Fri 4 Dec 2026, 11:59 PM PKT; live judging Sun 6 Dec.

## What it is

A five-agent system (plain TypeScript functions, no agent framework) that takes an emergency blood request and drives it to a confirmed donor:

1. **Intake** — parses free text (Urdu or English, typed or spoken) into blood group, units, hospital, urgency. Gemini when the key is set, a deterministic local parser otherwise. Typed text is auto-parsed on submit — no "Parse" click needed.
2. **Matcher** — ranks donors by ABO/Rh compatibility, then distance, then last donation. 200 seeded donors across Karachi, Lahore, Faisalabad and Gojra, all 8 blood groups.
3. **Verifier** — checks every pick against the safety rules: health flags block, and a donation under 90 days ago blocks ("Donated N weeks ago — under 3 months"). Rejections show on screen with their reason.
4. **Coordinator** — contacts verified donors in priority order through the in-app donor-phone simulator: a real incoming call (ringtone, spoken confirmation), Accept / Decline, queue advance on decline.
5. **Escalation** — a 5-minute countdown ring. No answer in time and the search radius widens 25 → 50 km (doubling to a 1600 km max) and the hospital desk is alerted.

## Features

- **Live Dispatch** — request form, real Leaflet + OpenStreetMap map (donor pins, hospital markers, dashed search-radius circle), and the Multi-Agent Orchestration panel (pipeline strip, execution time, activity stream).
- **Donor Phone** — the end-to-end confirmation simulator (incoming call, ringtone, text-to-speech, Accept / Decline) plus the full verified queue in priority order.
- **Hospital Desk** — KPI strip, a requests table (click a row to inspect it on the Live Map), and the National Context strip. History is saved to Firestore, so it survives a reload.
- **Recurring schedule** — a "Repeat every 15 days" toggle for thalassemia and other regular transfusions; the Desk shows a Recurring badge and the next due date (created + 15 days).
- **Dedicated pages** — each dashboard panel opens a full page ("View full page"): Rejected matches, Escalation, Donor card, Hospital dashboard — each with its own summary stats panel.
- **Urdu + voice input** — the whole UI translates to Urdu (RTL), and the request box takes real voice input (Web Speech API, ur-PK / en-US).
- **Dark mode** — system-aware, with a toggle in the header.
- **Chat panel** — a floating blood-drop opens a grounded Q&A with Gemini (suggested questions included; it says "I don't know" rather than inventing, and gives no medical advice).
- **Real Data guide** — "How it works on real data": a roadmap modal explaining what changes when real donors and hospitals join (opt-in, OTP, SMS/WhatsApp contact, privacy) — framed honestly as a roadmap, not a live feature.
- **Priority Donor card** — the head of the queue, with distance, ETA, and last donation.
- **Accessibility** — large readable type, high contrast, screen-reader labels on the agent trace, keyboard-navigable form.

## Stack

React 19 + Vite + TypeScript + Tailwind CSS v4 · Gemini via Google AI Studio API key (`gemini-3.5-flash-lite`) · Firestore (donor registry + request history, local seed fallback) · Leaflet + OpenStreetMap · Vercel. No backend server, no auth wall, agents as plain TypeScript functions.

## Data

- **Donors:** 200 seeded donors (`src/data/donors.seed.json`) — also in Firestore (`donors` collection). The app loads from Firestore first (3s timeout) and falls back to the local seed; the two hold identical data.
- **Hospitals:** 5 seeded hospitals (`src/data/hospitals.seed.json`) — also in Firestore (`hospitals` collection).
- **Requests:** every submitted request + its outcome is written to Firestore (`requests` collection); the Desk loads its history from there on boot.

## Run

```bash
npm install
cp .env.example .env   # add VITE_GEMINI_API_KEY (Google AI Studio) + Firebase config
npm run dev            # http://localhost:5173
npm run build          # tsc + vite build
npm run validate       # 12 validation cases (matching, verification, escalation)
npm run lint           # oxlint
npm run preview        # serve the production build
```

## Honesty rules

- The donor registry is seeded demo data — say so if asked. Never present a seeded donor as a real person.
- Never fake a confirmation from a real person. The donor-phone simulator stands in for real SMS.
- The matching and verification logic is real; the people are stand-ins.
- Numbers on screen are real (verified counts, distances, ETAs, validation 12/12) — never invented timings or fake metrics.
