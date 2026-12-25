"use client";

import { ArrowRight, Database, FileSpreadsheet, Sparkles } from "lucide-react";
import { useState } from "react";
import { normalizeInventory } from "@/lib/api";
import type { InventoryItem, NormalizedRecord } from "@/lib/types";

interface NormalizerTabProps {
  inventory: InventoryItem[];
  onRefresh: () => Promise<void>;
}

const DEFAULT_MESSY_ROWS = `SKF 6208-2RS deep grv ball brg old stock 4pcs
siemens 3rt2024 contactor 24v dc 2nos
fenner b-62 vbelt rubber 6pcs
omron e2e-x10me1 proximity sensor 12mm 5nos`;

export function NormalizerTab({ inventory, onRefresh }: NormalizerTabProps) {
  const [rawText, setRawText] = useState(DEFAULT_MESSY_ROWS);
  const [supplierName, setSupplierName] = useState("Vidarbha Precision Works");
  const [location, setLocation] = useState("Hingna MIDC, Plot C-14");
  const [distanceInput, setDistanceInput] = useState("4.2");
  const [results, setResults] = useState<NormalizedRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");

  async function handleNormalize(e: React.FormEvent) {
    e.preventDefault();
    if (!rawText.trim()) return;
    setLoading(true);
    setError(null);
    const parsedDistance = Math.min(200, Math.max(0.1, Number.parseFloat(distanceInput) || 4.2));
    try {
      const normalized = await normalizeInventory({
        raw_text: rawText,
        supplier_name: supplierName,
        location,
        distance_km: parsedDistance,
      });
      setResults(normalized);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Normalization failed");
    } finally {
      setLoading(false);
    }
  }

  const filteredInventory = inventory.filter((it) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      it.part_number.toLowerCase().includes(q) ||
      it.brand.toLowerCase().includes(q) ||
      it.normalized_name.toLowerCase().includes(q) ||
      it.supplier_name.toLowerCase().includes(q) ||
      it.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Top Pipeline: Messy Input vs Clean Structured Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Raw Input Panel */}
        <section className="border border-slate-300 bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-blue-700" />
              <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
                Messy Excel / Store Register Input
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-500">GROQ + REGEX</span>
          </div>

          <form onSubmit={handleNormalize} className="space-y-4 p-5">
            <div>
              <label
                htmlFor="raw-inventory"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Paste unstandardized spare-part rows (one per line)
              </label>
              <textarea
                id="raw-inventory"
                rows={5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                className="w-full border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="supplier-plant"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Supplier Plant
                </label>
                <input
                  id="supplier-plant"
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="supplier-dist"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Distance (km)
                </label>
                <input
                  id="supplier-dist"
                  type="number"
                  step="0.1"
                  min={0.5}
                  value={distanceInput}
                  onChange={(e) => setDistanceInput(e.target.value)}
                  onBlur={() =>
                    setDistanceInput(
                      String(Math.min(200, Math.max(0.1, Number.parseFloat(distanceInput) || 4.2)))
                    )
                  }
                  className="w-full border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="supplier-loc"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                MIDC / Industrial Plot
              </label>
              <input
                id="supplier-loc"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-700 focus:outline-none"
              />
            </div>

            {error && (
              <p className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !rawText.trim()}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              {loading ? "Normalizing & Indexing..." : "Normalize & Add to Exchange"}
            </button>
          </form>
        </section>

        {/* Before vs After Table */}
        <section className="border border-slate-300 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5">
            <h2 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              Before vs. After Normalization Pipeline
            </h2>
            <span className="font-mono text-xs font-semibold text-emerald-700">
              {results.length > 0 ? `${results.length} RECORD(S) INDEXED` : "LIVE DEMO READY"}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                Click <strong>Normalize &amp; Add to Exchange</strong> on the left to watch messy
                shop-floor entries convert into standardized, searchable spare-part records.
              </p>
              <p className="mt-2 font-mono text-xs text-slate-500">
                &ldquo;SKF 6208-2RS deep grv ball brg 4pcs&rdquo;{" "}
                <ArrowRight className="inline h-3 w-3" /> Part: 6208-2RS | Brand: SKF | Qty: 4
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-600 uppercase">
                    <th className="px-4 py-2.5">Raw Input (Before)</th>
                    <th className="px-4 py-2.5">Part Code</th>
                    <th className="px-4 py-2.5">Brand / Category</th>
                    <th className="px-4 py-2.5">Standardized Output (After)</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {results.map((r, i) => (
                    <tr key={r.id || i} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                        {r.raw_entry}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-blue-800">
                        {r.part_number}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-900">{r.brand}</span>
                        <span className="block text-[11px] text-slate-500">{r.category}</span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {r.normalized_name}
                        <span className="mt-0.5 block font-mono text-[10px] text-emerald-700 uppercase">
                          [{r.engine}]
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-slate-900">
                        {r.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Bottom: Full Pre-Seeded + Live Vidarbha Dead-Stock Catalog */}
      <section className="border border-slate-300 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
              Live Vidarbha Dead-Stock Exchange Catalog ({filteredInventory.length} Items)
            </h3>
          </div>
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter by part code, brand, or MIDC hub..."
            className="w-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 focus:border-blue-700 focus:outline-none sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-600 uppercase">
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Part Code</th>
                <th className="px-4 py-2.5">Normalized Name</th>
                <th className="px-4 py-2.5">Supplier &amp; MIDC Location</th>
                <th className="px-4 py-2.5 text-right">Dist.</th>
                <th className="px-4 py-2.5 text-right">Stock</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredInventory.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">{it.id}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-slate-900">
                    {it.part_number}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-semibold text-slate-900">{it.normalized_name}</span>
                    <span className="block font-mono text-[11px] text-slate-500">
                      {it.brand} · {it.category}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-medium text-slate-800">{it.supplier_name}</span>
                    <span className="block text-[11px] text-slate-500">{it.location}</span>
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                    {it.distance_km} km
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-slate-900">
                    {it.quantity}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-block px-2 py-0.5 font-mono text-[10px] font-bold ${
                        it.quantity > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {it.quantity > 0 ? "AVAILABLE" : "OUT_OF_STOCK"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
