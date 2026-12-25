"""End-to-end API and regression tests for SparePulse FastAPI backend."""

from fastapi.testclient import TestClient

from main import DB_PATH, app, init_db
from normalizer import regex_normalize_line


def test_normalizer_edge_cases():
    # Spec tokens like "3ph" or "5/2" must not be misidentified as part numbers
    motor = regex_normalize_line("abb 5hp 3ph induction motor 1440rpm qty: 2")
    assert motor["brand"] == "ABB"
    assert motor["part_number"] != "3PH"
    assert motor["quantity"] == 2

    valve = regex_normalize_line("festo solenoid vlv 5/2 24v VUVS-L20-M52 3pcs")
    assert valve["brand"] == "Festo"
    assert valve["part_number"] == "VUVS-L20-M52"
    assert valve["quantity"] == 3

    # Brand matching must not false-match substrings like "abb" inside "babbit"
    generic = regex_normalize_line("babbit sleeve bush B-90 4nos")
    assert generic["brand"] == "Generic Industrial"
    assert generic["part_number"] == "B-90"
    assert generic["quantity"] == 4


def test_golden_path_end_to_end():
    if DB_PATH.exists():
        DB_PATH.unlink()
    init_db()

    with TestClient(app) as client:
        # 1. Pre-seeded inventory loads 20 items
        inv_res = client.get("/api/inventory")
        assert inv_res.status_code == 200
        assert len(inv_res.json()["items"]) == 20

        # 2. Messy normalizer parses & saves new parts and rejects whitespace-only text
        blank_res = client.post("/api/inventory/normalize", json={"raw_text": "   "})
        assert blank_res.status_code == 400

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

        # 4. Create SOS reserves pending qty so duplicate requests cannot over-allocate
        target = matches[0]
        target_id = target["id"]
        avail = target["quantity"]

        sos_res = client.post(
            "/api/sos",
            json={
                "query_text": "Need 6205 bearing urgent",
                "urgency": "CRITICAL",
                "requested_qty": avail,
                "matched_inventory_id": target_id,
            },
        )
        assert sos_res.status_code == 200
        sos_id = sos_res.json()["sos"]["sos_id"]
        assert sos_res.json()["sos"]["status"] == "PENDING"

        over_res = client.post(
            "/api/sos",
            json={
                "query_text": "Duplicate request",
                "urgency": "HIGH",
                "requested_qty": 1,
                "matched_inventory_id": target_id,
            },
        )
        assert over_res.status_code == 400

        # 5. Accept -> returns updated stock -> PDF Gate-Pass -> Stateless PDF -> Dispatch
        accept_res = client.post(f"/api/sos/{sos_id}/accept")
        assert accept_res.status_code == 200
        assert accept_res.json()["sos"]["status"] == "ACCEPTED"
        assert accept_res.json()["sos"]["gate_pass"]["pass_id"].startswith("GP-")
        assert accept_res.json()["item"]["quantity"] == 0
        assert accept_res.json()["item"]["status"] == "OUT_OF_STOCK"

        pdf_res = client.get(f"/api/sos/{sos_id}/gate-pass/pdf")
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content[:4] == b"%PDF"

        stateless_pdf_res = client.post(
            "/api/gate-pass/pdf",
            json={"sos": accept_res.json()["sos"], "item": accept_res.json()["item"]},
        )
        assert stateless_pdf_res.status_code == 200
        assert stateless_pdf_res.content[:4] == b"%PDF"

        disp_res = client.post(f"/api/sos/{sos_id}/dispatch")
        assert disp_res.status_code == 200
        assert disp_res.json()["sos"]["status"] == "DISPATCHED"
