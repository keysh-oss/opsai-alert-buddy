import React, { useState, useEffect } from "react";
import { ALARMS, INCIDENTS } from "../data/mockData.js";

const UPTIME_DATA = [99.1,99.4,98.2,97.8,99.0,98.5,99.7,99.2,98.9,97.1,96.4,98.8,99.1,99.5,98.3,97.6,99.0,98.7,99.3,99.6,98.0,96.2,94.8,99.1];
const LATENCY_DATA = [12,14,13,28,45,82,34,19,22,87,142,65,23,18,16,71,38,22,24,17,15,98,210,14];

function MiniLineChart({ data, color, height = 48 }) {
  const max = Math.max(...data), min = Math.min(...data);
  const norm = (v) => height - ((v - min) / (max - min + 0.001)) * height;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 260},${norm(v)}`).join(" ");
  return (
    <svg width="260" height={height} className="w-full">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <polyline points={`0,${height} ${pts} 260,${height}`} fill={color} fillOpacity="0.08" stroke="none" />
    </svg>
  );
}

const SLACK_FEED = [
  { ts: "09:14", user: "@grafana-bot", msg: "🚨 CRITICAL — DNS Failure AAA-LAX-04 | Liberty APN RADIUS down" },
  { ts: "09:15", user: "@anand",       msg: "On it. Pulling RADIUS accounting logs from orchestration server." },
  { ts: "09:16", user: "@keyur",       msg: "CHG-1190 deployed yesterday — AT&T APN on GW-04 DE. Possible load issue." },
  { ts: "09:18", user: "@priya",       msg: "DB-PROD-02: 71 blocked processes. SQL update lock on session ID table." },
  { ts: "09:20", user: "@anand",       msg: "Found missing index on internal_identity_ip trigger. Creating now." },
  { ts: "09:22", user: "@anand",       msg: "Blocked processes: 71→34→12→3. RADIUS recovering." },
  { ts: "09:28", user: "@anand",       msg: "✅ Liberty APN RADIUS traffic nominal. Incident mitigated." },
];

export default function Dashboard({ onTriggerIncident }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);

  const critical = ALARMS.filter(a => a.severity === "CRITICAL" && a.status === "open").length;
  const warning  = ALARMS.filter(a => a.severity === "WARNING"  && a.status === "open").length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <div className="text-xs text-gray-500 mt-1">{now.toISOString().replace("T", " ").slice(0, 19)} UTC</div>
        </div>
        <button onClick={onTriggerIncident} className="btn-danger flex items-center gap-2">
          <span className="animate-pulse">⚡</span> Simulate P1 Incident
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Health Score",    value: "84%",      sub: "↓ from 99.1%", color: "text-yellow-400" },
          { label: "Critical Alarms", value: critical,   sub: "P1 active",    color: "text-red-400" },
          { label: "Warning Alarms",  value: warning,    sub: "Monitoring",   color: "text-yellow-400" },
          { label: "Active Incidents",value: INCIDENTS.filter(i=>i.status!=="resolved").length, sub: "Open tickets", color: "text-blue-400" },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="text-[11px] text-gray-500 uppercase tracking-widest">{s.label}</div>
            <div className={`text-3xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-[11px] text-gray-500">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel p-4">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Network Uptime (24h)</span>
            <span className="badge-ok">99.1% avg</span>
          </div>
          <MiniLineChart data={UPTIME_DATA} color="#10b981" height={60} />
          <div className="flex justify-between text-[10px] text-gray-600 mt-1">
            <span>00:00</span><span>12:00</span><span>Now</span>
          </div>
        </div>
        <div className="panel p-4">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">RADIUS Latency ms (24h)</span>
            <span className="badge-critical">210ms peak</span>
          </div>
          <MiniLineChart data={LATENCY_DATA} color="#ef4444" height={60} />
          <div className="flex justify-between text-[10px] text-gray-600 mt-1">
            <span>00:00</span><span>12:00</span><span>Now</span>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Slack / Grafana feed */}
        <div className="panel p-4">
          <div className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Recent Slack Alerts via Grafana Feeds · #iwr-1
          </div>
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {SLACK_FEED.map((s, i) => (
              <div key={i} className="panel-sm p-2 flex gap-2 text-xs">
                <span className="text-gray-600 shrink-0 tabular-nums">{s.ts}</span>
                <span className="text-blue-400 shrink-0">{s.user}</span>
                <span className="text-gray-300">{s.msg}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Active incidents */}
        <div className="panel p-4">
          <div className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-3">Active Incidents</div>
          <div className="space-y-2">
            {INCIDENTS.map((inc) => (
              <div key={inc.id} className="panel-sm p-3 flex items-center gap-3">
                <span className={inc.severity === "P1" ? "badge-critical" : inc.severity === "P2" ? "badge-warning" : "badge-info"}>
                  {inc.severity}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white truncate">{inc.title}</div>
                  <div className="text-[10px] text-gray-500">{inc.id} · {inc.assignee}</div>
                </div>
                <span className={`text-[10px] ${inc.status === "investigating" ? "text-yellow-400" : "text-blue-400"}`}>
                  {inc.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
