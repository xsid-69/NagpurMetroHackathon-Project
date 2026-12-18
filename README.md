# SparePulse — Vidarbha Industrial SOS & Dead-Stock Exchange

> **Junction 2027 (Advantage Vidarbha) — Problem 2: The Missing Spare Part**  
> **Team:** PIXEL PIRATES — **Siddhant Wankhade** (Next.js Frontend & UI), **Sanket Timande** (FastAPI, Fuzzy Matching, AI Normalizer & PDF Gate-Pass), **Om Taskar** (Vidarbha Data Schema, Validation Rules, Approval Workflow & KPIs)

---

## 1. The Real-World Problem

A ₹500 broken bearing or solenoid valve can shut down an entire factory production line in **Hingna MIDC** or **Butibori**, costing lakhs per day—even while the exact same spare part sits unused on a storeroom shelf in another factory 4 km away.

Four bottlenecks turn a 30-minute repair into a 3-day shutdown:
1. **The "Phone-Call Chaos"**: Engineers spend hours calling 15–20 hardware dealers one by one.
2. **Hidden "Dead-Stock" Next Door**: Neighboring factories hold leftover spare parts in offline storerooms with zero visibility.
3. **Messy, Unstandardized Part Names**: One storekeeper writes `"SKF 6205 2RS brg"`, another writes `"Bearing 6205 rubber seal"`, breaking keyword search.
4. **Slow Gate Paperwork**: Security gates require formal authorization before letting industrial parts leave factory premises.

---

## 2. How SparePulse Solves It (The 4-Step Golden Path)

1. **Messy Inventory Normalizer (`02 // Data Normalizer`)**  
   Factories paste raw, typo-filled Excel/register lines (e.g., `"SKF 6208-2RS deep grv ball brg 4pcs"`). The FastAPI normalizer (Groq LLM when configured, with a deterministic Python regex fallback) extracts standardized `Part Number`, `Brand`, `Category`, `Quantity`, and `Normalized Name`, indexing them directly into SQLite.
2. **Emergency SOS Broadcast (`01 // Engineer SOS`)**  
   Zero login wall. Maintenance engineers select their plant, enter a broken part description (or click one of 3 one-click **"Try Sample Breakdown"** presets), and set urgency (`CRITICAL` / `HIGH` / `NORMAL`).
3. **Smart Local Fuzzy Matching (`rapidfuzz` + Proximity)**  
   `POST /api/sos/match` uses `rapidfuzz` (`token_set_ratio` + `partial_ratio` + part-code bonus minus distance penalty) so queries with typos like `"6205 bearing"` reliably surface nearby dead-stock ranked by **Match Confidence (%)**, **Distance (km)**, and **Runner ETA (mins)**.
4. **Supplier Approval & Official Digital Gate-Pass (`03 // Supplier Gate-Pass`)**  
   A neighboring plant switches to the Supplier tab, validates stock (`requested_qty <= available_stock`), chooses dispatch terms (`Emergency Loan / 48-Hr Replacement` or `Direct Emergency Sale`), and clicks **Approve & Issue Gate-Pass**. SparePulse updates SQLite inventory atomically, transitions the SOS workflow (`PENDING` → `ACCEPTED` → `DISPATCHED`), and generates both a printable clearance card and a downloadable **ReportLab PDF Digital Gate-Pass**.

---

## 3. Team PIXEL PIRATES & Architecture

| Layer | Owner(s) | Implementation |
| :--- | :--- | :--- |
| **Frontend Console** | Siddhant Wankhade | **Next.js 15 (App Router)**, TypeScript, Tailwind CSS v4, 3-Tab Role Switcher, Printable Gate-Pass Modal |
| **Backend API & Matching** | Sanket Timande | **Python + FastAPI**, `rapidfuzz` fuzzy scorer, Groq/Regex Normalizer, **ReportLab** PDF generator (`/docs` OpenAPI) |
| **Data, Rules & Telemetry** | Om Taskar | Pre-seeded 20-item Vidarbha MIDC dataset (`seed_data.json`), SQLite persistence, stock validation rules, live KPI strip |

### API Endpoints (`backend/main.py`)
- `GET /api/health` — Backend liveness probe
- `GET /api/inventory` — Returns all pre-seeded and newly normalized Vidarbha MIDC inventory items
- `POST /api/inventory/normalize` — Parses raw messy lines into structured JSON and persists to SQLite
- `POST /api/sos/match` — Ranks available local dead-stock using `rapidfuzz` and distance weighting
- `POST /api/sos` — Validates stock and creates a `PENDING` SOS request
- `GET /api/sos` — Returns all SOS requests and real-time KPI telemetry (`Dead-Stock Pool`, `Value Unlocked`, `Downtime Saved`)
- `POST /api/sos/{sos_id}/accept` — Decrements stock, moves status to `ACCEPTED`, and issues a `GP-XXXXX` Digital Gate-Pass
- `POST /api/sos/{sos_id}/dispatch` — Marks an accepted pass as `DISPATCHED`
- `GET /api/sos/{sos_id}/gate-pass/pdf` — Generates and streams an official printable ReportLab PDF Gate-Pass

---

## 4. Running Locally

### 1. Start the FastAPI Backend (Port 8000)
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- Run backend automated test suite:
```powershell
cd backend
python -m pytest -v
```

### 2. Start the Next.js Frontend (Port 3000)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:3000` in your browser.

---

## 5. One-Click Cloud Deployment (Render + Vercel)

1. **Push to GitHub:** Commit and push this repository to `origin` (`main`/`master`).
2. **Deploy Backend on Render:** Create a new **Blueprint** or **Web Service** pointing to `backend/` (uses root `render.yaml`: `uvicorn main:app --host 0.0.0.0 --port $PORT`). Optionally set `GROQ_API_KEY` in Render environment variables (falls back cleanly to regex if omitted).
3. **Deploy Frontend on Vercel:** Import the repo on Vercel, set **Root Directory** to `frontend`, and set environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com
   ```

---

## 6. Demo Video & Portal Docs

- Launch / Walkthrough Video (rendered via Hyperframes + `/brag`): [`brag-output/brag.mp4`](brag-output/brag.mp4)
- Junction 2027 Portal Checklist (8/8 fields): [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md)
