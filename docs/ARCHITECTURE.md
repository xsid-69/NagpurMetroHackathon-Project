# SparePulse Technical Architecture

This document explains how SparePulse processes messy shop-floor inventory, matches broken parts across Vidarbha industrial hubs, and issues verifiable Digital Gate-Passes.

---

## 1. Core Data Models (`backend/main.py` & `backend/seed_data.json`)

SparePulse uses SQLite with two relational tables initialized automatically from `seed_data.json` (`20` realistic industrial spare parts across Hingna MIDC, Butibori Industrial Area, Wadi Industrial Area, and Kalmeshwar MIDC):

### `inventory`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `id` | `TEXT PK` | e.g., `INV-101` (or `INV-XXXXX` for newly normalized records) |
| `raw_entry` | `TEXT` | Uncleaned shop-floor text (e.g., `"SKF 6205-2RS deep grv ball brg (deadstock)"`) |
| `part_number` | `TEXT` | Standardized OEM code (`6205-2RS`, `3RT2017-1BB41`, `VUVS-L20-M52`) |
| `brand` / `category` | `TEXT` | Normalized manufacturer and spare-part family |
| `normalized_name` | `TEXT` | Clean human-readable industrial specification |
| `quantity` | `INTEGER` | Available stock count (decremented atomically on SOS acceptance) |
| `unit_value_inr` | `INTEGER` | Estimated unit value in INR for KPI pool/unlocked calculations |
| `supplier_name`, `location`, `distance_km` | `TEXT` / `REAL` | Plant name, MIDC plot address, and road distance |
| `status` | `TEXT` | `AVAILABLE` when `quantity > 0`, `OUT_OF_STOCK` when `0` |

### `sos_requests`
| Field | Type | Notes |
| :--- | :--- | :--- |
| `sos_id` | `TEXT PK` | e.g., `SOS-2027-5A12` |
| `requester_factory` | `TEXT` | Breakdown plant requesting emergency rescue |
| `query_text` | `TEXT` | Engineer's search text |
| `urgency` | `TEXT` | `CRITICAL`, `HIGH`, or `NORMAL` |
| `requested_qty` | `INTEGER` | Validated `<= available_stock` on creation and acceptance |
| `matched_inventory_id` | `TEXT` | Foreign reference to `inventory.id` |
| `status` | `TEXT` | `PENDING` → `ACCEPTED` → `DISPATCHED` |
| `gate_pass_json` | `TEXT` | JSON payload (`pass_id`, `issued_at`, `pickup_location`, `authorized_qty`, `terms`) |

---

## 2. Smart Matching Scoring (`POST /api/sos/match`)

Standard `LIKE` or exact keyword matching breaks on typos (`"bearing"` vs `"brg"`) or partial part codes (`"6205"` vs `"6205-2RS"`). SparePulse scores every in-stock item (`quantity > 0`) using `rapidfuzz`:

1. Build a search haystack combining `part_number`, `brand`, `category`, `normalized_name`, and `raw_entry`.
2. Compute `token_score = fuzz.token_set_ratio(query, haystack)`.
3. Compute `partial_score = fuzz.partial_ratio(query, part_number)`.
4. Add `part_bonus = +12` if the part code (or a 4+ character token) appears directly in the query.
5. `match_score = min(99, round(0.65 * token_score + 0.35 * partial_score + part_bonus))`.
6. Rank candidates by `match_score - (distance_km * 0.45)`, filtering out scores below `40`, and estimate runner travel time as `max(12, round(distance_km * 2.4 + 8))` minutes.

---

## 3. Messy Inventory Normalization (`backend/normalizer.py`)

Storekeeper logs vary wildly (`"siemens 3rt2024 contactor 24v dc 2nos"`, `"Fenner B-54 V belt rubber 10nos"`).
- **Primary Path (when `GROQ_API_KEY` is set):** Calls Groq's `llama-3.1-8b-instant` model over HTTP with `temperature=0.1` to extract structured JSON.
- **Deterministic Fallback (zero downtime):** If `GROQ_API_KEY` is unset, times out, or hits rate limits, `regex_normalize_line()` parses known OEM brands, spare-part categories, quantities (`pcs`/`nos`/`units`), alphanumeric part numbers, and expands shop-floor abbreviations (`brg` → `Bearing`, `vlv` → `Valve`, `grv` → `Groove`, `3ph` → `3-Phase`).

---

## 4. Approval Workflow & PDF Gate-Pass (`backend/gatepass_pdf.py`)

```text
  [Engineer: Send SOS Ping] ──(qty <= stock)──▶ PENDING
                                                  │
                 [Supplier: Approve & Issue Pass]─┴──(atomic decrement)──▶ ACCEPTED + GP-XXXXX + PDF
                                                                              │
                                                [Supplier: Mark Dispatched]───┴──▶ DISPATCHED
```

When an SOS transitions to `ACCEPTED`, `build_gate_pass_pdf()` renders an A4 clearance document via **ReportLab** (`GET /api/sos/{sos_id}/gate-pass/pdf`) ready for security gate verification.

---

## 5. Deployment Topology & Persistence Trade-Off

On **Vercel Services (Beta)** (`vercel.json`), Next.js (`frontend/`) and FastAPI (`backend/main.py`) deploy as a single origin:
- `/api/*` routes directly to the Python FastAPI function (eliminating CORS headaches and Render cold-start delays).
- Because Vercel Serverless Functions have a read-only code filesystem, `DB_PATH` switches automatically to `/tmp/sparepulse.db` when `VERCEL` is present.
- **Trade-off:** `/tmp/sparepulse.db` persists across warm requests in a container, but resets to the 20 seeded Vidarbha SKUs on cold starts. Moving to managed Postgres (e.g., Neon or Supabase) only requires swapping the SQLite connection helper in `backend/main.py`.
