"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck2,
  MapPin,
  Search,
  Send,
  Wrench,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { createEmergencyVoucher, createSOS, matchParts } from "@/lib/api";
import type { InventoryItem, MatchItem, SOSRequest } from "@/lib/types";

interface EngineerTabProps {
  inventory: InventoryItem[];
  requests: SOSRequest[];
  onRefresh: () => Promise<void>;
  onOpenGatePass: (sos: SOSRequest) => void;
}

const SAMPLE_BREAKDOWNS = [
  {
    label: "Conveyor Bearing 6205 Failed",
    query: "6205 bearing urgent conveyor",
    urgency: "CRITICAL" as const,
  },
  {
    label: "Siemens 3RT2017 Contactor Burned",
    query: "siemens 3rt2017 contactor 24v dc",
    urgency: "CRITICAL" as const,
  },
  {
    label: "Festo 5/2 Solenoid Valve Stuck",
    query: "festo solenoid vlv 5/2 24v",
    urgency: "HIGH" as const,
  },
];

const FACTORIES = [
  "Apex Agro Processing Unit (Hingna MIDC)",
  "Vidarbha Steel Rolling Mills (Butibori)",
  "Nagpur Cold Chain & Dairy (Wadi)",
  "Kalmeshwar TexFab Pvt Ltd (Kalmeshwar MIDC)",
];

