import React, { useState } from "react";

const PILLARS = [
  {
    id: 1,
    color: "border-red-500",
    badge: "badge-critical",
    label: "Root Cause Pillar 1 — Missing Index",
    detail: "A missing index required by a database validation trigger designed to block duplicate internal identity IPs. The highly inefficient full-table scan join was triggered when traffic volumes passed the threshold post-CHG-1190, blocking all RADIUS orchestration response paths and causing cascading accounting start delays.",
    fix: "Index created on internal_identity_ip column of identity_validation table. Confirmed via EXPLAIN ANALYZE — lookup time dropped from 840ms to 0.3ms.",
  },
  {
    id: 2,
    color: "border-orange-500",
    badge: "badge-warning",
    label: "Root Cause Pillar 2 — Update Lock Contention",
    detail: "A new session ID sequence number assignment query performed poorly under production workloads, acquiring an update lock on a join context within an already-locked table context (shared lock held by identity trigger). This caused lock queue escalation to >70 blocked database processes, starving RADIUS of database access.",
    fix: "Query refactor in progress — separating update lock acquisition from shared lock context. Staging tests pass. Production rollout: 2026-07-25.",
  },
];

const TIMELINE = [
  { t: "09:14", e: "Grafana alert fires — DNS Failure / RADIUS timeout Liberty APN" },
  { t: "09:14", e: "IWR-1 activated. Anand assumes incident command." },
  { t: "09:15", e: "Accounting starts confirmed not reaching orchestration server" },
  { t: "09:17", e: "GW-04 CPU 92% — potential post-CHG-1190 bottleneck identified" },
  { t: "09:18", e: "DB-PROD-02: 71 blocked processes, SQL update lock on session ID table" },
  { t: "09:20", e: "Missing index identified on internal_identity_ip validation trigger" },
  { t: "09:22", e: "Index created. Blocked processes: 71→34→12→3" },
  { t: "09:28", e: "Liberty APN RADIUS traffic nominal — incident mitigated" },
  { t: "09:30", e: "All-clear confirmed — IWR-1 closed. PIR assigned." },
];

const ACTIONS = [
  { id: 1, action: "Add missing index to internal_identity_ip trigger (prod)", owner: "Anand", due: "Done", done: true },
  { id: 2, action: "Refactor session ID sequence query — remove update lock in shared context", owner: "Priya", due: "2026-07-25", done: false },
  { id: 3, action: "Load test RADIUS DB tier at 2× traffic post CHG-1190", owner: "Keyur", due: "2026-07-28", done: false },
  { id: 4, action: "Add DB blocked-process Grafana alert (threshold ≥10)", owner: "Ravi", due: "2026-07-24", done: false },
  { id: 5, action: "Audit AT&T APN migration gateways for lock contention", owner: "Amit", due: "2026-07-28", done: false },
];

export default function RCAPIR() {
  const [actions, setActions] = useState(ACTIONS);
  const [expanded, setExpanded] = useState(null);
  const toggleAction = (id) => setActions(prev => prev.map(a => a.id === id ? { ...a, done: !a.done } : a));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">RCA / PIR</h1>
        <p className="text-xs text-gray-500 mt-1">Root Cause Analysis · Post-Incident Review Repository</p>
      </div>

      {/* PIR card */}
      <div className="panel p-5 border-l-4 border-red-500">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="badge-critical">P1</span>
              <span className="text-xs text-gray-500">INC-0042 · 2026-07-21</span>
            </div>
            <h2 className="text-base font-bold text-white">P1 — Loss of RADIUS Traffic for Liberty APN</h2>
          </div>
          <div className="flex gap-4 text-xs text-gray-500">
            <div><div className="text-gray-400 font-medium">Duration</div><div>~16 min</div></div>
            <div><div className="text-gray-400 font-medium">On-Call</div><div className="text-blue-400">Anand</div></div>
            <div><div className="text-gray-400 font-medium">Status</div><div className="text-emerald-400">Mitigated</div></div>
          </div>
        </div>

        {/* Headline symptom */}
        <div className="panel-sm p-3 text-sm text-yellow-300 leading-relaxed border-l-4 border-yellow-500 mb-4">
          <span className="text-[10px] text-yellow-500 uppercase tracking-widest font-bold block mb-1">Headline Symptom</span>
          "Excessive delays on RADIUS event handling (specifically Accounting Starts reaching the Orchestration Server), resulting in Access-Rejects and 'User Already Logged In' UX faults due to timeouts."
        </div>

        {/* Root cause pillars */}
        <div className="space-y-3 mb-4">
          {PILLARS.map(p => (
            <div key={p.id} className={`panel-sm p-4 border-l-4 ${p.color} cursor-pointer`}
              onClick={() => setExpanded(expanded === p.id ? null : p.id)}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={p.badge}>{`Pillar ${p.id}`}</span>
                  <span className="text-sm font-medium text-gray-200">{p.label}</span>
                </div>
                <span className="text-gray-500 text-sm">{expanded === p.id ? "▲" : "▼"}</span>
              </div>
              {expanded === p.id && (
                <div className="mt-3 space-y-2 animate-fade-in">
                  <p className="text-xs text-gray-300 leading-relaxed">{p.detail}</p>
                  <div className="panel-sm p-2 text-[11px] text-emerald-400 border-l-2 border-emerald-500">
                    <span className="font-bold">Fix: </span>{p.fix}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Timeline */}
        <div className="mb-4">
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-2">Timeline</div>
          <div className="space-y-1">
            {TIMELINE.map((e, i) => (
              <div key={i} className="flex gap-3 text-xs">
                <span className="text-gray-600 tabular-nums shrink-0 w-10">{e.t}</span>
                <span className="text-gray-400">{e.e}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action items */}
        <div>
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-2">Action Items</div>
          <div className="space-y-1">
            {actions.map(a => (
              <div key={a.id} className={`flex items-center gap-3 text-xs p-2 rounded-lg transition-colors ${a.done ? "opacity-50" : "hover:bg-gray-800/40"}`}>
                <button onClick={() => toggleAction(a.id)}
                  className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${a.done ? "bg-emerald-600 border-emerald-500" : "border-gray-600 hover:border-gray-400"}`}>
                  {a.done && <span className="text-white text-[9px]">✓</span>}
                </button>
                <span className={`flex-1 ${a.done ? "line-through text-gray-600" : "text-gray-300"}`}>{a.action}</span>
                <span className="text-gray-500 shrink-0">@{a.owner.toLowerCase()}</span>
                <span className={`shrink-0 ${a.done ? "text-emerald-400" : "text-gray-500"}`}>{a.due}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
