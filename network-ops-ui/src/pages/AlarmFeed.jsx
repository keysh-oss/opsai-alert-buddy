import React, { useState, useEffect, useRef } from "react";
import { ALARMS } from "../data/mockData.js";

const SEV_STYLE = { CRITICAL: "badge-critical", WARNING: "badge-warning", INFO: "badge-info" };
const SEV_BORDER = { CRITICAL: "border-red-500/40 bg-red-500/5", WARNING: "border-yellow-500/30 bg-yellow-500/5", INFO: "border-gray-700/50" };

const STREAM_MSGS = [
  { sev: "CRITICAL", msg: "Excessive delays on platform responsiveness to RADIUS accounting starts", src: "RADIUS-01" },
  { sev: "CRITICAL", msg: "Database process blocking delays — AAA orchestration latency spike >800ms", src: "DB-AAA-01" },
  { sev: "CRITICAL", msg: "SQL join update lock queue escalation (>70 blocked processes)", src: "DB-PROD-02" },
  { sev: "WARNING",  msg: "RADIUS retry threshold crossed — accounting start retry count >12", src: "RADIUS-02" },
  { sev: "CRITICAL", msg: "Access-Reject storm on Liberty APN — cascading authentication failures", src: "AAA-LAX-04" },
  { sev: "WARNING",  msg: "Connection pool exhaustion warning — orchestration DB connections >95%", src: "ORCH-SRV-01" },
  { sev: "CRITICAL", msg: "DNS resolution failure for AAA-LAX-04 — RADIUS auth chain broken", src: "DNS-LAX-01" },
  { sev: "INFO",     msg: "BGP route reconverging on APAC uplink — estimated 45s stabilisation", src: "RTR-APAC-03" },
  { sev: "WARNING",  msg: "Packet loss 4.2% on EU-WEST peering link — threshold breached", src: "RTR-EU-01" },
  { sev: "CRITICAL", msg: "GW-04 CPU 92% — AT&T DE topology gateway under load post-migration", src: "GW-04" },
];

function tsNow() { return new Date().toISOString().slice(11, 19); }

export default function AlarmFeed({ onTriggerIncident }) {
  const [alarms, setAlarms] = useState(
    ALARMS.map(a => ({ ...a, acked: false, resolved: false }))
  );
  const [stream, setStream] = useState([]);
  const streamRef = useRef(null);

  useEffect(() => {
    let idx = 0;
    const t = setInterval(() => {
      const entry = { ...STREAM_MSGS[idx % STREAM_MSGS.length], ts: tsNow(), id: Date.now() };
      setStream(prev => [entry, ...prev].slice(0, 80));
      idx++;
    }, 2500);
    return () => clearInterval(t);
  }, []);

  const ack = (id) => setAlarms(prev => prev.map(a => a.id === id ? { ...a, acked: true } : a));
  const resolve = (id) => setAlarms(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));

  const active = alarms.filter(a => !a.resolved);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Alarm Feed</h1>
          <p className="text-xs text-gray-500 mt-1">Live infrastructure events · {active.length} active alarms</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-red-400 font-bold">{alarms.filter(a=>a.severity==="CRITICAL"&&!a.resolved).length} CRITICAL</span>
        </div>
      </div>

      {/* Active alarm cards */}
      <div className="space-y-2">
        <div className="text-[11px] text-gray-500 uppercase tracking-widest">Active Alarms</div>
        {active.map(alarm => (
          <div key={alarm.id} className={`panel border ${SEV_BORDER[alarm.severity]} p-4 transition-all`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <span className={SEV_STYLE[alarm.severity]}>{alarm.severity}</span>
                <div className="min-w-0">
                  <div className="text-sm text-gray-200 leading-snug">{alarm.message}</div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-gray-500">
                    <span>{alarm.id}</span>
                    <span>{alarm.source}</span>
                    <span>{alarm.ts}</span>
                    {alarm.acked && <span className="text-blue-400">✓ acknowledged</span>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {!alarm.acked && (
                  <button onClick={() => ack(alarm.id)} className="btn-ghost text-[11px] py-1 px-2">Acknowledge</button>
                )}
                <button
                  onClick={() => {
                    resolve(alarm.id);
                    if (alarm.severity === "CRITICAL") onTriggerIncident?.();
                  }}
                  className="btn-success text-[11px] py-1 px-2"
                >
                  Resolve
                </button>
              </div>
            </div>
          </div>
        ))}
        {active.length === 0 && (
          <div className="panel p-8 text-center text-emerald-400 text-sm">✓ All alarms resolved</div>
        )}
      </div>

      {/* Live stream */}
      <div className="panel p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] text-gray-400 uppercase tracking-widest">Live Event Stream</span>
        </div>
        <div ref={streamRef} className="h-72 overflow-y-auto space-y-1 font-mono">
          {stream.map(e => (
            <div key={e.id} className="flex gap-2 text-[11px] animate-fade-in">
              <span className="text-gray-600 tabular-nums shrink-0">{e.ts}</span>
              <span className={e.sev === "CRITICAL" ? "text-red-400 shrink-0" : e.sev === "WARNING" ? "text-yellow-400 shrink-0" : "text-blue-400 shrink-0"}>[{e.sev}]</span>
              <span className="text-gray-500 shrink-0">{e.src}</span>
              <span className="text-gray-300">{e.msg}</span>
            </div>
          ))}
          {stream.length === 0 && <div className="text-gray-600 text-xs">Waiting for events...</div>}
        </div>
      </div>
    </div>
  );
}
