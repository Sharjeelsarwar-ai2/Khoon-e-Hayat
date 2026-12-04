<div align="center">

![Khoon-e-Hayat — Emergency Blood-Donor Coordination](assets/readme-hero.svg)

[![Live Production](https://img.shields.io/badge/Live_App-khoon--e--hayat.vercel.app-E11D48?style=for-the-badge&logo=vercel&logoColor=white)](https://khoon-e-hayat.vercel.app)
[![Hackathon](https://img.shields.io/badge/DevFest_2026-Agents_of_Change-4285F4?style=for-the-badge&logo=google&logoColor=white)](#)
[![AI Model](https://img.shields.io/badge/Gemini_3.5-Flash_Lite-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](#)
[![Safety Tests](https://img.shields.io/badge/Deterministic_Tests-12%2F12_Passing-10B981?style=for-the-badge)](#)

> **"A family phones in at 2 AM — *'O-negative needed, surgery in 2 hours'* — and a coordinated team of 5 AI agents finds, medically verifies, and confirms a compatible donor before the family finishes panicking."**

[🚀 Open Live App](https://khoon-e-hayat.vercel.app) · [🏗️ System Architecture](#️-system-architecture) · [⚙️ 5-Agent Pipeline](#️-5-agent-orchestration-pipeline) · [⚡ Quick Start](#-quick-start--validation)

</div>

![divider](assets/readme-divider.svg)

> [!IMPORTANT]
> **Hackathon Judge & Reviewer Note:** All **200 donors** and **5 hospitals** in the live deployment are realistic **seeded demo records** (no real individuals or real phone numbers are used). The 5-agent orchestration, ABO/Rh cross-match matrix, 90-day medical cooldown checks, Haversine distances, and **12/12 validation tests** are 100% real, deterministic production logic.

![200 donors · 5 hospitals · 8 blood groups · 12/12 tests passing · 5 live agents](assets/readme-stats.svg)

![divider](assets/readme-divider.svg)

## 📌 At a Glance: The Crisis & Our Solution

| National Crisis (Pakistan) | Khoon-e-Hayat Autonomous Response |
| :--- | :--- |
| **~100,000 thalassemia patients** need blood every 15 days | One-click **15-Day Recurring Schedule** with auto-due tracking on Hospital Desk |
| **5M+ blood units** annual deficit & **<25%** voluntary donations | Instant geospatial search across **all 8 ABO/Rh groups** + safe cross-matching |
| **2 AM family panic** via unverified calls & social media | **End-to-end automated outreach** via Coordinator Phone Simulator in `<60s` |
| **Clinical mismatch risk** & donors donating too early | **Mandatory Verifier Gate** blocks `<90-day` donations & health flags with audit logs |

![divider](assets/readme-divider.svg)

## 🏗️ System Architecture

Built as pure, zero-overhead TypeScript functions orchestrated in-browser—eliminating backend cold-starts and authentication walls while syncing live state to **Cloud Firestore**.

```mermaid
flowchart LR
    Input["Raw Input (Urdu/EN Voice or Text)"] --> Intake["1. Intake Agent\nGemini 3.5 Flash Lite"]
    Intake --> Matcher["2. Matcher Agent\nABO/Rh + Geo Distance"]
    Matcher --> Verifier{"3. Verifier Agent\n90-Day & Health Gate"}
    Verifier -->|Blocked| Rejected["Rejected Matches Log\nExplicit Reason Shown"]
    Verifier -->|Cleared| Coordinator["4. Coordinator Agent\nDonor Phone Simulator"]
    Coordinator -->|No Answer 5m| Escalation["5. Escalation Agent\nWidens 25 to 50 to 1600 km"]
    Coordinator -->|Confirmed| Desk["Hospital Desk\nFirestore Sync + 15d Chip"]
```

![divider](assets/readme-divider.svg)

## ⚙️ 5-Agent Orchestration Pipeline

![Intake → Matcher → Verifier → Coordinator → Escalation](assets/readme-pipeline.svg)

| Step | Agent | Core Responsibility | Deterministic & AI Safeguards |
| :--- | :--- | :--- | :--- |
| **01** | **`IntakeAgent`** | Parses free-text or spoken Urdu/English requests into structured JSON (`bloodGroup`, `units`, `hospital`, `urgency`). | Uses **`gemini-3.5-flash-lite`** on submit (no extra "Parse" click) with an automatic local regex/NLP fallback. |
| **02** | **`MatcherAgent`** | Ranks donors across **Karachi, Lahore, Faisalabad, and Gojra** (200 seeded donors, all 8 blood groups). | Ranks by ABO/Rh compatibility (including safe cross-matches like `O- → AB-`), Haversine distance, and recency. |
| **03** | **`VerifierAgent`** | **Core Safety Product.** Audits every matched candidate against strict medical eligibility rules. | Automatically blocks health flags and donations **under 90 days ago** (*"Donated N weeks ago — under 3 months"*). |
| **04** | **`CoordinatorAgent`** | Contacts cleared donors in priority order through the interactive **Donor Phone Simulator**. | Simulates incoming call ringtone, spoken TTS briefing, cross-match badge, and queue advance on decline. |
| **05** | **`EscalationAgent`** | Prevents silent stalls during critical emergencies via a **5-minute countdown ring**. | Widens search radius (**25 km → 50 km**, doubling up to **1,600 km**) and alerts the Hospital Desk automatically. |

![divider](assets/readme-divider.svg)

## ✨ Key Product Capabilities

* **🗺️ Live Dispatch & Geospatial Map:** Real **Leaflet + OpenStreetMap** canvas displaying hospital markers, color-coded donor pins, dynamic dashed search-radius circles, and a live agent execution trace.
* **📱 Donor Phone Simulator:** End-to-end call confirmation experience with ringtone, text-to-speech, compatible cross-match badges (`O- → AB- · Compatible cross-match — O- is the universal donor`), live ETAs, and Accept/Decline routing.
* **🏥 Persistent Hospital Desk (`Firestore`):** Real-time KPI strip, interactive request history table (click any row to inspect on the map), and national context metrics—persisted across reloads via **Cloud Firestore**.
* **🔁 Recurring Thalassemia Schedule:** Toggle **"Repeat every 15 days"** on the form to automatically attach a `Recurring` badge and next due date (`created + 15 days`) on the Hospital Desk.
* **🌐 Full Urdu (RTL) + Voice Input:** One-click UI translation to Urdu (`اردو` right-to-left layout) plus native browser voice recognition (`Web Speech API` for `ur-PK` and `en-US`).
* **💬 Grounded AI Assistant (*"Ask Khoon-e-Hayat"*):** Floating Q&A chat powered by Gemini that answers strictly from verified system rules—refusing to hallucinate or give medical diagnoses.
* **🛣️ *"How It Works on Real Data"* Guide:** Built into the hero section to transparently outline our production roadmap (donor opt-in + OTP, hospital verification, SMS/WhatsApp dispatch, privacy controls, and shortage heatmaps).
* **🌓 Accessible & Dark-Mode Ready:** High-contrast typography, ARIA screen-reader labels on agent traces, keyboard navigation, and system-aware Dark Mode.

![divider](assets/readme-divider.svg)

## 🛠️ 2026 Tech Stack

| Layer | Technology | Role in System |
| :--- | :--- | :--- |
| **Frontend** | `React 19` · `TypeScript` · `Vite` | Type-safe SPA with instant client-side agent orchestration |
| **Styling** | `Tailwind CSS v4` | Utility-first styling, native RTL Urdu mirroring, Dark Mode |
| **AI & NLP** | `Gemini 3.5 Flash Lite` (Google AI Studio) | Sub-second free-text emergency extraction & grounded Q&A |
| **Database** | `Cloud Firestore` + Local Seed Fallback | Real-time donor/hospital registry & request history (3s fallback) |
| **Geospatial** | `Leaflet` + `OpenStreetMap` | Interactive radius rings, donor pins, and hospital routing |
| **Tooling & Edge** | `Oxlint` · `Vercel` | Rust-speed linting & global edge deployment |

![divider](assets/readme-divider.svg)

## 📂 Data Model & Seeds

* **`donors` (`src/data/donors.seed.json` & Firestore):** 200 seeded donor profiles across 4 cities with geo-coordinates, ABO/Rh types, last-donation dates, and health flags.
* **`hospitals` (`src/data/hospitals.seed.json` & Firestore):** 5 partner hospital hubs with verified coordinates.
* **`requests` (Firestore):** Every submitted dispatch and its agent outcome is saved to Firestore and loaded onto the Hospital Desk on boot.

![divider](assets/readme-divider.svg)

## ⚡ Quick Start & Validation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add VITE_GEMINI_API_KEY (Google AI Studio) + Firebase config keys

# 3. Start local dev server (http://localhost:5173)
npm run dev

# 4. Run 12 deterministic validation tests (matching, verification, escalation)
npm run validate

# 5. Lint and build for production
npm run lint && npm run build
```

![divider](assets/readme-divider.svg)

## 🛡️ Honesty & Safety Commitments

1. **Seeded Data Transparency:** The donor registry is seeded demo data—explicitly disclosed in the app footer and never presented as real individuals.
2. **Simulated Telecom Layer:** The in-app Donor Phone Simulator stands in for live carrier SMS/voice calls.
3. **Real Verification Logic:** All matching algorithms, 90-day medical cooldown checks, Haversine distances, and **12/12 validation cases** are real, deterministic code.
4. **Zero Invented Numbers:** Every ETA, distance, and verified/rejected count on screen is dynamically computed from the active request.

![divider](assets/readme-divider.svg)

![Built for DevFest 2026 Buildathon — Agents of Change · GDG Live Pakistan · Finished & Live, Dec 4, 2026](assets/readme-footer.svg)
