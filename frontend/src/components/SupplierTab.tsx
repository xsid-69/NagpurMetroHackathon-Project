"use client";

import { CheckCircle2, FileCheck2, PackageCheck, ShieldAlert, Truck } from "lucide-react";
import { useState } from "react";
import { acceptSOS, dispatchSOS } from "@/lib/api";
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

  return (
    <div className="space-y-6">
      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Pending SOS Pings */}
      <section className="border border-slate-300 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              Incoming Emergency SOS Pings ({pendingList.length} Pending)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            APPROVAL WORKFLOW: PENDING → ACCEPTED → DISPATCHED
          </span>
        </div>

        {pendingList.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No pending SOS pings in queue.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Switch to <strong>01 // Engineer SOS</strong>, click a sample breakdown, and send an
              SOS ping to test supplier approval and Gate-Pass generation.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingList.map((sos) => {
              const availableQty = sos.item?.quantity ?? 0;
              const qtyValid = availableQty >= sos.requested_qty;
              return (
                <div
                  key={sos.sos_id}
                  className="flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center"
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
                      className="border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-700 focus:outline-none"
                    >
                      {TERMS_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={!qtyValid || busyId === sos.sos_id}
                      onClick={() => handleAccept(sos)}
                      className="inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      <PackageCheck className="h-4 w-4" />
                      {busyId === sos.sos_id
                        ? "Issuing Pass..."
                        : "Approve & Issue Gate-Pass"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Issued Digital Gate-Passes */}
      <section className="border border-slate-300 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              Issued Digital Gate-Passes ({processedList.length})
            </h2>
          </div>
        </div>

        {processedList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Approved Gate-Passes will appear here with security verification and PDF export.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {processedList.map((sos) => (
              <div
                key={sos.sos_id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900">
                      {sos.gate_pass?.pass_id}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {sos.sos_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 font-mono text-[11px] font-bold ${
                        sos.status === "DISPATCHED"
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
                    <span className="font-mono font-semibold">{sos.requested_qty}</span> · Terms:{" "}
                    {sos.gate_pass?.terms}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sos.status === "ACCEPTED" && (
                    <button
                      type="button"
                      disabled={busyId === sos.sos_id}
                      onClick={() => handleDispatch(sos.sos_id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 border border-blue-700 bg-white px-3 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-50"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Mark Dispatched
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenGatePass(sos)}
                    className="inline-flex cursor-pointer items-center gap-1.5 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    <FileCheck2 className="h-3.5 w-3.5" />
                    View / Print Gate-Pass
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
