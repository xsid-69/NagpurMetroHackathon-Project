"use client";

import { CheckCircle2, Download, Printer, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { API_BASE, getGatePassPdfUrl } from "@/lib/api";
import type { SOSRequest } from "@/lib/types";

interface GatePassModalProps {
  sos: SOSRequest | null;
  onClose: () => void;
}

export function GatePassModal({ sos, onClose }: GatePassModalProps) {
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!sos) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sos, onClose]);

  if (!sos || !sos.gate_pass) return null;

  const gp = sos.gate_pass;
  const item = sos.item;
  const isVoucher = gp.voucher_type === "IMPREST_UPI";

  async function handleDownloadPdf() {
    if (!sos || !sos.gate_pass) return;
    setDownloading(true);
    try {
      let res = await fetch(getGatePassPdfUrl(sos.sos_id));
      // Fallback to stateless PDF endpoint if serverless container rotated since approval
      if (res.status === 404 && item) {
        res = await fetch(`${API_BASE}/api/gate-pass/pdf`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sos, item }),
        });
      }
      if (!res.ok) throw new Error("Failed to generate PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sos.gate_pass.pass_id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-pass-title"
    >
      <div className="w-full max-w-2xl border border-slate-300 bg-white shadow-2xl">
        {/* Top Industrial Header */}
        <div className="flex items-start justify-between border-b border-slate-800 bg-slate-900 px-6 py-5 text-white">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
              Junction 2027 // Vidarbha Emergency Spare-Part Clearance
            </p>
            <h2 id="gate-pass-title" className="mt-1 text-xl font-bold tracking-tight">
              {isVoucher ? "Emergency Imprest Voucher" : "Official Digital Gate-Pass"}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-mono text-sm font-bold text-emerald-300">
              {gp.pass_id}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Gate-Pass"
              className="no-print cursor-pointer border border-slate-700 p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clearance Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50 px-6 py-3 text-emerald-900">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>STATUS: {sos.status} FOR RUNNER PICKUP</span>
          </div>
          <span className="font-mono text-xs font-medium text-emerald-800">
            SOS REF: {sos.sos_id} · URGENCY: {sos.urgency}
          </span>
        </div>

        {/* Structured Dispatch Grid */}
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="space-y-4 p-6">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Issuing Supplier Plant
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {item?.supplier_name || "Verified MIDC Supplier"}
              </p>
              <p className="text-xs text-slate-600">{gp.pickup_location}</p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Receiving Factory (Requester)
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {sos.requester_factory}
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Authorized Dispatch Terms
              </p>
              <p className="mt-1 inline-block border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                {gp.terms}
              </p>
            </div>
          </div>

          <div className="space-y-4 p-6">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Authorized Spare Part
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {item?.normalized_name || sos.query_text}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-700">
                PART NO: {item?.part_number || "VERIFIED"} · BRAND: {item?.brand || "OEM"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 border border-slate-200 bg-slate-50 p-3">
              <div>
                <p className="font-mono text-[10px] font-semibold text-slate-500 uppercase">
                  Authorized Qty
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {gp.authorized_qty} UNIT(S)
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] font-semibold text-slate-500 uppercase">
                  {isVoucher ? "Imprest Total" : "Distance"}
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {isVoucher
                    ? `₹${(gp.total_inr ?? 0).toLocaleString("en-IN")}`
                    : item
                    ? `${item.distance_km} KM`
                    : "LOCAL"}
                </p>
              </div>
            </div>
            {isVoucher && (
              <div className="border border-amber-300 bg-amber-50 px-3 py-2 font-mono text-[11px] font-semibold text-amber-900">
                ERP: {gp.erp_status || "POST_FACTO_PO_DUE_48H"} · CAP: ₹
                {(gp.cap_inr ?? 10000).toLocaleString("en-IN")}
              </div>
            )}
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Issued Timestamp (UTC)
              </p>
              <p className="mt-1 font-mono text-xs text-slate-700">{gp.issued_at}</p>
            </div>
          </div>
        </div>

        {/* Security Guard Verification Strip */}
        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-start gap-2.5 text-xs text-slate-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
            <p>
              Security gate clearance verified by <strong>SparePulse Exchange</strong>. Show Pass ID{" "}
              <span className="font-mono font-bold text-slate-950">{gp.pass_id}</span> at the
              issuing factory security cabin for immediate material release.
            </p>
          </div>
        </div>

        {/* Action Footer */}
        <div className="no-print flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-2 border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-700"
          >
            <Printer className="h-4 w-4" />
            Print Slip
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="inline-flex cursor-pointer items-center gap-2 bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloading ? "Generating PDF..." : "Download Official PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
