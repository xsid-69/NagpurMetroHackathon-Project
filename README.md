# SparePulse — Hyper-Local Industrial SOS & Dead-Stock Exchange

**Live Production App:** https://sparepulse-vidarbha.vercel.app  
**Interactive API Docs:** https://sparepulse-vidarbha.vercel.app/api/docs  
**84s Demo & Walkthrough Video:** [`brag-output/brag.mp4`](brag-output/brag.mp4)

> **Junction 2027 (Advantage Vidarbha) — Problem 2: The Missing Spare Part**  
> Built by **Team PIXEL PIRATES** — Siddhant Wankhade, Sanket Timande, and Om Taskar.

---

## Why We Built This

In industrial clusters like **Hingna MIDC**, **Butibori**, **Wadi**, and **Kalmeshwar**, a ₹500 bearing or ₹1,800 contactor failing mid-shift can stop an entire factory line and cost lakhs per day. Meanwhile, the exact same spare part is often sitting untouched in a neighboring plant's storeroom 4 km down the road.

Four practical bottlenecks turn a 30-minute swap into a 3-day shutdown:
1. **Phone-Call Chaos:** Maintenance engineers spend hours calling 15–20 hardware dealers one by one.
2. **Hidden Dead-Stock Next Door:** Nearby factories keep leftover spares from old machines in offline store rooms with no shared visibility.
3. **Messy, Unstandardized Part Names:** One storekeeper logs `"SKF 6205 2RS brg"`, another writes `"Bearing 6205 rubber seal"`, and exact keyword searches return zero matches.
4. **Gate Clearance Delays:** Security gates cannot release factory material without an authorized dispatch slip or gate-pass.

**SparePulse** turns those four bottlenecks into one fast, zero-login workflow that goes from breakdown to official PDF Gate-Pass in under two minutes.

---

## How It Works (The 3-Tab Console)

We skipped login walls and signup friction so plant operators—and hackathon judges—can walk through both sides of the marketplace in seconds:

1. **`01 // Engineer SOS` (Breakdown Dispatch)**
   - Select your breakdown plant, set urgency (`CRITICAL` / `HIGH` / `NORMAL`), and enter any rough part description—or click one of three **Try Sample Breakdown** presets (such as *Conveyor Bearing 6205 Failed*).
   - `rapidfuzz` matches typos and partial part codes against local dead-stock, weighing proximity in kilometers so the closest verified matches appear first with estimated runner ETA.
   - Click **Send SOS Ping** to notify the supplier plant.

2. **`02 // Data Normalizer` (Messy Register → Clean Catalog)**
   - Paste raw, typo-filled Excel or register lines (e.g., `SKF 6208-2RS deep grv ball brg old stock 4pcs`).
   - FastAPI parses them via **Groq LLM** (`llama-3.1-8b-instant` when `GROQ_API_KEY` is configured) with a **deterministic Python regex fallback** so it never goes down during a demo, displaying a live Before vs. After table and indexing the cleaned SKUs straight into SQLite.

3. **`03 // Supplier Gate-Pass` (Approval & PDF Clearance)**
   - Neighboring suppliers see incoming `PENDING` SOS pings, verify available stock against requested quantity, pick dispatch terms (*Emergency Loan / 48-Hr Replacement*, *Direct Emergency Sale @ Cost*, or *MIDC Mutual Aid Inventory Swap*), and click **Approve & Issue Gate-Pass**.
   - Inventory decrements atomically, the SOS moves `PENDING → ACCEPTED → DISPATCHED`, and SparePulse generates both a printable clearance modal and a downloadable **ReportLab PDF Official Gate-Pass** (`GP-XXXXX`).

---

## Architecture & Team Split

```text
Next.js 15 Console (frontend/)
   ├── 01 // Engineer SOS        ──▶ POST /api/sos/match (rapidfuzz + km distance)
   ├── 02 // Data Normalizer     ──▶ POST /api/inventory/normalize (Groq LLM / Regex)
   └── 03 // Supplier Gate-Pass  ──▶ POST /api/sos/{id}/accept + /gate-pass/pdf (ReportLab)
                                          │
                                          ▼
                         FastAPI + SQLite (backend/main.py)
                    Pre-seeded with 20 Vidarbha MIDC SKUs (seed_data.json)
```

| Team Member | Role | What They Own |
| :--- | :--- | :--- |
| **Siddhant Wankhade** | Frontend Lead & Deployment | Next.js 15 (App Router, TypeScript, Tailwind CSS v4), 3-tab zero-auth console, sample breakdown presets, printable Gate-Pass modal, Vercel Services deployment |
| **Sanket Timande** | AI & Backend Lead | FastAPI REST service, `rapidfuzz` fuzzy + distance scorer, Groq LLM + regex messy-data normalizer, ReportLab PDF Gate-Pass generator |
| **Om Taskar** | Data, Workflow & QA Lead | 20-item Vidarbha MIDC dataset (`seed_data.json`), SQLite schema, approval state rules (`PENDING → ACCEPTED → DISPATCHED`), live KPI telemetry strip |

For deeper technical details, see:
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — matching weights, normalizer fallback logic, state machine, and serverless SQLite trade-offs.
- [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md) — complete request/response schemas and `curl` examples for all 9 endpoints.
- [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) — ready-to-paste Junction 2027 8/8 portal submission entries.

---

## Running Locally

### 1. Start the FastAPI Backend (`http://127.0.0.1:8000`)
```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
Run the automated backend end-to-end test suite:
```powershell
cd backend
python -m pytest -v
```

### 2. Start the Next.js Frontend (`http://127.0.0.1:3000`)
```powershell
cd frontend
npm install
npm run dev
```
The frontend automatically points to `http://127.0.0.1:8000` locally (override with `NEXT_PUBLIC_API_URL` if targeting another host) and uses same-origin `/api/...` routes when deployed on Vercel.

---

## Deployment Setup

* **Vercel (Live Single-URL Stack via Vercel Services Beta):** Root [`vercel.json`](vercel.json) runs Next.js (`frontend/`) and Python FastAPI (`backend/main.py`) in a single deployment at https://sparepulse-vidarbha.vercel.app.
* **Render + Vercel Split Option:** Root [`render.yaml`](render.yaml) is included if you prefer hosting FastAPI persistently on Render (`uvicorn main:app --host 0.0.0.0 --port $PORT`) and setting `NEXT_PUBLIC_API_URL` on Vercel.

---

## Demo Video & Assets

* **84-Second Walkthrough Video:** [`brag-output/brag.mp4`](brag-output/brag.mp4) (1080p, 30fps, built with Hyperframes + `/brag`)
* **Poster Thumbnail:** [`brag-output/brag.jpg`](brag-output/brag.jpg)
* **Social Share Caption:** [`brag-output/share-copy.txt`](brag-output/share-copy.txt)
