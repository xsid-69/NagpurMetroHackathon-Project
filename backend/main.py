"""SparePulse FastAPI Backend — Team PIXEL PIRATES (Junction 2027, Problem 2)."""

from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import sqlite3
from typing import Literal
import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from rapidfuzz import fuzz

from gatepass_pdf import build_gate_pass_pdf
from normalizer import normalize_lines

BASE_DIR = Path(__file__).resolve().parent
# shortcut: Vercel Serverless Functions mount source read-only and reset /tmp across cold starts; move to managed Postgres (e.g. Neon) if multi-container durability is needed beyond the hackathon demo.
DB_PATH = Path("/tmp/sparepulse.db") if os.getenv("VERCEL") else (BASE_DIR / "sparepulse.db")
SEED_PATH = BASE_DIR / "seed_data.json"
IMPREST_CAP_INR = 10000
DEALER_DIRECT_ID = "DEALER-DIRECT"
_DB_INITIALIZED = False


@contextmanager
def get_conn():
    """Open a SQLite connection with busy timeout, commit cleanly, and always close the handle."""
    if not _DB_INITIALIZED or not DB_PATH.exists():
        init_db()
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 3000")
    try:
        yield conn
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def _safe_filename(raw_id: str) -> str:
    """Strip unsafe characters to prevent HTTP header / filename injection."""
    cleaned = re.sub(r"[^A-Za-z0-9\-_]", "", str(raw_id or ""))[:40]
    return cleaned or "GATE-PASS"


