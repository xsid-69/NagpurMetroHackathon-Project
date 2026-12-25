import type {
  DashboardKPIs,
  InventoryItem,
  MatchItem,
  NormalizedRecord,
  SOSRequest,
} from "./types";

export const API_BASE = (() => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") return "";
  }
  return "http://127.0.0.1:8000";
})();

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `API error (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) message = body.detail;
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchInventory(): Promise<InventoryItem[]> {
  const data = await request<{ items: InventoryItem[] }>("/api/inventory");
  return data.items;
}

export async function normalizeInventory(payload: {
  raw_text: string;
  supplier_name: string;
  location: string;
  distance_km: number;
}): Promise<NormalizedRecord[]> {
  const data = await request<{ normalized: NormalizedRecord[] }>(
    "/api/inventory/normalize",
    {
      method: "POST",
      body: JSON.stringify({ ...payload, save_to_inventory: true }),
    }
  );
  return data.normalized;
}

export async function matchParts(query_text: string): Promise<MatchItem[]> {
  const data = await request<{ matches: MatchItem[] }>("/api/sos/match", {
    method: "POST",
    body: JSON.stringify({ query_text, limit: 6 }),
  });
  return data.matches;
}

export async function fetchSOSList(): Promise<{
  requests: SOSRequest[];
  kpis: DashboardKPIs;
}> {
  return request<{ requests: SOSRequest[]; kpis: DashboardKPIs }>("/api/sos");
}

export async function createSOS(payload: {
  requester_factory: string;
  query_text: string;
  urgency: "CRITICAL" | "HIGH" | "NORMAL";
  requested_qty: number;
  matched_inventory_id: string;
}): Promise<{ sos: SOSRequest; item: InventoryItem }> {
  return request<{ sos: SOSRequest; item: InventoryItem }>("/api/sos", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function acceptSOS(
  sosId: string,
  terms: string
): Promise<{ sos: SOSRequest; item: InventoryItem }> {
  return request<{ sos: SOSRequest; item: InventoryItem }>(
    `/api/sos/${encodeURIComponent(sosId)}/accept`,
    {
      method: "POST",
      body: JSON.stringify({ terms }),
    }
  );
}

export async function rejectSOS(sosId: string): Promise<{ sos: SOSRequest }> {
  return request<{ sos: SOSRequest }>(
    `/api/sos/${encodeURIComponent(sosId)}/reject`,
    {
      method: "POST",
    }
  );
}

export async function dispatchSOS(sosId: string): Promise<{ sos: SOSRequest }> {
  return request<{ sos: SOSRequest }>(
    `/api/sos/${encodeURIComponent(sosId)}/dispatch`,
    {
      method: "POST",
    }
  );
}

export async function createEmergencyVoucher(payload: {
  requester_factory: string;
  query_text: string;
  dealer_name: string;
  urgency: "CRITICAL" | "HIGH" | "NORMAL";
  requested_qty: number;
  unit_price_inr: number;
}): Promise<{ sos: SOSRequest; item: InventoryItem }> {
  return request<{ sos: SOSRequest; item: InventoryItem }>(
    "/api/sos/emergency-voucher",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function reconcileVoucher(
  sosId: string
): Promise<{ sos: SOSRequest; item: InventoryItem }> {
  return request<{ sos: SOSRequest; item: InventoryItem }>(
    `/api/sos/${encodeURIComponent(sosId)}/reconcile`,
    {
      method: "POST",
    }
  );
}

export function getGatePassPdfUrl(sosId: string): string {
  return `${API_BASE}/api/sos/${encodeURIComponent(sosId)}/gate-pass/pdf`;
}
