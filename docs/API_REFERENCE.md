# SparePulse API Reference

- **Production Base URL:** `https://sparepulse-vidarbha.vercel.app`
- **Local Base URL:** `http://127.0.0.1:8000`
- **Interactive Swagger UI (Local / FastAPI):** `/docs` (or `/api/docs` when mounted under `/api`)

---

## Endpoints

### 1. Health Check
- `GET /api/health`
- **Response (`200 OK`):**
```json
{ "status": "ok", "service": "SparePulse FastAPI" }
```

### 2. List Inventory
- `GET /api/inventory`
- Returns all pre-seeded and normalized items sorted by `distance_km ASC`.

### 3. Normalize & Index Messy Inventory
- `POST /api/inventory/normalize`
- **Request:**
```json
{
  "raw_text": "SKF 6208-2RS deep grv ball brg 4pcs\nsiemens 3rt2024 contactor 24v dc 2nos",
  "supplier_name": "Vidarbha Precision Works",
  "location": "Hingna MIDC, Plot C-14",
  "distance_km": 4.2,
  "save_to_inventory": true
}
```
- **Response (`200 OK`):** Returns structured `normalized[]` records with extracted `part_number`, `brand`, `category`, `normalized_name`, `quantity`, and `engine` (`groq-llama-3.1` or `regex-fallback`).

### 4. Fuzzy Match Emergency SOS Query
- `POST /api/sos/match`
- **Request:**
```json
{ "query_text": "6205 bearing urgent conveyor", "limit": 6 }
```
- **Response (`200 OK`):** Returns top available `matches[]` ranked by fuzzy match confidence and proximity, including `match_score` and `eta_minutes`.

### 5. Create SOS Request
- `POST /api/sos`
- Validates that the item exists and `requested_qty <= quantity`.
- **Request:**
```json
{
  "requester_factory": "Apex Agro Processing Unit (Hingna MIDC)",
  "query_text": "6205 bearing urgent conveyor",
  "urgency": "CRITICAL",
  "requested_qty": 1,
  "matched_inventory_id": "INV-106"
}
```

### 6. List SOS Queue & Live KPIs
- `GET /api/sos`
- Returns `{ "requests": [...], "kpis": { total_parts_listed, dead_stock_pool_inr, dead_stock_unlocked_inr, downtime_saved_hours, pending_sos, approved_passes } }`.

### 7. Approve SOS & Issue Digital Gate-Pass
- `POST /api/sos/{sos_id}/accept`
- **Request:**
```json
{ "terms": "Emergency Loan / 48-Hr Replacement" }
```
- Atomically decrements inventory stock and attaches `gate_pass` (`pass_id`, `issued_at`, `pickup_location`, `authorized_qty`, `terms`).

### 8. Mark Gate-Pass Dispatched
- `POST /api/sos/{sos_id}/dispatch`
- Transitions an `ACCEPTED` SOS to `DISPATCHED`.

### 9. Download Official Digital Gate-Pass PDF
- `GET /api/sos/{sos_id}/gate-pass/pdf`
- Streams an A4 ReportLab `application/pdf` file named `{pass_id}.pdf`.