def init_db() -> None:
    """Create tables and pre-seed 20 Vidarbha industrial spare parts if empty."""
    global _DB_INITIALIZED
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS inventory (
                id TEXT PRIMARY KEY,
                raw_entry TEXT NOT NULL,
                part_number TEXT NOT NULL,
                brand TEXT NOT NULL,
                category TEXT NOT NULL,
                normalized_name TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                unit_value_inr INTEGER NOT NULL DEFAULT 500,
                supplier_name TEXT NOT NULL,
                location TEXT NOT NULL,
                distance_km REAL NOT NULL,
                status TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sos_requests (
                sos_id TEXT PRIMARY KEY,
                requester_factory TEXT NOT NULL,
                query_text TEXT NOT NULL,
                urgency TEXT NOT NULL,
                requested_qty INTEGER NOT NULL DEFAULT 1,
                matched_inventory_id TEXT NOT NULL,
                status TEXT NOT NULL,
                gate_pass_json TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        count = conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0]
        if count == 0 and SEED_PATH.exists():
            seed_items = json.loads(SEED_PATH.read_text(encoding="utf-8"))
            conn.executemany(
                """
                INSERT INTO inventory (
                    id, raw_entry, part_number, brand, category, normalized_name,
                    quantity, unit_value_inr, supplier_name, location, distance_km, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        it["id"],
                        it["raw_entry"],
                        it["part_number"],
                        it["brand"],
                        it["category"],
                        it["normalized_name"],
                        it["quantity"],
                        it.get("unit_value_inr", 500),
                        it["supplier_name"],
                        it["location"],
                        it["distance_km"],
                        it["status"],
                    )
                    for it in seed_items
                ],
            )
        conn.commit()
    _DB_INITIALIZED = True


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SparePulse API — Vidarbha Industrial SOS & Dead-Stock Exchange",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000,https://sparepulse-vidarbha.vercel.app",
)
ALLOWED_ORIGINS = [o.strip() for o in _raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    """Attach baseline security headers and prevent stale caching on live API data."""
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


class NormalizeRequest(BaseModel):
    raw_text: str = Field(..., min_length=2, max_length=8000)
    supplier_name: str = Field(default="Hingna Precision Components", min_length=2, max_length=120)
    location: str = Field(default="Hingna MIDC, Plot F-19", min_length=2, max_length=120)
    distance_km: float = Field(default=3.8, ge=0.1, le=200.0)
    save_to_inventory: bool = True


class MatchRequest(BaseModel):
    query_text: str = Field(..., min_length=2, max_length=200)
    limit: int = Field(default=5, ge=1, le=20)


class CreateSOSRequest(BaseModel):
    requester_factory: str = Field(
        default="Apex Agro Processing Unit (Hingna MIDC)", min_length=2, max_length=120
    )
    query_text: str = Field(..., min_length=2, max_length=200)
    urgency: Literal["CRITICAL", "HIGH", "NORMAL"] = "CRITICAL"
    requested_qty: int = Field(default=1, ge=1, le=100)
    matched_inventory_id: str = Field(..., min_length=2, max_length=40)


class AcceptSOSRequest(BaseModel):
    terms: str = Field(default="Emergency Loan / 48-Hr Replacement", min_length=2, max_length=120)


class EmergencyVoucherRequest(BaseModel):
    requester_factory: str = Field(
        default="Apex Agro Processing Unit (Hingna MIDC)", min_length=2, max_length=120
    )
    query_text: str = Field(..., min_length=2, max_length=200)
    dealer_name: str = Field(
        default="Nagpur Bearings & Hardware (CA Road)", min_length=2, max_length=120
    )
    urgency: Literal["CRITICAL", "HIGH", "NORMAL"] = "CRITICAL"
    requested_qty: int = Field(default=1, ge=1, le=100)
    unit_price_inr: int = Field(..., ge=1, le=1000000)


def dealer_item_stub(sos: dict) -> dict:
    """Build a minimal display item for dealer-direct imprest vouchers."""
    gp = sos.get("gate_pass") or {}
    return {
        "id": DEALER_DIRECT_ID,
        "raw_entry": sos["query_text"],
        "part_number": "DEALER-DIRECT",
        "brand": "External Dealer",
        "category": "Emergency Imprest Purchase",
        "normalized_name": sos["query_text"],
        "quantity": sos.get("requested_qty", 1),
        "unit_value_inr": gp.get("unit_price_inr", 0),
        "supplier_name": gp.get("dealer_name", "External Dealer"),
        "location": gp.get("pickup_location", "Local Dealer Counter"),
        "distance_km": 0.0,
        "status": "DEALER_DIRECT",
    }


def row_to_sos(row: sqlite3.Row) -> dict:
    d = dict(row)
    d["gate_pass"] = json.loads(d.pop("gate_pass_json")) if d.get("gate_pass_json") else None
    return d


@app.get("/api/health")
def health():
    """Liveness check used by the frontend header indicator and smoke checks."""
    return {"status": "ok", "service": "SparePulse FastAPI"}


@app.get("/api/inventory")
def list_inventory():
    """Return all available and out-of-stock MIDC spare parts sorted nearest-first."""
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM inventory ORDER BY distance_km ASC").fetchall()
        return {"items": [dict(r) for r in rows]}


@app.post("/api/inventory/normalize")
async def normalize_inventory(req: NormalizeRequest):
    """Parse messy raw spreadsheet lines via Groq LLM (or regex fallback) and persist clean SKUs."""
    if not req.raw_text.strip():
        raise HTTPException(status_code=400, detail="raw_text must contain at least one non-empty line")
    normalized = await normalize_lines(req.raw_text)
    saved_items = []
    if req.save_to_inventory and normalized:
        with get_conn() as conn:
            for item in normalized:
                inv_id = f"INV-{uuid.uuid4().hex[:5].upper()}"
                record = (
                    inv_id,
                    item["raw_entry"],
                    item["part_number"],
                    item["brand"],
                    item["category"],
                    item["normalized_name"],
                    item["quantity"],
                    750,
                    req.supplier_name,
                    req.location,
                    req.distance_km,
                    "AVAILABLE",
                )
                conn.execute(
                    """
                    INSERT INTO inventory (
                        id, raw_entry, part_number, brand, category, normalized_name,
                        quantity, unit_value_inr, supplier_name, location, distance_km, status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    record,
                )
                saved_items.append({**item, "id": inv_id, "supplier_name": req.supplier_name, "location": req.location, "distance_km": req.distance_km})
            conn.commit()
    return {"normalized": saved_items if saved_items else normalized, "saved": req.save_to_inventory}


@app.post("/api/sos/match")
def match_sos(req: MatchRequest):
    """Score available inventory with rapidfuzz token/partial matching and penalize distance."""
    query = req.query_text.strip().lower()
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM inventory WHERE quantity > 0").fetchall()

    scored = []
    for row in rows:
        item = dict(row)
        haystack = f"{item['part_number']} {item['brand']} {item['category']} {item['normalized_name']} {item['raw_entry']}".lower()
        token_score = fuzz.token_set_ratio(query, haystack)
        partial_score = fuzz.partial_ratio(query, item["part_number"].lower())
        # Reward exact/partial part-number hits (e.g. "6205") so shop-floor codes outrank generic words
        part_bonus = 12 if item["part_number"].lower() in query or any(t in item["part_number"].lower() for t in query.split() if len(t) >= 4) else 0
        raw_match = min(99, int(round(0.65 * token_score + 0.35 * partial_score + part_bonus)))
        distance_penalty = item["distance_km"] * 0.45
        rank_score = raw_match - distance_penalty

        if raw_match >= 40:
            item["match_score"] = raw_match
            item["eta_minutes"] = max(12, int(round(item["distance_km"] * 2.4 + 8)))
            item["_rank"] = rank_score
            scored.append(item)

    scored.sort(key=lambda x: x["_rank"], reverse=True)
    for it in scored:
        it.pop("_rank", None)
    return {"matches": scored[: req.limit], "query": req.query_text}


@app.post("/api/sos")
def create_sos(req: CreateSOSRequest):
    """Validate available unreserved stock and create a PENDING emergency SOS request."""
    with get_conn() as conn:
        item = conn.execute("SELECT * FROM inventory WHERE id = ?", (req.matched_inventory_id,)).fetchone()
        if not item:
            raise HTTPException(status_code=404, detail="Inventory item not found")
        pending_row = conn.execute(
            "SELECT COALESCE(SUM(requested_qty), 0) FROM sos_requests WHERE matched_inventory_id = ? AND status = 'PENDING'",
            (req.matched_inventory_id,),
        ).fetchone()
        reserved_qty = pending_row[0] if pending_row else 0
        available_for_sos = item["quantity"] - reserved_qty
        if available_for_sos < req.requested_qty:
            raise HTTPException(
                status_code=400,
                detail=f"Requested qty ({req.requested_qty}) exceeds unreserved stock ({max(0, available_for_sos)} available, {reserved_qty} pending)",
            )

        sos_id = f"SOS-2027-{uuid.uuid4().hex[:4].upper()}"
        now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        conn.execute(
            """
            INSERT INTO sos_requests (
                sos_id, requester_factory, query_text, urgency, requested_qty,
                matched_inventory_id, status, gate_pass_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'PENDING', NULL, ?)
            """,
            (sos_id, req.requester_factory, req.query_text, req.urgency, req.requested_qty, req.matched_inventory_id, now),
        )
        conn.commit()
        created = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
    return {"sos": row_to_sos(created), "item": dict(item)}


@app.get("/api/sos")
def list_sos():
    with get_conn() as conn:
        sos_rows = conn.execute("SELECT * FROM sos_requests ORDER BY created_at DESC").fetchall()
        inv_rows = conn.execute("SELECT * FROM inventory").fetchall()

    inv_map = {r["id"]: dict(r) for r in inv_rows}
    enriched = []
    accepted_count = 0
    unlocked_inr = 0
    for row in sos_rows:
        s = row_to_sos(row)
        item = inv_map.get(s["matched_inventory_id"])
        if not item and s["matched_inventory_id"] == DEALER_DIRECT_ID:
            item = dealer_item_stub(s)
        s["item"] = item
        if s["status"] in ("ACCEPTED", "DISPATCHED", "AUTO_APPROVED_VOUCHER", "RECONCILED"):
            accepted_count += 1
            gp = s.get("gate_pass") or {}
            if gp.get("voucher_type") == "IMPREST_UPI":
                unlocked_inr += gp.get("total_inr", 0)
            elif item:
                unlocked_inr += item.get("unit_value_inr", 500) * s.get("requested_qty", 1)
        enriched.append(s)

    total_deadstock_inr = sum(it.get("unit_value_inr", 500) * it.get("quantity", 0) for it in inv_map.values())
    return {
        "requests": enriched,
        "kpis": {
            "total_parts_listed": len(inv_map),
            "dead_stock_pool_inr": total_deadstock_inr,
            "dead_stock_unlocked_inr": unlocked_inr,
            "downtime_saved_hours": accepted_count * 18,
            "pending_sos": sum(1 for r in enriched if r["status"] == "PENDING"),
            "approved_passes": accepted_count,
        },
    }


@app.post("/api/sos/emergency-voucher")
def create_emergency_voucher(req: EmergencyVoucherRequest):
    """Auto-approve a CRITICAL dealer-direct purchase under the ₹10,000 imprest cap."""
    total_inr = req.unit_price_inr * req.requested_qty
    if req.urgency != "CRITICAL":
        raise HTTPException(
            status_code=400,
            detail="Only CRITICAL breakdowns qualify for auto-approved imprest vouchers. Route HIGH/NORMAL orders via standard 48-hr PO.",
        )
    if total_inr > IMPREST_CAP_INR:
        raise HTTPException(
            status_code=400,
            detail=f"Total ₹{total_inr:,} exceeds ₹{IMPREST_CAP_INR:,} auto-approval imprest cap — routed to standard 48-hr manager PO.",
        )

    sos_id = f"SOS-2027-{uuid.uuid4().hex[:4].upper()}"
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    gate_pass = {
        "pass_id": f"VCH-{uuid.uuid4().hex[:5].upper()}",
        "issued_at": now,
        "pickup_location": f"{req.dealer_name} (Petty-Cash / UPI Counter)",
        "authorized_qty": req.requested_qty,
        "terms": "Petty-Cash / UPI Imprest Auto-Approval (Post-Facto PO in 48 hrs)",
        "voucher_type": "IMPREST_UPI",
        "dealer_name": req.dealer_name,
        "unit_price_inr": req.unit_price_inr,
        "total_inr": total_inr,
        "cap_inr": IMPREST_CAP_INR,
        "erp_status": "POST_FACTO_PO_DUE_48H",
    }
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO sos_requests (
                sos_id, requester_factory, query_text, urgency, requested_qty,
                matched_inventory_id, status, gate_pass_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'AUTO_APPROVED_VOUCHER', ?, ?)
            """,
            (
                sos_id,
                req.requester_factory,
                req.query_text.strip(),
                req.urgency,
                req.requested_qty,
                DEALER_DIRECT_ID,
                json.dumps(gate_pass),
                now,
            ),
        )
        conn.commit()
        created = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
    sos_dict = row_to_sos(created)
    return {"sos": sos_dict, "item": dealer_item_stub(sos_dict)}


@app.post("/api/sos/{sos_id}/reconcile")
def reconcile_voucher(sos_id: str):
    """Mark an auto-approved imprest voucher as reconciled with a post-facto ERP PO."""
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="SOS request not found")
        if row["status"] != "AUTO_APPROVED_VOUCHER":
            raise HTTPException(status_code=400, detail="Only AUTO_APPROVED_VOUCHER requests can be reconciled")
        gp = json.loads(row["gate_pass_json"]) if row["gate_pass_json"] else {}
        gp["erp_status"] = "RECONCILED_IN_ERP"
        gp["reconciled_at"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        conn.execute(
            "UPDATE sos_requests SET status = 'RECONCILED', gate_pass_json = ? WHERE sos_id = ?",
            (json.dumps(gp), sos_id),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
    sos_dict = row_to_sos(updated)
    return {"sos": sos_dict, "item": dealer_item_stub(sos_dict)}


@app.post("/api/sos/{sos_id}/accept")
def accept_sos(sos_id: str, req: AcceptSOSRequest | None = None):
    """Approve a pending SOS, decrement supplier stock atomically, and issue a Digital Gate-Pass."""
    terms = req.terms if req else "Emergency Loan / 48-Hr Replacement"
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sos = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        if not sos:
            raise HTTPException(status_code=404, detail="SOS request not found")
        if sos["status"] != "PENDING":
            raise HTTPException(status_code=400, detail=f"SOS is already {sos['status']}")

        item = conn.execute("SELECT * FROM inventory WHERE id = ?", (sos["matched_inventory_id"],)).fetchone()
        if not item:
            raise HTTPException(status_code=404, detail="Matched inventory item not found")

        cur = conn.execute(
            """
            UPDATE inventory
            SET quantity = quantity - ?,
                status = CASE WHEN quantity - ? > 0 THEN 'AVAILABLE' ELSE 'OUT_OF_STOCK' END
            WHERE id = ? AND quantity >= ?
            """,
            (sos["requested_qty"], sos["requested_qty"], item["id"], sos["requested_qty"]),
        )
        if cur.rowcount != 1:
            raise HTTPException(status_code=400, detail="Insufficient stock to fulfill SOS")

        gate_pass = {
            "pass_id": f"GP-{uuid.uuid4().hex[:5].upper()}",
            "issued_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
            "pickup_location": f"{item['supplier_name']}, {item['location']}",
            "authorized_qty": sos["requested_qty"],
            "terms": terms,
        }
        conn.execute(
            "UPDATE sos_requests SET status = 'ACCEPTED', gate_pass_json = ? WHERE sos_id = ?",
            (json.dumps(gate_pass), sos_id),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        updated_item = conn.execute("SELECT * FROM inventory WHERE id = ?", (item["id"],)).fetchone()
    return {"sos": row_to_sos(updated), "item": dict(updated_item)}


@app.post("/api/sos/{sos_id}/reject")
def reject_sos(sos_id: str):
    """Reject a pending SOS request, immediately releasing its reserved stock back to the pool."""
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE")
        sos = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        if not sos:
            raise HTTPException(status_code=404, detail="SOS request not found")
        if sos["status"] != "PENDING":
            raise HTTPException(status_code=400, detail=f"SOS is already {sos['status']}")
        conn.execute(
            "UPDATE sos_requests SET status = 'REJECTED', gate_pass_json = NULL WHERE sos_id = ?",
            (sos_id,),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
    return {"sos": row_to_sos(updated)}


@app.post("/api/sos/{sos_id}/dispatch")
def dispatch_sos(sos_id: str):
    with get_conn() as conn:
        sos = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        if not sos:
            raise HTTPException(status_code=404, detail="SOS request not found")
        if sos["status"] != "ACCEPTED":
            raise HTTPException(status_code=400, detail="SOS must be ACCEPTED before DISPATCHED")
        conn.execute("UPDATE sos_requests SET status = 'DISPATCHED' WHERE sos_id = ?", (sos_id,))
        conn.commit()
        updated = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
    return {"sos": row_to_sos(updated)}


class GatePassPdfPayload(BaseModel):
    sos: dict
    item: dict


@app.post("/api/gate-pass/pdf")
def render_gate_pass_pdf_stateless(payload: GatePassPdfPayload):
    """Render a Gate-Pass PDF directly from verified SOS/item state (serverless container fallback)."""
    if not payload.sos.get("gate_pass"):
        raise HTTPException(status_code=400, detail="Gate-Pass data missing")
    pdf_bytes = build_gate_pass_pdf(payload.sos, payload.item)
    pass_id = _safe_filename(payload.sos["gate_pass"].get("pass_id", "GATE-PASS"))
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={pass_id}.pdf"},
    )


@app.get("/api/sos/{sos_id}/gate-pass/pdf")
def download_gate_pass_pdf(sos_id: str):
    with get_conn() as conn:
        sos_row = conn.execute("SELECT * FROM sos_requests WHERE sos_id = ?", (sos_id,)).fetchone()
        if not sos_row:
            raise HTTPException(status_code=404, detail="SOS request not found")
        sos = row_to_sos(sos_row)
        if not sos.get("gate_pass"):
            raise HTTPException(status_code=400, detail="Gate-Pass not yet issued for this SOS")
        if sos["matched_inventory_id"] == DEALER_DIRECT_ID:
            item = dealer_item_stub(sos)
        else:
            item_row = conn.execute("SELECT * FROM inventory WHERE id = ?", (sos["matched_inventory_id"],)).fetchone()
            if not item_row:
                raise HTTPException(status_code=404, detail="Inventory item not found")
            item = dict(item_row)
    pdf_bytes = build_gate_pass_pdf(sos, item)
    pass_id = _safe_filename(sos["gate_pass"]["pass_id"])
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={pass_id}.pdf"},
    )