export function EngineerTab({
  inventory,
  requests,
  onRefresh,
  onOpenGatePass,
}: EngineerTabProps) {
  const [requesterFactory, setRequesterFactory] = useState(FACTORIES[0]);
  const [queryText, setQueryText] = useState("");
  const [urgency, setUrgency] = useState<"CRITICAL" | "HIGH" | "NORMAL">("CRITICAL");
  const [qtyInput, setQtyInput] = useState("1");
  const requestedQty = Math.max(1, Math.min(100, Number.parseInt(qtyInput, 10) || 1));
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [dealerName, setDealerName] = useState("Nagpur Bearings & Hardware (CA Road)");
  const [unitPriceInput, setUnitPriceInput] = useState("1800");
  const [voucherBusy, setVoucherBusy] = useState(false);
  const [voucherFeedback, setVoucherFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const unitPriceInr = Math.max(0, Number.parseInt(unitPriceInput, 10) || 0);
  const voucherTotalInr = unitPriceInr * requestedQty;
  const underImprestCap = urgency === "CRITICAL" && voucherTotalInr > 0 && voucherTotalInr <= 10000;

  async function handleIssueVoucher() {
    setVoucherBusy(true);
    setVoucherFeedback(null);
    try {
      const res = await createEmergencyVoucher({
        requester_factory: requesterFactory,
        query_text: queryText.trim() || "Emergency Dealer-Direct Spare Part",
        dealer_name: dealerName.trim() || "Nagpur Bearings & Hardware (CA Road)",
        urgency,
        requested_qty: requestedQty,
        unit_price_inr: Math.max(1, unitPriceInr),
      });
      await onRefresh();
      setVoucherFeedback({
        type: "ok",
        text: `Auto-approved ${res.sos.gate_pass?.pass_id} for ₹${voucherTotalInr.toLocaleString("en-IN")} (Petty-Cash / UPI). Post-facto PO due in 48 hrs.`,
      });
      onOpenGatePass({ ...res.sos, item: res.item });
    } catch (err) {
      setVoucherFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Voucher blocked by imprest policy",
      });
    } finally {
      setVoucherBusy(false);
    }
  }

  async function runSearch(textToSearch: string) {
    const trimmed = textToSearch.trim();
    if (!trimmed) return;
    setSearching(true);
    setFeedback(null);
    try {
      const found = await matchParts(trimmed);
      setMatches(found);
      setHasSearched(true);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to search nearby dead-stock",
      });
    } finally {
      setSearching(false);
    }
  }

  async function handleSampleClick(sample: (typeof SAMPLE_BREAKDOWNS)[number]) {
    setQueryText(sample.query);
    setUrgency(sample.urgency);
    await runSearch(sample.query);
  }

  async function handleSendSOS(item: MatchItem) {
    setSendingId(item.id);
    setFeedback(null);
    try {
      const res = await createSOS({
        requester_factory: requesterFactory,
        query_text: queryText.trim() || item.normalized_name,
        urgency,
        requested_qty: requestedQty,
        matched_inventory_id: item.id,
      });
      await onRefresh();
      setFeedback({
        type: "ok",
        text: `SOS ${res.sos.sos_id} sent to ${item.supplier_name} (${item.distance_km} km away). Awaiting approval on /supplier-gatepass.`,
      });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Failed to send SOS request",
      });
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left 7 Columns: Search & Ranked Match Results */}
      <div className="space-y-6 lg:col-span-7">
        {/* SOS Input Console */}
        <section className="border border-slate-300 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
                Emergency Breakdown SOS Broadcast
              </h2>
            </div>
            <span className="font-mono text-[11px] font-medium text-slate-500">
              RAPIDFUZZ + PROXIMITY ENGINE
            </span>
          </div>

          <div className="space-y-4 p-5">
            {/* Sample Buttons */}
            <div>
              <p className="mb-2 font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Try Sample Breakdown (1-Click Judge Test)
              </p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_BREAKDOWNS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleSampleClick(sample)}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-amber-500 hover:bg-amber-50 focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(queryText);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="requester-factory"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Your Breakdown Plant
                  </label>
                  <select
                    id="requester-factory"
                    value={requesterFactory}
                    onChange={(e) => setRequesterFactory(e.target.value)}
                    className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  >
                    {FACTORIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sos-qty"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Needed Qty
                  </label>
                  <input
                    id="sos-qty"
                    type="number"
                    min={1}
                    max={100}
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    onBlur={() => setQtyInput(String(requestedQty))}
                    className="w-full border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="part-query"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Broken Part Number or Shop-Floor Description (typos supported)
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="part-query"
                      type="text"
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      placeholder='e.g. "6205 bearing", "siemens contactor 24v", "5hp motor"...'
                      className="w-full border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching || !queryText.trim()}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {searching ? "Matching..." : "Find Local Stock"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Urgency Selector */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-slate-700">Line Urgency:</span>
                {(["CRITICAL", "HIGH", "NORMAL"] as const).map((lvl) => {
                  const active = urgency === lvl;
                  const activeStyle =
                    lvl === "CRITICAL"
                      ? "border-red-600 bg-red-600 text-white"
                      : lvl === "HIGH"
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-slate-800 bg-slate-800 text-white";
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setUrgency(lvl)}
                      className={`cursor-pointer border px-3 py-1 font-mono text-xs font-semibold transition ${
                        active
                          ? activeStyle
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </form>

            {feedback && (
              <div
                className={`border px-4 py-3 text-sm ${
                  feedback.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </section>

        {/* Ranked Match Results */}
        <section className="border border-slate-300 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
            <h3 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              Ranked Local Dead-Stock Matches
            </h3>
            <span className="font-mono text-xs text-slate-600">
              {hasSearched ? `${matches.length} MATCH(ES) FOUND` : "READY TO QUERY"}
            </span>
          </div>

          {!hasSearched ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                Click any <strong>Try Sample Breakdown</strong> button above or type a messy
                part query like <code className="bg-slate-100 px-1.5 py-0.5 font-mono text-xs">6205 bearing</code> to scan Vidarbha MIDC dead-stock.
              </p>
            </div>
          ) : matches.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No matching dead-stock found above confidence threshold.
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Try fewer keywords, a partial part code (e.g. &ldquo;6205&rdquo; or &ldquo;V-belt&rdquo;), or ingest new records in Tab 2.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {matches.map((item, idx) => {
                // Keep displayed stock synced with live inventory after supplier approvals
                const liveItem = inventory.find((inv) => inv.id === item.id);
                const liveQty = liveItem ? liveItem.quantity : item.quantity;
                const stockOk = liveQty >= requestedQty;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                          #{idx + 1}
                        </span>
                        <span className="border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-blue-800 tabular-nums">
                          {item.match_score}% MATCH
                        </span>
                        <span className="inline-flex items-center gap-1 border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                          <MapPin className="h-3 w-3 text-slate-600" />
                          {item.distance_km} KM · ~{item.eta_minutes}m
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {item.part_number}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-slate-900">
                        {item.normalized_name}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                          <strong>Supplier:</strong> {item.supplier_name}
                        </span>
                        <span>
                          <strong>Hub:</strong> {item.location}
                        </span>
                        <span className="font-mono">
                          <strong>Stock:</strong>{" "}
                          <span
                            className={
                              stockOk ? "font-bold text-emerald-700" : "font-bold text-red-700"
                            }
                          >
                            {liveQty} pcs
                          </span>
                        </span>
                        <span className="font-mono">
                          <strong>Est. Cost:</strong> ₹{item.unit_value_inr.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <button
                        type="button"
                        disabled={!stockOk || sendingId === item.id}
                        onClick={() => handleSendSOS(item)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 sm:w-auto"
                      >
                        <Send className="h-4 w-4" />
                        {sendingId === item.id
                          ? "Sending..."
                          : stockOk
                          ? "Send SOS Ping"
                          : "Insufficient Qty"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Emergency Dealer Imprest Voucher (≤ ₹10,000 Auto-Approval) */}
        <section
          className={`border bg-white ${
            hasSearched && matches.length === 0 ? "border-amber-500 ring-1 ring-amber-400" : "border-slate-300"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-600" />
              <h3 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
                No Neighbor Stock? Emergency Dealer Voucher
              </h3>
            </div>
            <span className="border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
              CAP: ₹10,000 · POST-FACTO PO 48H
            </span>
          </div>

          <div className="space-y-3 p-5">
            <p className="text-xs text-slate-600">
              If no neighbor plant has the part and a dealer demands instant payment, a{" "}
              <strong>CRITICAL</strong> breakdown at or under <strong>₹10,000</strong> auto-issues a
              Petty-Cash / UPI voucher and logs a post-facto ERP PO due within 48 hours.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="dealer-name"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Local Dealer Name
                </label>
                <input
                  id="dealer-name"
                  type="text"
                  value={dealerName}
                  onChange={(e) => setDealerName(e.target.value)}
                  className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="dealer-unit-price"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Unit Price (₹)
                </label>
                <input
                  id="dealer-unit-price"
                  type="number"
                  min={1}
                  value={unitPriceInput}
                  onChange={(e) => setUnitPriceInput(e.target.value)}
                  className="w-full border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div className="font-mono text-xs text-slate-700">
                Total:{" "}
                <strong className={voucherTotalInr <= 10000 ? "text-emerald-700" : "text-red-700"}>
                  ₹{voucherTotalInr.toLocaleString("en-IN")}
                </strong>{" "}
                / ₹10,000 cap · Urgency: <strong>{urgency}</strong>
                {!underImprestCap && (
                  <span className="ml-2 font-bold text-red-700">(Will route to 48h PO)</span>
                )}
              </div>
              <button
                type="button"
                disabled={voucherBusy}
                onClick={handleIssueVoucher}
                className="inline-flex cursor-pointer items-center gap-2 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                {voucherBusy ? "Checking Policy..." : "Issue Auto-Approved Voucher"}
              </button>
            </div>

            {voucherFeedback && (
              <div
                className={`border px-4 py-2.5 text-xs font-medium ${
                  voucherFeedback.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                {voucherFeedback.text}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right 5 Columns: Active Requests Tracker */}
      <div className="lg:col-span-5">
        <section className="border border-slate-300 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
                Active SOS Dispatch Tracker
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
              {requests.length} TOTAL
            </span>
          </div>

          {requests.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                No SOS pings sent yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Match a part on the left and click <strong>Send SOS Ping</strong> to initiate the rescue workflow.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {requests.map((sos) => {
                const isRejected = sos.status === "REJECTED";
                const isAccepted =
                  sos.status === "ACCEPTED" ||
                  sos.status === "DISPATCHED" ||
                  sos.status === "AUTO_APPROVED_VOUCHER" ||
                  sos.status === "RECONCILED";
                return (
                  <div key={sos.sos_id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {sos.sos_id}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 font-mono text-[11px] font-bold ${
                            sos.urgency === "CRITICAL"
                              ? "bg-red-100 text-red-800"
                              : sos.urgency === "HIGH"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {sos.urgency}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[11px] font-bold ${
                            isRejected
                              ? "bg-red-100 text-red-800"
                              : isAccepted
                              ? "bg-emerald-100 text-emerald-800"
                              : "border border-amber-300 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {isAccepted && <CheckCircle2 className="h-3 w-3" />}
                          {sos.status}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {sos.item?.normalized_name || sos.query_text}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        From: <strong>{sos.item?.supplier_name || "MIDC Partner"}</strong> (
                        {sos.requested_qty} unit)
                      </p>
                    </div>

                    {sos.gate_pass ? (
                      <button
                        type="button"
                        onClick={() => onOpenGatePass(sos)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100"
                      >
                        <FileCheck2 className="h-4 w-4" />
                        Open Digital Gate-Pass ({sos.gate_pass.pass_id})
                      </button>
                    ) : isRejected ? (
                      <p className="font-mono text-[11px] text-red-700">
                        Rejected by supplier — reserved stock released.
                      </p>
                    ) : (
                      <p className="font-mono text-[11px] text-slate-500">
                        Awaiting supplier clearance...
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
