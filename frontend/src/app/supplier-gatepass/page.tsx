"use client";

import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { GatePassModal } from "@/components/GatePassModal";
import { SupplierTab } from "@/components/SupplierTab";
import { API_BASE, checkHealth, fetchSOSList } from "@/lib/api";
import type { SOSRequest } from "@/lib/types";

export default function SupplierGatePassPage() {
  const [requests, setRequests] = useState<SOSRequest[]>([]);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedGatePass, setSelectedGatePass] = useState<SOSRequest | null>(null);

  const refreshData = useCallback(async (manual = false) => {
    if (manual) setSyncing(true);
    try {
      const ok = await checkHealth();
      setApiOnline(ok);
      if (!ok) return;
      const sosData = await fetchSOSList();
      setRequests(sosData.requests);
    } catch {
      setApiOnline(false);
    } finally {
      setLoading(false);
      if (manual) setSyncing(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    const timer = setInterval(() => {
      if (!document.hidden) refreshData(false);
    }, 3000);
    const onVisible = () => {
      if (!document.hidden) refreshData(false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshData]);

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;
  const issuedCount = requests.filter(
    (r) => r.status !== "PENDING" && r.status !== "REJECTED"
  ).length;

  return (
    <div className="min-h-dvh bg-[#F5F6F8] text-slate-900">
      {/* Standalone Supplier Header — no link back to main console */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold tracking-wider text-amber-400 shadow-sm shadow-slate-900/15">
              SP
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-slate-950">
                Supplier gate-pass desk
              </h1>
              <p className="text-xs text-slate-500">
                Approve emergency requests &amp; release gate passes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                apiOnline
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : apiOnline === false
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiOnline
                    ? "animate-pulse bg-emerald-500"
                    : apiOnline === false
                    ? "bg-red-500"
                    : "bg-slate-400"
                }`}
              />
              {apiOnline ? "Live" : apiOnline === false ? "Offline" : "Connecting"}
            </span>
            <button
              type="button"
              onClick={() => refreshData(true)}
              disabled={syncing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-slate-900 active:scale-[0.98] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              Sync
            </button>
          </div>
        </div>
      </header>

      <main className="no-print animate-fade-up mx-auto max-w-4xl space-y-6 px-5 py-7">
        {apiOnline === false && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Backend offline at <code className="font-mono text-xs">{API_BASE}</code>. Start
            FastAPI on port 8000 and click Sync.
          </div>
        )}

        {/* Calm 2-stat overview */}
        <section
          aria-label="Supplier queue summary"
          className="grid grid-cols-2 gap-4"
        >
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs shadow-slate-900/[0.03] transition-shadow duration-200 hover:shadow-sm">
            <p className="text-xs font-medium text-slate-500">Waiting approval</p>
            {loading ? (
              <div className="mt-2 h-8 w-12 animate-pulse rounded-md bg-slate-200" />
            ) : (
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums tracking-tight text-amber-600">
                {pendingCount}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs shadow-slate-900/[0.03] transition-shadow duration-200 hover:shadow-sm">
            <p className="text-xs font-medium text-slate-500">Issued passes &amp; vouchers</p>
            {loading ? (
              <div className="mt-2 h-8 w-12 animate-pulse rounded-md bg-slate-200" />
            ) : (
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums tracking-tight text-emerald-700">
                {issuedCount}
              </p>
            )}
          </div>
        </section>

        {loading ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-6">
            <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
            <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 w-full animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : (
          <SupplierTab
            requests={requests}
            onRefresh={refreshData}
            onOpenGatePass={(sos) => setSelectedGatePass(sos)}
          />
        )}
      </main>

      <GatePassModal
        sos={selectedGatePass}
        onClose={() => setSelectedGatePass(null)}
      />
    </div>
  );
}
