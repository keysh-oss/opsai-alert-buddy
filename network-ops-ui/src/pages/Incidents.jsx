import React, { useState } from "react";
import { IWR1_TRANSCRIPT } from "../data/mockData.js";
import { updateIncident } from "../lib/incidentStore.js";

const SEV_STYLE = { P1: "badge-critical", P2: "badge-warning", P3: "badge-info" };

const STATUS_COLOR = {
  open:          "text-blue-400",
  investigating: "text-yellow-400",
  resolved:      "text-emerald-400",
};

export default function Incidents({ onTriggerIncident, storedIncidents = [], onUpdateIncidents }) {
  const [selected, setSelected] = useState(null);

  const resolve = (id, e) => {
    e?.stopPropagation();
    const next = updateIncident(id, { status: "resolved" });
    onUpdateIncidents?.(next);
  };

  // Sort newest first
  const incidents = [...storedIncidents].sort((a, b) => (b.openedAtMs ?? 0) - (a.openedAtMs ?? 0));

  const sel = incidents.find(i => i.id === selected);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Incidents</h1>
          <p className="text-xs text-gray-500 mt-1">
            {incidents.length} incident{incidents.length !== 1 ? "s" : ""} · 7-day rolling window · #iwr-1
          </p>
        </div>
        <button onClick={onTriggerIncident} className="btn-danger flex items-center gap-2">
          <span className="animate-pulse">⚡</span> Trigger P1
        </button>
      </div>

      {/* Summary counts */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: "Open",          val: incidents.filter(i => i.status === "open").length,          color: "text-blue-400" },
          { label: "Investigating", val: incidents.filter(i => i.status === "investigating").length, color: "text-yellow-400" },
          { label: "Resolved",      val: incidents.filter(i => i.status === "resolved").length,      color: "text-emerald-400" },
          { label: "Total (7d)",    val: incidents.length,                                           color: "text-white" },
        ].map(s => (
          <div key={s.label} className="stat-card text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.val}</div>
            <div className="text-[10px] text-gray-500 uppercase tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
        {/* Incident list */}
        <div className="space-y-2">
          {incidents.length === 0 && (
            <div className="panel p-8 text-center text-gray-600 text-sm">
              No incidents in the last 7 days. Click "Trigger P1" or post a CRITICAL message to #iwr-1.
            </div>
          )}
          {incidents.map(inc => (
            <button
              key={inc.id}
              onClick={() => setSelected(inc.id === selected ? null : inc.id)}
              className={`w-full text-left panel p-4 hover:border-gray-600 transition-all ${selected === inc.id ? "border-blue-500/60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className={SEV_STYLE[inc.severity] ?? "badge-info"}>{inc.severity}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{inc.title}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5 flex flex-wrap gap-2">
                      <span className="font-mono">{inc.id}</span>
                      <span>{inc.openedAt}</span>
                      <span className="text-purple-400">{inc.channel}</span>
                      {inc.source === "slack-real" && (
                        <span className="text-emerald-600">⚡ live</span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      On-call: <span className="text-white">{inc.assignee}</span>
                    </div>
                  </div>
                </div>
                <span className={`text-[10px] font-bold uppercase shrink-0 ${STATUS_COLOR[inc.status] ?? "text-gray-400"}`}>
                  {inc.status}
                </span>
              </div>

              {selected === inc.id && (
                <div className="mt-3 pt-3 border-t border-gray-800 space-y-3">
                  <p className="text-xs text-gray-300 whitespace-pre-wrap leading-relaxed">{inc.summary}</p>
                  {inc.status !== "resolved" && (
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); onTriggerIncident?.(); }}
                        className="btn-primary text-xs py-1"
                      >
                        Open IWR Modal
                      </button>
                      <button
                        onClick={(e) => resolve(inc.id, e)}
                        className="btn-success text-xs py-1"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>

        {/* #iwr-1 transcript */}
        <div className="panel p-4">
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            #iwr-1 Live Transcript
          </div>
          <div className="h-96 overflow-y-auto space-y-2 font-mono text-[11px]">
            {IWR1_TRANSCRIPT.split("\n").map((line, i) => {
              const isBot   = line.includes("grafana-bot");
              const isAnand = line.includes("@anand");
              return (
                <div key={i} className={isBot ? "text-red-400" : isAnand ? "text-blue-300" : "text-gray-400"}>
                  {line}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
