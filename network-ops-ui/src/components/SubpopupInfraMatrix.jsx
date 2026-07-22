import React, { useState, useEffect } from "react";

const DEVICES = [
  {
    asset:  "AAA-LAX01-01",
    mgmtIp: "10.124.44.11",
    role:   "Primary AAA · Liberty APN Auth",
    haRole: "ACTIVE",
  },
  {
    asset:  "AAA-LAX01-02",
    mgmtIp: "10.124.44.12",
    role:   "Secondary AAA · Liberty APN Auth",
    haRole: "STANDBY",
  },
];

function useDeviceTelemetry(deviceCount) {
  const [telemetry, setTelemetry] = useState(
    Array.from({ length: deviceCount }, (_, i) => ({
      haState:      i === 0 ? "ACTIVE"  : "STANDBY",
      haHealth:     i === 0 ? 94        : 98,
      pktRatePps:   i === 0 ? 142380    : 3200,
      pktRatePct:   i === 0 ? 71        : 16,
      activeSessions: i === 0 ? 89431   : 1244,
      sessionPct:   i === 0 ? 68        : 9,
      cpuPct:       i === 0 ? 77        : 22,
      memPct:       i === 0 ? 61        : 38,
      statusLabel:  i === 0 ? "DEGRADED" : "HEALTHY",
    }))
  );

  useEffect(() => {
    const id = setInterval(() => {
      setTelemetry(prev =>
        prev.map((d, i) => {
          const jitter = (n, range) => Math.min(100, Math.max(0, n + Math.floor((Math.random() - 0.5) * range)));
          const newPkt   = jitter(d.pktRatePct, 6);
          const newSess  = jitter(d.sessionPct, 4);
          const newCpu   = jitter(d.cpuPct, 5);
          return {
            ...d,
            pktRatePct:     newPkt,
            pktRatePps:     Math.round(newPkt * 2005),
            sessionPct:     newSess,
            activeSessions: Math.round(newSess * (i === 0 ? 1315 : 138)),
            cpuPct:         newCpu,
            statusLabel:    i === 0 ? (newCpu > 85 ? "CRITICAL" : "DEGRADED") : "HEALTHY",
          };
        })
      );
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return telemetry;
}

function StatusBar({ label, pct, colorClass }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-gray-400 mb-1">
        <span>{label}</span><span className={colorClass}>{pct}%</span>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${colorClass.replace("text-", "bg-")}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function HaBadge({ role, health }) {
  const isActive = role === "ACTIVE";
  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold border ${
      isActive
        ? "bg-orange-500/20 text-orange-300 border-orange-500/40"
        : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
    }`}>
      <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${isActive ? "bg-orange-400" : "bg-emerald-400"}`} />
      HA {role} · {health}%
    </div>
  );
}

export default function SubpopupInfraMatrix({ onClose }) {
  const telemetry = useDeviceTelemetry(DEVICES.length);

  return (
    <div className="modal-backdrop" style={{ zIndex: 75 }}>
      <div className="modal-box w-full max-w-2xl p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div>
            <span className="text-sm font-bold text-cyan-400 uppercase tracking-widest">
              ⬡ Sub-Popup C: Target Infrastructure Core Assets
            </span>
            <div className="text-[10px] text-gray-500 mt-0.5">Liberty APN · AAA Authentication Routing Devices</div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEVICES.map((dev, i) => {
            const t = telemetry[i];
            const statusColor = t.statusLabel === "CRITICAL"
              ? "text-red-400"
              : t.statusLabel === "DEGRADED"
              ? "text-orange-400"
              : "text-emerald-400";

            return (
              <div key={dev.asset} className="panel-sm p-4 space-y-3">
                {/* Device header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-bold text-white font-mono">{dev.asset}</div>
                    <div className="text-[10px] text-gray-500 font-mono">mgmt {dev.mgmtIp}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">{dev.role}</div>
                  </div>
                  <span className={`text-[10px] font-bold border px-2 py-0.5 rounded ${statusColor} border-current/40 bg-current/5`}>
                    {t.statusLabel}
                  </span>
                </div>

                {/* HA badge */}
                <HaBadge role={t.haState} health={t.haHealth} />

                {/* Live status bars */}
                <div className="space-y-2 pt-1">
                  <StatusBar
                    label={`Pkt Rate — ${t.pktRatePps.toLocaleString()} pps`}
                    pct={t.pktRatePct}
                    colorClass={t.pktRatePct > 80 ? "text-red-400" : t.pktRatePct > 60 ? "text-orange-400" : "text-blue-400"}
                  />
                  <StatusBar
                    label={`Active Sessions — ${t.activeSessions.toLocaleString()}`}
                    pct={t.sessionPct}
                    colorClass={t.sessionPct > 80 ? "text-red-400" : t.sessionPct > 60 ? "text-yellow-400" : "text-emerald-400"}
                  />
                  <StatusBar
                    label="CPU Utilisation"
                    pct={t.cpuPct}
                    colorClass={t.cpuPct > 85 ? "text-red-400" : t.cpuPct > 70 ? "text-orange-400" : "text-emerald-400"}
                  />
                  <StatusBar
                    label="Memory"
                    pct={t.memPct}
                    colorClass={t.memPct > 85 ? "text-red-400" : "text-blue-400"}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer legend */}
        <div className="mt-4 pt-3 border-t border-gray-800 flex items-center gap-4 text-[10px] text-gray-500">
          <span>Live telemetry · 2s refresh</span>
          <span className="ml-auto">INC-0042 · #iwr-1 correlation</span>
        </div>

        <button onClick={onClose} className="btn-ghost mt-3 w-full">Close</button>
      </div>
    </div>
  );
}
