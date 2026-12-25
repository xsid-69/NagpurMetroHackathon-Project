"use client";

import { CheckCircle2, FileCheck2, PackageCheck, ShieldAlert, Truck, XCircle } from "lucide-react";
import { useState } from "react";
import { acceptSOS, dispatchSOS, reconcileVoucher, rejectSOS } from "@/lib/api";
import type { SOSRequest } from "@/lib/types";

interface SupplierTabProps {
  requests: SOSRequest[];
  onRefresh: () => Promise<void>;
  onOpenGatePass: (sos: SOSRequest) => void;
}

const TERMS_OPTIONS = [
  "Emergency Loan / 48-Hr Replacement",
  "Direct Emergency Sale @ Cost",
  "MIDC Mutual Aid Inventory Swap",
];

export function SupplierTab({
  requests,
  onRefresh,
  onOpenGatePass,
}: SupplierTabProps) {
  const [termsMap, setTermsMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingList = requests.filter((r) => r.status === "PENDING");
  const processedList = requests.filter((r) => r.status !== "PENDING");

  async function handleAccept(sos: SOSRequest) {
    setBusyId(sos.sos_id);
    setError(null);
    try {
      const terms = termsMap[sos.sos_id] || TERMS_OPTIONS[0];
      const res = await acceptSOS(sos.sos_id, terms);
      await onRefresh();
      onOpenGatePass({ ...res.sos, item: res.item });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve SOS");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(sosId: string) {
    setBusyId(sosId);
    setError(null);
    try {
      await rejectSOS(sosId);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject SOS");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDispatch(sosId: string) {
    setBusyId(sosId);
    setError(null);
    try {
      await dispatchSOS(sosId);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to mark dispatched");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReconcile(sosId: string) {
    setBusyId(sosId);
    setError(null);
    try {
      await reconcileVoucher(sosId);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reconcile ERP PO");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Pending SOS Pings */}
      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs shadow-slate-900/[0.03]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Pending requests ({pendingList.length})
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Pending → Accepted → Dispatched
          </span>
        </div>

        {pendingList.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              All caught up — no pending requests.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              New emergency SOS pings will appear here as soon as an engineer submits one.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingList.map((sos) => {
              const availableQty = sos.item?.quantity ?? 0;
              const qtyValid = availableQty >= sos.requested_qty;
              return (
                <div
                  key={sos.sos_id}
                  className="flex flex-col justify-between gap-5 p-5 transition-colors duration-150 hover:bg-slate-50/60 lg:flex-row lg:items-center"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">
                        {sos.sos_id}
                      </span>
                      <span
                        className={`px-2 py-0.5 font-mono text-[11px] font-bold ${
                          sos.urgency === "CRITICAL"
                            ? "bg-red-600 text-white"
                            : "bg-amber-500 text-white"
                        }`}
                      >
                        {sos.urgency}
                      </span>
                      <span className="font-mono text-xs text-slate-600">
                        Requester: <strong>{sos.requester_factory}</strong>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">
                      {sos.item?.normalized_name || sos.query_text}
                    </h3>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-slate-700">
                      <span>
                        Part Code: <strong>{sos.item?.part_number || "N/A"}</strong>
                      </span>
                      <span>
                        Issuing Plant: <strong>{sos.item?.supplier_name || "MIDC Plant"}</strong>
                      </span>
                      <span>
                        Requested: <strong>{sos.requested_qty}</strong> / Available:{" "}
                        <strong className={qtyValid ? "text-emerald-700" : "text-red-700"}>
                          {availableQty}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      aria-label={`Dispatch terms for ${sos.sos_id}`}
                      value={termsMap[sos.sos_id] || TERMS_OPTIONS[0]}
                      onChange={(e) =>
                        setTermsMap((prev) => ({ ...prev, [sos.sos_id]: e.target.value }))
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 focus:border-slate-900 focus:outline-none"
                    >
                      {TERMS_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={busyId === sos.sos_id}
                      onClick={() => handleReject(sos.sos_id)}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700 transition-all duration-200 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>

                    <button
                      type="button"
                      disabled={!qtyValid || busyId === sos.sos_id}
                      onClick={() => handleAccept(sos)}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <PackageCheck className="h-4 w-4" />
                      {busyId === sos.sos_id
                        ? "Issuing pass..."
                        : "Approve & issue pass"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Issued Digital Gate-Passes */}
      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs shadow-slate-900/[0.03]">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-semibold tracking-tight text-slate-900">
              Issued passes &amp; vouchers ({processedList.length})
            </h2>
          </div>
        </div>

        {processedList.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Approved gate passes will appear here with printable PDF export.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {processedList.map((sos) => (
              <div
                key={sos.sos_id}
                className="flex flex-col justify-between gap-4 p-5 transition-colors duration-150 hover:bg-slate-50/60 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {sos.gate_pass?.pass_id && (
                      <span className="border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900">
                        {sos.gate_pass.pass_id}
                      </span>
                    )}
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {sos.sos_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 font-mono text-[11px] font-bold ${
                        sos.status === "REJECTED"
                          ? "bg-red-100 text-red-800"
                          : sos.status === "DISPATCHED"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {sos.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {sos.item?.normalized_name || sos.query_text}
                  </p>
                  <p className="text-xs text-slate-600">
                    To: <strong>{sos.requester_factory}</strong> · Qty:{" "}
                    <span className="font-mono font-semibold">{sos.requested_qty}</span>
                    {sos.gate_pass?.terms ? ` · Terms: ${sos.gate_pass.terms}` : " · Declined — stock released"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sos.status === "ACCEPTED" && (
                    <button
                      type="button"
                      disabled={busyId === sos.sos_id}
                      onClick={() => handleDispatch(sos.sos_id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 transition-all duration-200 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-blue-700 active:scale-[0.98]"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Mark dispatched
                    </button>
                  )}
                  {sos.status === "AUTO_APPROVED_VOUCHER" && (
                    <button
                      type="button"
                      disabled={busyId === sos.sos_id}
                      onClick={() => handleReconcile(sos.sos_id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition-all duration-200 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-700 active:scale-[0.98]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reconcile PO
                    </button>
                  )}
                  {sos.gate_pass && (
                    <button
                      type="button"
                      onClick={() => onOpenGatePass(sos)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-slate-900 active:scale-[0.98]"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      {sos.gate_pass.voucher_type === "IMPREST_UPI"
                        ? "View voucher"
                        : "View gate pass"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
