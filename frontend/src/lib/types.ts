export interface InventoryItem {
  id: string;
  raw_entry: string;
  part_number: string;
  brand: string;
  category: string;
  normalized_name: string;
  quantity: number;
  unit_value_inr: number;
  supplier_name: string;
  location: string;
  distance_km: number;
  status: string;
}

export interface MatchItem extends InventoryItem {
  match_score: number;
  eta_minutes: number;
}

export interface GatePass {
  pass_id: string;
  issued_at: string;
  pickup_location: string;
  authorized_qty: number;
  terms: string;
  voucher_type?: "IMPREST_UPI";
  dealer_name?: string;
  unit_price_inr?: number;
  total_inr?: number;
  cap_inr?: number;
  erp_status?: "POST_FACTO_PO_DUE_48H" | "RECONCILED_IN_ERP";
  reconciled_at?: string;
}

export interface SOSRequest {
  sos_id: string;
  requester_factory: string;
  query_text: string;
  urgency: "CRITICAL" | "HIGH" | "NORMAL";
  requested_qty: number;
  matched_inventory_id: string;
  status:
    | "PENDING"
    | "ACCEPTED"
    | "REJECTED"
    | "DISPATCHED"
    | "AUTO_APPROVED_VOUCHER"
    | "RECONCILED";
  gate_pass: GatePass | null;
  created_at: string;
  item?: InventoryItem | null;
}

export interface DashboardKPIs {
  total_parts_listed: number;
  dead_stock_pool_inr: number;
  dead_stock_unlocked_inr: number;
  downtime_saved_hours: number;
  pending_sos: number;
  approved_passes: number;
}

export interface NormalizedRecord {
  id?: string;
  raw_entry: string;
  part_number: string;
  brand: string;
  category: string;
  normalized_name: string;
  quantity: number;
  engine: string;
}
