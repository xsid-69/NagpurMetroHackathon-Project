"use client";

import {
  Activity,
  Factory,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { EngineerTab } from "@/components/EngineerTab";
import { GatePassModal } from "@/components/GatePassModal";
import { NormalizerTab } from "@/components/NormalizerTab";
import { SupplierTab } from "@/components/SupplierTab";
import { API_BASE, checkHealth, fetchInventory, fetchSOSList } from "@/lib/api";
import type { DashboardKPIs, InventoryItem, SOSRequest } from "@/lib/types";

type RoleTab = "engineer" | "normalizer" | "supplier";

const EMPTY_KPIS: DashboardKPIs = {
  total_parts_listed: 0,
  dead_stock_pool_inr: 0,
  dead_stock_unlocked_inr: 0,
  downtime_saved_hours: 0,
  pending_sos: 0,
  approved_passes: 0,
};

export default function SparePulseConsole() {
  const [activeTab, setActiveTab] = useState<RoleTab>("engineer");
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<SOSRequest[]>([]);
  const [kpis, setKpis] = useState<DashboardKPIs>(EMPTY_KPIS);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedGatePass, setSelectedGatePass] = useState<SOSRequest | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const ok = await checkHealth();
      setApiOnline(ok);
      if (!ok) return;
      const [invData, sosData] = await Promise.all([fetchInventory(), fetchSOSList()]);
      setInventory(invData);
      setRequests(sosData.requests);
      setKpis(sosData.kpis);
    } catch {
      setApiOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#0F172A]">
      {/* Persistent Top Navigation & Role Switcher */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:px-6">
          {/* Brand Identity */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center bg-slate-900 font-mono text-sm font-black text-amber-400">
                SP
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-extrabold tracking-tight text-slate-950">
                    SPAREPULSE
                  </h1>
                  <span className="border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    VIDARBHA MIDC
                  </span>
                </div>
                <p className="font-mono text-[10px] whitespace-nowrap text-slate-600">
                  JUNCTION 2027 · PROBLEM 2
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 lg:hidden">
              <span
                className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-2 py-1 font-mono text-[10px] font-bold ${
                  apiOnline
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-amber-300 bg-amber-50 text-amber-900"
                }`}
              >
                <Activity className="h-3 w-3" />
                {apiOnline ? "API LIVE" : "WAKING"}
              </span>
            </div>
          </div>

          {/* 3-Tab Role Switcher (Zero Login Wall) */}
          <nav
            aria-label="Console Role Switcher"
            className="grid grid-cols-3 border border-slate-300 bg-slate-100 p-0.5 lg:flex lg:items-center"
          >
            <button
              type="button"
              onClick={() => setActiveTab("engineer")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 px-2 py-2 text-xs font-bold transition sm:gap-2 sm:px-3.5 sm:whitespace-nowrap ${
                activeTab === "engineer"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-white hover:text-slate-950"
              }`}
            >
              <Wrench className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">SOS</span>
              <span className="hidden sm:inline">01 // Engineer SOS</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("normalizer")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 px-2 py-2 text-xs font-bold transition sm:gap-2 sm:px-3.5 sm:whitespace-nowrap ${
                activeTab === "normalizer"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-white hover:text-slate-950"
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Clean</span>
              <span className="hidden sm:inline">02 // Data Normalizer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("supplier")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 px-2 py-2 text-xs font-bold transition sm:gap-2 sm:px-3.5 sm:whitespace-nowrap ${
                activeTab === "supplier"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-white hover:text-slate-950"
              }`}
            >
              <Factory className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Pass</span>
              <span className="hidden sm:inline">03 // Supplier Gate-Pass</span>
              {kpis.pending_sos > 0 && (
                <span className="bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-black text-slate-950 tabular-nums">
                  {kpis.pending_sos}
                </span>
              )}
            </button>
          </nav>

          {/* Desktop Live API Status & Refresh */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
                apiOnline
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : apiOnline === false
                  ? "border-red-300 bg-red-50 text-red-800"
                  : "border-slate-300 bg-slate-50 text-slate-700"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {apiOnline
                ? "FASTAPI LIVE"
                : apiOnline === false
                ? "BACKEND OFFLINE"
                : "CONNECTING..."}
            </span>
            <button
              type="button"
              onClick={refreshData}
              title="Refresh live inventory and SOS queue"
              className="inline-flex cursor-pointer items-center gap-1 border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              SYNC
            </button>
          </div>
        </div>
      </header>

      <main className="no-print mx-auto max-w-7xl space-y-6 px-4 py-6 lg:px-6">
        {/* Backend Offline / Cold Start Alert */}
        {apiOnline === false && (
          <div className="flex flex-wrap items-center justify-between gap-3 border border-amber-400 bg-amber-50 px-5 py-3.5 text-sm text-amber-950">
            <div>
              <strong>FastAPI Backend not responding at {API_BASE}.</strong> Start the backend
              with <code className="bg-amber-100 px-1.5 py-0.5 font-mono text-xs">uvicorn main:app --port 8000</code> (or wait ~30s if waking Render free tier).
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="cursor-pointer border border-amber-700 bg-white px-3 py-1.5 font-mono text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              RETRY CONNECTION
            </button>
          </div>
        )}

        {/* Om's Structural 4-Cell KPI Telemetry Strip */}
        <section
          aria-label="Exchange Operational Telemetry"
          className="grid grid-cols-2 divide-x divide-y divide-slate-300 border border-slate-300 bg-white lg:grid-cols-4 lg:divide-y-0"
        >
          <div className="p-4">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Vidarbha Dead-Stock Pool
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-950">
              ₹{kpis.dead_stock_pool_inr.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {loading ? "Loading..." : `${kpis.total_parts_listed} verified MIDC SKU listings`}
            </p>
          </div>

          <div className="p-4">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Dead-Stock Unlocked
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700">
              ₹{kpis.dead_stock_unlocked_inr.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {kpis.approved_passes} Gate-Pass(es) issued
            </p>
          </div>

          <div className="p-4">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Est. Downtime Saved
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-blue-700">
              {kpis.downtime_saved_hours} HRS
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              vs. 18–72 hr dealer procurement
            </p>
          </div>

          <div className="p-4">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Live SOS Queue
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-600">
              {kpis.pending_sos} PENDING
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              Hingna · Butibori · Wadi · Kalmeshwar
            </p>
          </div>
        </section>

        {/* Active Role Screen */}
        {activeTab === "engineer" && (
          <EngineerTab
            inventory={inventory}
            requests={requests}
            onRefresh={refreshData}
            onOpenGatePass={(sos) => setSelectedGatePass(sos)}
          />
        )}

        {activeTab === "normalizer" && (
          <NormalizerTab inventory={inventory} onRefresh={refreshData} />
        )}

        {activeTab === "supplier" && (
          <SupplierTab
            requests={requests}
            onRefresh={refreshData}
            onOpenGatePass={(sos) => setSelectedGatePass(sos)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-2 border-t border-slate-300 px-4 py-5 text-xs text-slate-600 lg:px-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-slate-700" />
          <span>
            <strong>SparePulse</strong> — Built for Junction 2027 (Advantage Vidarbha) by{" "}
            <strong>Team PIXEL PIRATES</strong> (Siddhant Wankhade · Sanket Timande · Om Taskar)
          </span>
        </div>
        <span className="font-mono text-[11px]">
          Next.js App Router + FastAPI + rapidfuzz + SQLite + ReportLab
        </span>
      </footer>

      {/* Printable Official Digital Gate-Pass Modal */}
      <GatePassModal
        sos={selectedGatePass}
        onClose={() => setSelectedGatePass(null)}
      />
    </div>
  );
}
