# Hyperframes Composition Brief: SparePulse

## Objective
Create an 84-second (1m 24s) thorough product walkthrough and launch video for **SparePulse — Vidarbha Industrial SOS & Dead-Stock Exchange**, grounded in the project's Next.js + FastAPI codebase and the attached Problem 2 PDFs.

## Output
- Composition directory: `brag-output/composition/`
- Rendered video: `brag-output/brag.mp4`
- Format: landscape — `1920x1080`, 30 fps
- Duration: `84` seconds

## Source Material
- Project root: `E:\HackathonMetroProject`
- Primary files read:
  - `frontend/src/app/page.tsx`
  - `frontend/src/components/EngineerTab.tsx`
  - `frontend/src/components/NormalizerTab.tsx`
  - `frontend/src/components/SupplierTab.tsx`
  - `frontend/src/components/GatePassModal.tsx`
  - `backend/main.py`, `backend/normalizer.py`, `backend/gatepass_pdf.py`, `backend/seed_data.json`
  - `Problem 2 Explained - The Real Problem, Solution & My Game Plan.pdf`
  - `Round 1 Technical Build Blueprint - Problem 2_ The Missing Spare Part.pdf`
- Product name: **SPAREPULSE**
- Tagline / strongest claim: *"A ₹500 broken bearing stops a factory line costing lakhs per day—while the exact same part sits unused 4.2 km away."*
- Key UI moments to recreate verbatim:
  - 3-Tab Role Switcher (`01 // Engineer SOS`, `02 // Data Normalizer`, `03 // Supplier Gate-Pass`) + `FASTAPI LIVE` badge
  - 4-Cell KPI Telemetry Strip (`₹2,12,260` Dead-Stock Pool, `20+` SKU listings, `18 HRS` Downtime Saved)
  - Messy Before/After rows: `"SKF 6208-2RS deep grv ball brg old stock 4pcs"` → `6208-2RS` / `SKF` / `Bearing` / `4`
  - Ranked `rapidfuzz` match rows for `"6205 bearing urgent conveyor"` (`73% MATCH · 7.4 KM`, `61% MATCH · 4.2 KM · ~18m`)
  - Official Digital Gate-Pass card (`GP-37D74`, `SOS-2027-5A12`, `Emergency Loan / 48-Hr Replacement`, `Download Official PDF`)

## Creative Direction
- Tone preset: `polished`
- Creative direction: Industrial precision operations briefing (Swiss blueprint grid + carbon slate `#0F172A` backdrop + crisp `#FFFFFF` / `#F4F5F7` UI panels + safety amber `#F59E0B` & emerald `#10B981`).
- No generic SaaS buzzwords. Every claim, part number, factory name, and API route matches the implemented code.

## Storyboard (84s total)
1. **Scene 1 — The ₹500 Line-Stopper Problem (0s–13s, 13s):** Hook (`₹500 BEARING. LAKHS LOST PER DAY.`), followed by the 4 real bottlenecks from the PDF (Phone-Call Chaos, Hidden Dead-Stock Next Door, Messy Unstandardized Names, Slow Gate Paperwork).
2. **Scene 2 — SparePulse & Vidarbha MIDC Network (13s–25s, 12s):** Brand reveal (`SPAREPULSE — Junction 2027 Problem 2`), real Vidarbha industrial hubs (`Hingna MIDC`, `Butibori`, `Wadi`, `Kalmeshwar`), zero-login 3-Tab Console & Om's 4-cell KPI strip.
3. **Scene 3 — Messy Inventory Normalizer (25s–39s, 14s):** Interactive `02 // Data Normalizer` UI showing messy Excel lines entering on the left, clicking `Normalize & Add to Exchange`, and transforming into structured `Part Code / Brand / Category / Qty` records via Groq LLM + Python regex fallback into SQLite.
4. **Scene 4 — Emergency SOS & `rapidfuzz` Matching (39s–56s, 17s):** Interactive `01 // Engineer SOS` UI: simulated cursor clicks `"Conveyor Bearing 6205 Failed"`, types `"6205 bearing urgent conveyor"`, `rapidfuzz` ranks nearby dead-stock by confidence % & km distance (`73% · 7.4 KM`, `61% · 4.2 KM`), clicks `"Send SOS Ping"` → `SOS-2027-5A12`.
5. **Scene 5 — Supplier Approval & Digital Gate-Pass PDF (56s–71s, 15s):** Interactive `03 // Supplier Gate-Pass` UI: `PENDING → ACCEPTED → DISPATCHED` workflow, stock validation (`Requested: 1 / Available: 7`), clicks `"Approve & Issue Gate-Pass"`, revealing the official **Digital Gate-Pass (`GP-37D74`)** + ReportLab PDF export.
6. **Scene 6 — Team Architecture, Impact & Outro (71s–84s, 13s):** Team PIXEL PIRATES full-stack architecture (Siddhant: Next.js 15 + Tailwind; Sanket: FastAPI + `rapidfuzz` + Groq/Regex + ReportLab; Om: 20-SKU Vidarbha Dataset, Validation Rules & KPIs) + Impact summary (3-day shutdown → under 1 hour) + SparePulse closing card.

## Audio
- Music: `assets/music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3` (duration `163.96s`, 120.19 BPM)
- SFX: low/medium-HF-risk selections (`interface/click_003.ogg`, `interface/drop_001.ogg`, `interface/switch_002.ogg`, `interface/select_008.ogg`, `interface/error_005.ogg`, `interface/bong_001.ogg`, `keyboard/keypress-001..006.wav`, `impact/impactSoft_medium_001.ogg`, `impact/impactBell_heavy_000.ogg`)
- Track allocation: Music on `data-track-index="10"` (`data-volume="1"` + `data-automation` volume fade-in/out at `0.80`), SFX on non-overlapping tracks `11..15`.
