# Brag Plan: SparePulse (Junction 2027 — Problem 2: The Missing Spare Part)

## What is this app?
SparePulse is a Hyper-Local Industrial SOS & Dead-Stock Exchange built for Junction 2027 (Advantage Vidarbha) by Team PIXEL PIRATES that turns multi-day factory line shutdowns into sub-hour spare-part rescues across Hingna MIDC, Butibori, Wadi, and Kalmeshwar.

## The angle
A ₹500 broken bearing shuts down an entire factory line costing lakhs per day—while the exact same bearing sits unused on a storeroom shelf 4.2 km down the road, hidden behind messy Excel sheets and slow gate paperwork. SparePulse connects the Next.js operations console straight to a FastAPI + rapidfuzz + ReportLab engine with zero login wall.

## Hook (first 3 seconds)
"₹500 BEARING. LAKHS LOST PER DAY." — Industrial carbon-slate & hazard-amber title card slams in showing a halted production line clock ticking while the matching `6205-2RS` bearing sits 4.2 km away in Hingna MIDC.

## Key moments (the middle — thorough 84s walkthrough per user & PDF specs)
1. **The 4 Real-World Bottlenecks (0s–13s):** Phone-Call Chaos (15–20 dealers), Hidden Dead-Stock Next Door, Messy Unstandardized Names (`"SKF 6205 2RS brg"` vs `"25x52x15 ball bearing"`), and Slow Gate Paperwork.
2. **Product Reveal & Zero-Auth 3-Tab Console (13s–25s):** **SPAREPULSE** across Vidarbha MIDC hubs (`Hingna`, `Butibori`, `Wadi`, `Kalmeshwar`), showing the persistent 3-Tab Role Switcher (`01 // Engineer SOS`, `02 // Data Normalizer`, `03 // Supplier Gate-Pass`) and Om's live KPI Telemetry Strip (`₹2,12,260+` Dead-Stock Pool, `20+` pre-seeded SKUs).
3. **Messy Inventory Normalizer (25s–39s):** Raw messy spreadsheet rows (`SKF 6208-2RS deep grv ball brg 4pcs`, `siemens 3rt2024 contactor 24v dc 2nos`, `fenner b-62 vbelt rubber 6pcs`) transform into structured JSON (`Part Code`, `Brand`, `Category`, `Qty`) via Groq LLM + deterministic regex fallback and index into SQLite.
4. **Emergency SOS & `rapidfuzz` Smart Matching (39s–56s):** Simulated click on `"Conveyor Bearing 6205 Failed"`, query `"6205 bearing urgent conveyor"`, `rapidfuzz` returns ranked local matches (`73% MATCH · 7.4 KM` & `61% MATCH · 4.2 KM · ~18m`), then `"Send SOS Ping"` creates `SOS-2027-5A12`.
5. **Supplier Approval & Digital Gate-Pass PDF (56s–71s):** Switch to `03 // Supplier Gate-Pass`, stock validation check (`Requested: 1 / Available: 7`), click `"Approve & Issue Gate-Pass"`, revealing the official **Digital Gate-Pass (`GP-37D74`)** with security clearance, UTC timestamp, and downloadable **ReportLab PDF**.
6. **Team Architecture & Impact Outro (71s–84s):** Team PIXEL PIRATES stack breakdown (Siddhant: Next.js 15 App Router & UI; Sanket: FastAPI, `rapidfuzz`, Groq/Regex, ReportLab; Om: 20-SKU Vidarbha Dataset, Workflow Rules & KPIs) -> Downtime cut from 3 days to under 1 hour.

## User flow worth showing
`Messy Spreadsheet → Normalized SQLite Catalog → Typo-Tolerant SOS Match (rapidfuzz) → Supplier Approval → Official Digital Gate-Pass PDF`.

## Tone
- Preset: `polished` (with high-contrast industrial precision)
- Creative direction: Crisp industrial engineering briefing — confident, urgent, zero SaaS fluff, grounded in real Vidarbha MIDC data and authentic app screens.
- Interpretation: Fast-in, long-hold readability (every headline and UI state holds comfortably so judges can read every number and part code), purposeful sequential reveals, subtle audio accents.

## Format: landscape — 1920x1080
## Duration: 84 seconds (1m 24s — within the user-requested 1–2 minute range and PDF's 90s guideline)

## Visual identity (from the project)
- Background: `#0F172A` (dark industrial header/slate) & `#F4F5F7` (crisp UI console substrate inside mocked screens)
- Accent: `#F59E0B` / `#D97706` (industrial amber), `#DC2626` (CRITICAL hazard red), `#10B981` / `#059669` (Gate-Pass emerald), `#2563EB` (blueprint cobalt)
- Text: `#F8FAFC` on dark slate scenes; `#0F172A` on light UI panels
- Display font: `Inter` (bold/black geometric sans)
- Body/Code font: `JetBrains Mono` (for Part Codes, SOS IDs, Pass IDs, distances, and raw spreadsheet lines)
- Strongest visual element: The 3-Tab Operations Console, Before/After Normalizer Table, Ranked `rapidfuzz` Match Cards, and the `GP-37D74` Official Digital Gate-Pass card.

## Share copy (draft)
Built SparePulse for Junction 2027 (Advantage Vidarbha): turn multi-day factory breakdowns into sub-hour local rescues by normalizing messy storekeeper spreadsheets, fuzzy-matching nearby MIDC dead-stock, and issuing PDF Digital Gate-Passes.

## Audio direction
- Role: Clean steady upbeat/corporate music bed (`happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`, 117.36s duration — covers the full 84s seamlessly) + voiceover narration if TTS is available + restrained UI/impact SFX (`click_003`, `drop_001`, `impactSoft_medium_001`, `impactBell_heavy_000`).
- Music treatment: `data-volume="0.32"` (or ducked to `0.14` if voiceover is present), smooth fade-in over 1.0s and fade-out over final 2.5s.
- Music cue guidance: `happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.md` (109.96 BPM; strong cues at `8.74s`, `13.11s`, `17.47s`, `22.93s`, plus `npx hyperframes beats` or natural scene alignment for readability).
- Audio-reactive treatment: Subtle ambient glow/panel emphasis without waveform bars or strobing.
- Restraint rule: Never rush readable text to hit a beat; keep SFX low-HF-risk (`sfx-analysis.md`).
