import React, { useState } from "react";

const NODES = [
  { id: "gw1",   label: "GW-01",       type: "gateway", x: 120, y: 80,  status: "healthy" },
  { id: "gw4",   label: "GW-04 (DE)",  type: "gateway", x: 340, y: 80,  status: "critical" },
  { id: "rad1",  label: "RADIUS-01",   type: "radius",  x: 80,  y: 220, status: "critical" },
  { id: "rad2",  label: "RADIUS-02",   type: "radius",  x: 260, y: 220, status: "critical" },
  { id: "db1",   label: "DB-PROD-01",  type: "db",      x: 160, y: 350, status: "delayed" },
  { id: "db2",   label: "DB-PROD-02",  type: "db",      x: 340, y: 350, status: "critical" },
  { id: "aaa1",  label: "AAA-LAX-04",  type: "aaa",     x: 500, y: 220, status: "critical" },
  { id: "dns1",  label: "DNS-LAX-01",  type: "dns",     x: 500, y: 80,  status: "critical" },
  { id: "rtr1",  label: "RTR-APAC-03", type: "router",  x: 620, y: 150, status: "delayed" },
  { id: "orch1", label: "ORCH-SRV-01", type: "orch",    x: 200, y: 130, status: "delayed" },
];

const EDGES = [
  ["gw1","rad1"], ["gw1","orch1"], ["gw4","rad2"], ["gw4","aaa1"],
  ["rad1","db1"], ["rad2","db2"], ["aaa1","dns1"], ["dns1","rtr1"],
  ["orch1","rad1"], ["orch1","rad2"], ["db1","db2"],
];

const TYPE_COLORS = {
  gateway: "#3b82f6", radius: "#ef4444", db: "#f59e0b",
  aaa: "#a855f7", dns: "#06b6d4", router: "#10b981", orch: "#ec4899",
};

const STATUS_RING = { healthy: "#10b981", delayed: "#f59e0b", critical: "#ef4444" };

export default function TopologyMap() {
  const [sel, setSel] = useState(null);
  const selNode = NODES.find(n => n.id === sel);

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Topology Map</h1>
        <p className="text-xs text-gray-500 mt-1">Interactive node-link graph — click any node for details</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-4">
        <div className="panel p-4">
          <svg width="100%" viewBox="0 0 720 440" className="w-full" style={{ minHeight: 320 }}>
            {/* Edges */}
            {EDGES.map(([a, b], i) => {
              const na = NODES.find(n => n.id === a);
              const nb = NODES.find(n => n.id === b);
              if (!na || !nb) return null;
              const isHighlighted = sel === a || sel === b;
              return (
                <line key={i}
                  x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  stroke={isHighlighted ? "#3b82f6" : "#374151"}
                  strokeWidth={isHighlighted ? 2 : 1}
                  strokeDasharray={isHighlighted ? "none" : "4 4"}
                  opacity={isHighlighted ? 0.9 : 0.5}
                />
              );
            })}
            {/* Nodes */}
            {NODES.map(n => (
              <g key={n.id} onClick={() => setSel(sel === n.id ? null : n.id)} style={{ cursor: "pointer" }}>
                <circle cx={n.x} cy={n.y} r={sel === n.id ? 28 : 22}
                  fill={TYPE_COLORS[n.type] + "33"}
                  stroke={sel === n.id ? STATUS_RING[n.status] : TYPE_COLORS[n.type]}
                  strokeWidth={sel === n.id ? 3 : 1.5}
                  className="transition-all duration-200"
                />
                {n.status === "critical" && (
                  <circle cx={n.x} cy={n.y} r={26} fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.4">
                    <animate attributeName="r" from="22" to="32" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from="0.5" to="0" dur="2s" repeatCount="indefinite" />
                  </circle>
                )}
                <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="9" fill="white" fontWeight="600">{n.type.toUpperCase()}</text>
                <text x={n.x} y={n.y + 36} textAnchor="middle" fontSize="8" fill="#9ca3af">{n.label}</text>
                <circle cx={n.x + 14} cy={n.y - 14} r="5" fill={STATUS_RING[n.status]} />
              </g>
            ))}
          </svg>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 mt-2 pt-2 border-t border-gray-800">
            {Object.entries(TYPE_COLORS).map(([t, c]) => (
              <span key={t} className="flex items-center gap-1 text-[10px] text-gray-500">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Detail panel */}
        <div className="panel p-4">
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Node Detail</div>
          {selNode ? (
            <div className="space-y-3 text-xs">
              <div className="text-lg font-bold text-white">{selNode.label}</div>
              <div className="flex items-center gap-2">
                <span className={selNode.status === "critical" ? "badge-critical" : selNode.status === "delayed" ? "badge-warning" : "badge-ok"}>
                  {selNode.status}
                </span>
                <span className="text-gray-500">{selNode.type}</span>
              </div>
              {selNode.status === "critical" && (
                <div className="panel-sm p-2 text-red-400 border-l-2 border-red-500 text-[11px]">
                  ⚡ Active alarm — check Alarm Feed for details
                </div>
              )}
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between"><span className="text-gray-500">ID</span><span className="text-gray-300">{selNode.id}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Type</span><span className="text-gray-300">{selNode.type}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Position</span><span className="text-gray-300">{selNode.x},{selNode.y}</span></div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Connected to</span>
                  <span className="text-blue-400">{EDGES.filter(([a,b]) => a===selNode.id||b===selNode.id).length} nodes</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-gray-600 text-center py-8">Click a node on the graph to view details</div>
          )}

          {/* Status summary */}
          <div className="mt-6 pt-4 border-t border-gray-800 space-y-2">
            <div className="text-[11px] text-gray-500 uppercase tracking-widest">Network Status</div>
            {[["critical","Critical",NODES.filter(n=>n.status==="critical").length],
              ["delayed","Delayed",NODES.filter(n=>n.status==="delayed").length],
              ["healthy","Healthy",NODES.filter(n=>n.status==="healthy").length]].map(([s,l,c]) => (
              <div key={s} className="flex justify-between text-xs">
                <span className="text-gray-500">{l}</span>
                <span className={s==="critical"?"text-red-400":s==="delayed"?"text-yellow-400":"text-emerald-400"}>{c} nodes</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
