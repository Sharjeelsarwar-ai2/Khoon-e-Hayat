<div align="center">

# 🩸 Khoon-e-Hayat Agent (خونِ حیات)
### Autonomous Multi-Agent Emergency Blood-Donor Coordination Engine

[![Live Production](https://img.shields.io/badge/Production-khoon--e--hayat.vercel.app-E11D48?style=for-the-badge&logo=vercel&logoColor=white)](https://khoon-e-hayat.vercel.app)
[![Event](https://img.shields.io/badge/DevFest_2026-Agents_of_Change-4285F4?style=for-the-badge&logo=google&logoColor=white)](#)
[![Model](https://img.shields.io/badge/AI_Engine-Gemini_3.5_Flash_Lite-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](#)
[![Test Suite](https://img.shields.io/badge/Deterministic_Tests-12%2F12_Passing-10B981?style=for-the-badge)](#)

**Executive TL;DR:** A deterministic, 5-agent TypeScript orchestration pipeline that converts unstructured 2 AM emergency blood requests (English or Urdu voice/text) into medically verified, geo-matched, and phone-confirmed donors in under 60 seconds.

[🚀 Live Deployment](https://khoon-e-hayat.vercel.app) · [🏗️ System Architecture](#️-system-architecture) · [⚙️ Agent Specifications](#️-agent-pipeline-specifications) · [🛡️ Safety & Honesty Protocol](#️-safety--honesty-protocol)

</div>

---

## 📌 Problem Statement & Clinical Context

| Metric | National Reality (Pakistan) | Operational Impact |
| :--- | :--- | :--- |
| **Thalassemia Demand** | **~100,000 patients** every 15 days | Requires predictable, recurring transfusion scheduling |
| **Annual Blood Deficit** | **5,000,000+ units** needed annually | Severe supply fragmentation across cities |
| **Voluntary Donation Rate** | **< 25%** voluntary donors | Families forced into 2 AM manual phone/social-media panics |
| **Clinical Risk** | Unverified ABO/Rh & `<90-day` donations | High risk of hemolytic reactions or donor harm without automated gating |

---

## 🏗️ System Architecture

Designed with **zero framework bloat** and **zero auth friction**: agents are pure, composable TypeScript functions orchestrated in-browser with real-time **Cloud Firestore** persistence and **Gemini 3.5 Flash Lite** structured extraction.

```mermaid
flowchart LR
    A["🎙️ Raw Input\n(Urdu/EN Voice or Text)"] --> B["1️⃣ Intake Agent\nGemini 3.5 Flash Lite\n+ Deterministic Fallback"]
    B --> C["2️⃣ Matcher Agent\nABO/Rh Matrix +\nHaversine Geo-Rank"]
    C --> D{"3️⃣ Verifier Agent\nClinical Safety Gate\n(<90d & Health Flags)"}
    D -- "❌ Blocked (Audited)" --> E["📋 Rejected Matches Log\n(Explicit Reason Shown)"]
    D -- "✅ Cleared" --> F["4️⃣ Coordinator Agent\nIn-App Phone Simulator\n(Ring + TTS + Accept/Decline)"]
    F -- "⏳ No Answer (5m Timer)" --> G["5️⃣ Escalation Agent\nWidens Radius 25→50→1600km\n+ Alerts Hospital Desk"]
    F -- "🤝 Confirmed" --> H["🏥 Hospital Desk\nFirestore Live Sync +\n15-Day Recurring Chip"]
```

---

## ⚙️ Agent Pipeline Specifications

### 1. `IntakeAgent` — Bilingual Structured Extraction
* **Role:** Converts unstructured emergency messages (*"O-negative needed, Aga Khan Karachi, surgery in 2 hours"*) into strict typed schemas (`bloodGroup`, `units`, `hospitalId`, `urgency`).
* **Execution:** Calls `gemini-3.5-flash-lite` via Google AI Studio API on submit (zero extra "Parse" click required), with a **100% deterministic local regex/NLP fallback** if offline or unkeyed.
* **Multimodal Support:** Native Urdu (`ur-PK`) and English (`en-US`) browser voice recognition via the Web Speech API.

### 2. `MatcherAgent` — Clinical & Geospatial Ranking
* **Role:** Evaluates all **200 donors** across **Karachi, Lahore, Faisalabad, and Gojra** covering all 8 ABO/Rh blood groups.
* **Ranking Heuristic:**
  1. **Clinical Compatibility:** Exact group match + clinically safe cross-matches (e.g., `O- → AB-` explicitly labeled as *"Compatible cross-match — O- is the universal donor"*).
  2. **Geospatial Proximity:** Haversine great-circle distance to the target hospital.
  3. **Recovery Recency:** Prioritizes eligible donors furthest past their last donation date.

### 3. `VerifierAgent` — Hard Clinical Safety Gate *(Core Product)*
* **Role:** Because an incompatible transfusion or premature donation is dangerous, verification is treated as the core product rather than an afterthought.
* **Hard Rules:**
  * Blocks any candidate with active **health flags**.
  * Blocks any candidate who donated **under 90 days ago** (*"Donated N weeks ago — under 3 months"*).
* **Auditability:** Every rejected donor and their exact medical disqualification reason is surfaced transparently in the **Rejected Matches** view.

### 4. `CoordinatorAgent` — End-to-End Outreach Simulator
* **Role:** Contacts cleared donors in strict priority order via the interactive **Donor Phone Simulator**.
* **Capabilities:** Simulated incoming call UI, synthesized ringtone, Web Speech API text-to-speech briefing, cross-match badge indicator, and instant priority-queue advancement if a donor declines.

### 5. `EscalationAgent` — Automated Fallback Loop
* **Role:** Prevents silent coordination failures during critical windows via a **5-minute countdown ring**.
* **Behavior:** Automatically expands the search radius (**25 km → 50 km**, doubling up to a **1,600 km** cap), dispatches the next verified candidate, and flags the **Hospital Desk**.

---

## ✨ Product Surface & Capabilities

* **🗺️ Live Dispatch & Geospatial Map:** Interactive **Leaflet + OpenStreetMap** canvas displaying hospital hubs, color-coded donor pins, dynamic dashed radius rings, and a step-by-step Multi-Agent Orchestration trace.
* **🏥 Persistent Hospital Desk (`Firestore`):** Real-time KPI strip, interactive request history table (click any row to inspect on map), and national shortage context. Backed by **Cloud Firestore** so state persists cleanly across page reloads.
* **🔁 Recurring Thalassemia Scheduler:** Toggle **"Repeat every 15 days"** on any request to automatically attach a `Recurring` badge and calculated next due date (`created + 15 days`) on the Hospital Desk.
* **🌐 Full Urdu (RTL) Localization:** One-click translation of the entire interface into natural Urdu with proper right-to-left layout mirroring and high-contrast dark mode.
* **💬 Grounded AI Assistant (*"Ask Khoon-e-Hayat"*):** Floating Q&A drawer powered by Gemini that answers strictly from system policy—explicitly refusing to hallucinate or issue clinical diagnoses.
* **🛣️ *"How It Works on Real Data"* Roadmap Modal:** Accessible directly from the hero section to detail the production migration path: donor opt-in + OTP verification, hospital onboarding, SMS/WhatsApp gateway integration, privacy controls, and predictive shortage heatmaps.

---

## 🛠️ 2026 Engineering Stack

| Domain | Technology | Engineering Rationale |
| :--- | :--- | :--- |
| **Core UI** | `React 19` + `TypeScript` + `Vite` | Concurrent rendering, strict end-to-end type safety, sub-second HMR |
| **Styling** | `Tailwind CSS v4` | Zero-runtime CSS engine, native RTL Urdu support, system-aware Dark Mode |
| **Intelligence** | `Gemini 3.5 Flash Lite` | Ultra-low-latency structured JSON extraction & grounded Q&A |
| **Persistence** | `Firebase Cloud Firestore` + Seed Fallback | Real-time registry/request sync with a 3-second graceful fallback to local JSON |
| **Mapping** | `Leaflet` + `OpenStreetMap` | Lightweight vector/tile rendering without proprietary map API lock-in |
| **Quality & Edge** | `Oxlint` + `Vercel` | Rust-powered linting + global edge static/SPA delivery |

---

## 📂 Data Model & Repository Structure

* **`donors` (`src/data/donors.seed.json` & Firestore):** 200 seeded donor records across 4 Pakistani cities with coordinates, ABO/Rh types, last-donation dates, and health flags.
* **`hospitals` (`src/data/hospitals.seed.json` & Firestore):** 5 major hospital hubs with verified geo-coordinates.
* **`requests` (Firestore):** Live dispatch logs and agent outcomes hydrated on boot.

---

## ⚡ Quick Start & Verification

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Set VITE_GEMINI_API_KEY (Google AI Studio) and Firebase configuration keys

# 3. Run local development server (http://localhost:5173)
npm run dev

# 4. Execute the 12 deterministic safety, matching, and escalation tests
npm run validate

# 5. Lint and build production bundle
npm run lint && npm run build
```

---

## 🛡️ Safety & Honesty Protocol

Built in strict adherence to hackathon engineering integrity:

1. **Explicit Seed Disclosure:** All 200 donors in the registry are **seeded demo records**—no real individuals or real phone numbers are used (disclosed permanently in the application footer).
2. **Transparent Simulation:** The **Donor Phone Simulator** models the exact coordinator outreach UX in place of live telecom SMS/voice calls.
3. **Real Deterministic Engine:** The 5-agent orchestration, ABO/Rh cross-match matrix, 90-day medical cooldown checks, Haversine calculations, and **12/12 validation tests** are 100% real production logic.
4. **Zero Fabricated Metrics:** Every ETA, distance, and verified/rejected count displayed on screen is computed dynamically from the active request state.

---

<div align="center">
  <sub>Engineered for <strong>DevFest 2026 Buildathon ("Agents of Change") — GDG Live Pakistan</strong> · Status: <strong>Production Live (Dec 4, 2026)</strong></sub>
</div>
