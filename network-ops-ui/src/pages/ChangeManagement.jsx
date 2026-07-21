import React, { useState } from "react";
import { CHANGES } from "../data/mockData.js";

const TYPE_STYLE = { CRITICAL: "badge-critical", NORMAL: "badge-warning", STANDARD: "badge-info" };
const STATUS_STYLE = { Completed: "text-emerald-400", Pending: "text-yellow-400", Failed: "text-red-400" };

export default function ChangeManagement() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const filtered = CHANGES.filter(c =>
    (filter === "ALL" || c.type === filter) &&
    (c.description.toLowerCase().includes(search.toLowerCase()) || c.id.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Change Management</h1>
        <p className="text-xs text-gray-500 mt-1">Configuration edits · Infrastructure migrations · Gateway provisions</p>
      </div>

      {/* Highlighted change */}
      <div className="panel p-4 border-l-4 border-red-500 bg-red-500/5">
        <div className="flex items-center gap-2 mb-1">
          <span className="badge-critical">CRITICAL CHANGE</span>
          <span className="text-xs text-gray-500">CHG-1190 · 2026-07-20 22:15 UTC</span>
        </div>
        <p className="text-sm text-yellow-300 font-medium">Migration of AT&T APN traffic to Distributed Edge (DE) topology via Gateway 4 deployment.</p>
        <p className="text-xs text-gray-400 mt-1">Author: Keyur · Impact: High · Status: <span className="text-emerald-400">Completed</span></p>
        <p className="text-xs text-red-400 mt-1">⚠ Correlated with INC-0042 — elevated DB load post-migration exposed missing index</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search changes..."
          className="bg-[#1c2333] border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500 w-64"
        />
        {["ALL", "CRITICAL", "NORMAL", "STANDARD"].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}>
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-gray-800 text-gray-500 uppercase tracking-widest text-[10px]">
              <th className="text-left p-3">ID</th>
              <th className="text-left p-3">Timestamp</th>
              <th className="text-left p-3">Type</th>
              <th className="text-left p-3 max-w-sm">Description</th>
              <th className="text-left p-3">Author</th>
              <th className="text-left p-3">Impact</th>
              <th className="text-left p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c, i) => (
              <tr key={c.id} className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${c.id === "CHG-1190" ? "bg-red-500/5" : ""}`}>
                <td className="p-3 text-blue-400 font-bold">{c.id}</td>
                <td className="p-3 text-gray-400 tabular-nums whitespace-nowrap">{c.ts}</td>
                <td className="p-3"><span className={TYPE_STYLE[c.type] ?? "badge-info"}>{c.type}</span></td>
                <td className="p-3 text-gray-300 max-w-sm">{c.description}</td>
                <td className="p-3 text-gray-400">@{c.author.toLowerCase()}</td>
                <td className="p-3 text-gray-400">{c.impact}</td>
                <td className={`p-3 font-medium ${STATUS_STYLE[c.status]}`}>{c.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="p-8 text-center text-gray-600 text-sm">No changes match the current filter.</div>}
      </div>
    </div>
  );
}
