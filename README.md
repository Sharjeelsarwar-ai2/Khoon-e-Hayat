# Khoon-e-Hayat Agent

Emergency blood-donor coordination — DevFest 2026 Buildathon ("Agents of Change"), GDG Live Pakistan.

**Pitch:** A family phones in at 2 AM — "O-negative needed, surgery in 2 hours" — and an agent team finds, verifies, and confirms a donor before the family finishes panicking.

## Stack

React 19 + Vite + TypeScript + Tailwind CSS v4 · Gemini via Google AI Studio API key · Firestore (donor registry + request state) · Leaflet + OpenStreetMap · Vercel. No backend server, no auth wall, agents as plain TypeScript functions.

Full architecture, judging-criteria map, workflows and timeline: `~/workspace/goals/ai-web-applications-and-hackathon-projects/files/khoon-e-hayat-architecture.md` (also the DevFest strategy v3/v4 in the same folder).

## Status

**Scaffold — 29 Nov 2026.** Layout + intake form + agent trace shell + real blood rules (`src/lib/bloodRules.ts`) + 12-donor seed sample. The five agents, Firestore wiring and the Leaflet map land on build day (Mon 1 Dec, after OfferLens submits). Submission due Thu 4 Dec 2026, 11:59 PM PKT; live judging Sun 6 Dec.

## Run

```bash
npm install
cp .env.example .env   # add VITE_GEMINI_API_KEY (Google AI Studio) + Firebase config
npm run dev            # http://localhost:5173
npm run build          # tsc + vite build
```

## Honesty rules

- The donor registry is seeded demo data — say so if asked. Never present a seeded donor as a real person.
- Never fake a confirmation from a real person. The donor-phone simulator stands in for real SMS.
- The matching and verification logic is real; the people are stand-ins.
