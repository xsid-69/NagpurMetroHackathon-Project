"""Messy industrial spare-part normalizer (Groq LLM + deterministic regex fallback)."""

import json
import os
import re
from typing import Any

import httpx

KNOWN_BRANDS = [
    ("skf", "SKF"),
    ("fag", "FAG"),
    ("nsk", "NSK"),
    ("timken", "Timken"),
    ("siemens", "Siemens"),
    ("schneider", "Schneider Electric"),
    ("festo", "Festo"),
    ("smc", "SMC"),
    ("janatics", "Janatics"),
    ("fenner", "Fenner"),
    ("gates", "Gates"),
    ("abb", "ABB"),
    ("crompton", "Crompton"),
    ("omron", "Omron"),
    ("delta", "Delta"),
    ("l&t", "L&T"),
    ("meanwell", "Mean Well"),
    ("mean well", "Mean Well"),
    ("rexroth", "Bosch Rexroth"),
]

CATEGORY_RULES = [
    (r"\b(brg|bearing|bearings|ball|roller)\b", "Bearing"),
    (r"\b(contactor|3rt\d+)\b", "Contactor"),
    (r"\b(v[-\s]?belt|belt)\b", "V-Belt"),
    (r"\b(solenoid|vlv|valve)\b", "Pneumatic Valve"),
    (r"\b(motor|hp|rpm|induction)\b", "Electric Motor"),
    (r"\b(sensor|proximity|e2e)\b", "Sensor"),
    (r"\b(relay|lrd\d+|overload)\b", "Relay"),
    (r"\b(vfd|drive|inverter)\b", "VFD Drive"),
    (r"\b(mccb|mcb|breaker)\b", "Circuit Breaker"),
    (r"\b(cyl|cylinder|pneumatic)\b", "Pneumatic Cylinder"),
    (r"\b(smps|power supply)\b", "Power Supply"),
    (r"\b(plc|cpu|simatic)\b", "PLC Module"),
]


def regex_normalize_line(raw_line: str) -> dict[str, Any]:
    """Deterministically extract brand, part_number, category, quantity, and clean name."""
    cleaned = raw_line.strip()
    lower = cleaned.lower()

    brand = "Generic Industrial"
    for key, label in KNOWN_BRANDS:
        pattern = r"(?<!\w)l&t(?!\w)" if key == "l&t" else rf"\b{re.escape(key)}\b"
        if re.search(pattern, lower):
            brand = label
            break

    category = "Spare Part"
    for pattern, cat in CATEGORY_RULES:
        if re.search(pattern, lower):
            category = cat
            break

    # Extract quantity like "4pcs", "10nos", "qty: 4", or "x6"
    qty = 1
    qty_match = re.search(
        r"(?:\b(?:qty|q)\s*[:=\-]?\s*(\d+)\b|\b(\d+)\s*(?:pcs|nos|pc|units|ea)\b|\bx\s*(\d+)\b)",
        lower,
    )
    if qty_match:
        raw_qty = next((g for g in qty_match.groups() if g is not None), "1")
        qty = max(1, int(raw_qty))

    # Extract part number while ignoring electrical/mechanical spec tokens like 3ph, 5/2, 24v, 1440rpm
    spec_token_re = re.compile(
        r"^(?:\d+(?:pcs|nos|pc|units|ea|v|dc|ac|ph|hp|kw|hz|rpm|a|ma|mm|cm|m|bar|psi)|\d+/\d+)$"
    )
    tokens = re.findall(r"\b[A-Za-z0-9][A-Za-z0-9\-/]{2,}\b", cleaned)
    part_number = "STD-PART"
    for tok in tokens:
        t_low = tok.lower()
        if any(c.isdigit() for c in tok) and not spec_token_re.match(t_low):
            part_number = tok.upper()
            break

    # Expand common shop-floor abbreviations
    expanded = cleaned
    replacements = [
        (r"\bbrg\b", "Bearing"),
        (r"\bvlv\b", "Valve"),
        (r"\bgrv\b", "Groove"),
        (r"\b3ph\b", "3-Phase"),
        (r"\bcyl\b", "Cylinder"),
        (r"\bdeadstock\b", ""),
        (r"\bold stock\b", ""),
        (r"\b\d+\s*(?:pcs|nos)\b", ""),
    ]
    for pat, rep in replacements:
        expanded = re.sub(pat, rep, expanded, flags=re.IGNORECASE)
    expanded = re.sub(r"\s{2,}", " ", expanded).strip(" -(),")

    normalized_name = f"{brand} {category} {part_number}"
    if expanded and len(expanded) > 4:
        normalized_name = f"{expanded[:1].upper()}{expanded[1:]}"
        if part_number != "STD-PART" and part_number not in normalized_name.upper():
            normalized_name = f"{normalized_name} ({part_number})"

    return {
        "raw_entry": cleaned,
        "part_number": part_number,
        "brand": brand,
        "category": category,
        "normalized_name": normalized_name,
        "quantity": qty,
        "engine": "regex-fallback",
    }


MAX_LINES = 50
MAX_QTY = 10000


def _sanitize_item(raw: dict[str, Any], fallback_line: str, engine: str) -> dict[str, Any]:
    """Validate and coerce an LLM-returned record so malformed JSON can never 500."""
    try:
        qty = max(1, min(MAX_QTY, int(raw.get("quantity", 1))))
    except (TypeError, ValueError):
        qty = 1
    return {
        "raw_entry": str(raw.get("raw_entry") or fallback_line)[:200],
        "part_number": str(raw.get("part_number") or "STD-PART")[:40].upper(),
        "brand": str(raw.get("brand") or "Generic Industrial")[:50],
        "category": str(raw.get("category") or "Spare Part")[:50],
        "normalized_name": str(raw.get("normalized_name") or fallback_line)[:160],
        "quantity": qty,
        "engine": engine,
    }


async def normalize_lines(raw_text: str) -> list[dict[str, Any]]:
    """Normalize messy spare-part lines using Groq LLM if configured, else regex fallback."""
    lines = [ln.strip()[:200] for ln in raw_text.splitlines() if ln.strip()][:MAX_LINES]
    if not lines:
        return []

    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key:
        try:
            prompt = (
                "Extract structured spare-part JSON array from these messy factory lines. "
                "Each item must have keys: raw_entry, part_number, brand, category, normalized_name, quantity (int). "
                "Return ONLY valid JSON array.\nLines:\n" + "\n".join(lines)
            )
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {groq_key}"},
                    json={
                        "model": "llama-3.1-8b-instant",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.1,
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    match = re.search(r"\[.*\]", content, re.DOTALL)
                    if match:
                        parsed = json.loads(match.group(0))
                        if isinstance(parsed, list) and len(parsed) == len(lines):
                            return [
                                _sanitize_item(item, lines[idx], "groq-llama-3.1")
                                for idx, item in enumerate(parsed)
                                if isinstance(item, dict)
                            ]
        except Exception:
            pass  # Fall back cleanly to deterministic regex parser

    return [regex_normalize_line(line) for line in lines]
