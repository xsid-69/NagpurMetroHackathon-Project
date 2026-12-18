"""End-to-end API tests for SparePulse FastAPI backend."""

from fastapi.testclient import TestClient

from main import DB_PATH, app, init_db


def test_golden_path_end_to_end():
    if DB_PATH.exists():
        DB_PATH.unlink()
    init_db()

    with TestClient(app) as client:
        # 1. Pre-seeded inventory loads 20 items
        inv_res = client.get("/api/inventory")
        assert inv_res.status_code == 200
        assert len(inv_res.json()["items"]) == 20

        # 2. Messy normalizer parses & saves new parts
        norm_res = client.post(
            "/api/inventory/normalize",
            json={"raw_text": "SKF 6208-2RS brg 3pcs\nfesto solenoid vlv 24v 2nos"},
        )
        assert norm_res.status_code == 200
        assert len(norm_res.json()["normalized"]) == 2

        # 3. Fuzzy matching handles typos ("6205 bearing")
        match_res = client.post("/api/sos/match", json={"query_text": "6205 bearing"})
        assert match_res.status_code == 200
        matches = match_res.json()["matches"]
        assert len(matches) > 0
        assert "6205" in matches[0]["part_number"]

        # 4. Create SOS -> Accept -> PDF Gate-Pass -> Dispatch
        target_id = matches[0]["id"]
        sos_res = client.post(
            "/api/sos",
            json={"query_text": "Need 6205 bearing urgent", "urgency": "CRITICAL", "requested_qty": 1, "matched_inventory_id": target_id},
        )
        assert sos_res.status_code == 200
        sos_id = sos_res.json()["sos"]["sos_id"]
        assert sos_res.json()["sos"]["status"] == "PENDING"

        accept_res = client.post(f"/api/sos/{sos_id}/accept")
        assert accept_res.status_code == 200
        assert accept_res.json()["sos"]["status"] == "ACCEPTED"
        assert accept_res.json()["sos"]["gate_pass"]["pass_id"].startswith("GP-")

        pdf_res = client.get(f"/api/sos/{sos_id}/gate-pass/pdf")
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content[:4] == b"%PDF"

        disp_res = client.post(f"/api/sos/{sos_id}/dispatch")
        assert disp_res.status_code == 200
        assert disp_res.json()["sos"]["status"] == "DISPATCHED"
