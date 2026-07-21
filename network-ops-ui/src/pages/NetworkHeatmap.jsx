import React, { useState, useEffect } from "react";
import { HEATMAP_NODES } from "../data/mockData.js";

const STATUS_CYCLE = ["healthy", "delayed", "critical"];

export default function NetworkHeatmap() {
  const [nodes, setNodes] = useState(HEATMAP_NODES);

  useEffect(() => {
    const t = setInterval(() => {
      setNodes(prev => prev.map(n => {
        if (Math.random() < 0.08) {
          const s = STATUS_CYCLE[Math.floor(Math.random() * 3)];
          const lat = s === "healthy" ? Math.floor(Math.random()*40+8) : s === "delayed" ? Math.floor(Math.random()*80+50) : Math.floor(Math.random()*200+150);
          return { ...n, status: s, latency: lat };
        }
        return n;
      }));
    }, 3000);
    return () => clearInterval(t);
  }, []);

  const NodeCard = ({ node }) => {
    const cls = node.status === "critical" ? "node-critical" : node.status === "delayed" ? "node-delayed" : "node-healthy";
    return (
      <div className={`${cls} border rounded-lg p-2 text-center cursor-default transition-all duration-700 hover:scale-105`}>
        <div className="text-[10px] font-bold tracking-wider">{node.name}</div>
        <div className="text-[9px] opacity-70 mt-0.5">{node.latency}ms</div>
        <div className={`h-1.5 w-1.5 rounded-full mx-auto mt-1 ${node.status === "critical" ? "bg-red-400 animate-pulse" : node.status === "delayed" ? "bg-yellow-400" : "bg-emerald-400"}`} />
      </div>
    );
  };

  const regions = ["US", "EU", "APAC"];
  const totals = regions.map(r => ({
    r,
    nodes: nodes.filter(n => n.region === r),
    crit: nodes.filter(n => n.region === r && n.status === "critical").length,
    delayed: nodes.filter(n => n.region === r && n.status === "delayed").length,
    healthy: nodes.filter(n => n.region === r && n.status === "healthy").length,
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Network Heatmap</h1>
          <p className="text-xs text-gray-500 mt-1">Live node health across US · EU · APAC — updates every 3s</p>
        </div>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-emerald-500/60 border border-emerald-500" /> Healthy</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-yellow-500/60 border border-yellow-500" /> Delayed</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-red-500/60 border border-red-500" /> Critical</span>
        </div>
      </div>

      {/* Region summary */}
      <div className="grid grid-cols-3 gap-4">
        {totals.map(({ r, nodes: rn, crit, delayed, healthy }) => (
          <div key={r} className="panel p-4">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{r} Region</div>
            <div className="flex gap-3 text-xs">
              <span className="text-red-400">{crit} crit</span>
              <span className="text-yellow-400">{delayed} delayed</span>
              <span className="text-emerald-400">{healthy} ok</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-gray-700 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-red-500 via-yellow-500 to-emerald-500"
                style={{ width: `${(healthy / rn.length) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Grids */}
      {totals.map(({ r, nodes: rn }) => (
        <div key={r} className="panel p-4">
          <div className="text-xs font-bold text-gray-300 uppercase tracking-widest mb-3">{r} — {rn.length} nodes</div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
            {rn.map(n => <NodeCard key={n.id} node={n} />)}
          </div>
        </div>
      ))}
    </div>
  );
}
