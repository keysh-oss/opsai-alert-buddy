import React, { useState } from "react";
import { INCIDENTS, IWR1_TRANSCRIPT } from "../data/mockData.js";

const SEV_STYLE = { P1: "badge-critical", P2: "badge-warning", P3: "badge-info" };

export default function Incidents({ onTriggerIncident, onResolve }) {
  const [incidents, setIncidents] = useState(INCIDENTS);
  const [selected, setSelected] = useState(null);

  const resolve = (id) => {
    setIncidents(prev => prev.map(i => i.id === id ? { ...i, status: "resolved" } : i));
    onResolve?.();
  };

  const sel = incidents.find(i => i.id === selected);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Incidents</h1>
          <p className="text-xs text-gray-500 mt-1">Active network tickets — iwr-1 ingestion pipeline</p>
        </div>
        <button onClick={onTriggerIncident} className="btn-danger flex items-center gap-2">
          <span className="animate-pulse">⚡</span> Trigger P1
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4">
        {/* Incident list */}
        <div className="space-y-2">
          {incidents.map(inc => (
            <button key={inc.id} onClick={() => setSelected(inc.id === selected ? null : inc.id)}
              className={`w-full text-left panel p-4 hover:border-gray-600 transition-all ${selected === inc.id ? "border-blue-500/60" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className={SEV_STYLE[inc.severity]}>{inc.severity}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{inc.title}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5 flex gap-2">
                      <span>{inc.id}</span>
                      <span>{inc.openedAt}</span>
                      <span className="text-blue-400">{inc.channel}</span>
                    </div>
                    <div className="text-[11px] text-gray-400 mt-1">On-call: <span className="text-white">{inc.assignee}</span></div>
                  </div>
                </div>
                <span className={`text-[10px] font-medium ${inc.status === "investigating" ? "text-yellow-400" : inc.status === "resolved" ? "text-emerald-400" : "text-blue-400"}`}>
                  {inc.status}
                </span>
              </div>
              {selected === inc.id && (
                <div className="mt-3 pt-3 border-t border-gray-800 space-y-3">
                  <p className="text-xs text-gray-300">{inc.summary}</p>
                  {inc.status !== "resolved" && (
                    <div className="flex gap-2">
                      <button onClick={(e) => { e.stopPropagation(); onTriggerIncident?.(); }} className="btn-primary text-xs py-1">Open IWR Modal</button>
                      <button onClick={(e) => { e.stopPropagation(); resolve(inc.id); }} className="btn-success text-xs py-1">Resolve</button>
                    </div>
                  )}
                </div>
              )}
            </button>
          ))}
        </div>

        {/* iwr-1 transcript */}
        <div className="panel p-4">
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            #iwr-1 Live Transcript
          </div>
          <div className="h-96 overflow-y-auto space-y-2 font-mono text-[11px]">
            {IWR1_TRANSCRIPT.split("\n").map((line, i) => {
              const isBot = line.includes("grafana-bot");
              const isAnand = line.includes("@anand");
              return (
                <div key={i} className={`${isBot ? "text-red-400" : isAnand ? "text-blue-300" : "text-gray-400"}`}>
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
