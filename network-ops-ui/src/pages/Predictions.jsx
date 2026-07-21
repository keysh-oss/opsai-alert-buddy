import React, { useState, useEffect } from "react";

const BASE_TREND = [12,14,18,22,35,48,61,74,82,87,91,88,85,79,72,68,74,81,88,93,95,92,89,85];

function ProbChart({ data }) {
  const W = 600, H = 120;
  const max = 100, min = 0;
  const norm = (v) => H - ((v - min) / (max - min)) * H;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * W},${norm(v)}`).join(" ");
  const danger = norm(75);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id="prob-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {/* Danger threshold */}
      <line x1="0" y1={danger} x2={W} y2={danger} stroke="#ef4444" strokeWidth="1" strokeDasharray="6 4" opacity="0.5" />
      <text x="4" y={danger - 4} fontSize="9" fill="#ef4444" opacity="0.7">75% threshold</text>
      {/* Fill */}
      <polygon points={`0,${H} ${pts} ${W},${H}`} fill="url(#prob-fill)" />
      {/* Line */}
      <polyline points={pts} fill="none" stroke="#f97316" strokeWidth="2" strokeLinejoin="round" />
      {/* Current point */}
      {(() => { const last = data[data.length-1]; const lx=(data.length-1)/(data.length-1)*W; const ly=norm(last); return <circle cx={lx} cy={ly} r="4" fill="#ef4444"><animate attributeName="r" values="4;7;4" dur="2s" repeatCount="indefinite" /></circle>; })()}
    </svg>
  );
}

const METRICS = [
  { label: "RADIUS Queue Depth",  val: "847 req/s", trend: "↑ +340%", color: "text-red-400" },
  { label: "DB Blocked Processes",val: "12 (was 71)", trend: "↓ recovering", color: "text-yellow-400" },
  { label: "DNS Latency p99",     val: "342ms",      trend: "↑ +280%", color: "text-red-400" },
  { label: "RADIUS Auth Rejects", val: "1,240/min",  trend: "↑ critical", color: "text-red-400" },
  { label: "GW-04 CPU",           val: "89%",        trend: "↑ high",  color: "text-orange-400" },
  { label: "Session ID Seq Lock", val: "Active",     trend: "⚠ locked", color: "text-yellow-400" },
];

export default function Predictions() {
  const [data, setData] = useState(BASE_TREND);
  const [score, setScore] = useState(BASE_TREND[BASE_TREND.length - 1]);

  useEffect(() => {
    const t = setInterval(() => {
      setData(prev => {
        const last = prev[prev.length - 1];
        const delta = (Math.random() - 0.3) * 4;
        const next = Math.min(99, Math.max(5, last + delta));
        const newData = [...prev.slice(1), Math.round(next)];
        setScore(Math.round(next));
        return newData;
      });
    }, 2000);
    return () => clearInterval(t);
  }, []);

  const risk = score >= 75 ? "HIGH" : score >= 50 ? "MEDIUM" : "LOW";
  const riskColor = score >= 75 ? "text-red-400" : score >= 50 ? "text-yellow-400" : "text-emerald-400";

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Predictions</h1>
        <p className="text-xs text-gray-500 mt-1">ML engine — evaluating Alarm Feed trends for incident probability</p>
      </div>

      {/* Score hero */}
      <div className="panel p-6 flex items-center gap-8">
        <div className="text-center">
          <div className={`text-6xl font-bold tabular-nums ${riskColor}`}>{score}%</div>
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mt-1">Incident Probability</div>
          <div className={`text-sm font-bold mt-2 ${riskColor}`}>{risk} RISK</div>
        </div>
        <div className="flex-1">
          <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-2">Real-time Score (24 datapoints)</div>
          <ProbChart data={data} />
          <div className="flex justify-between text-[10px] text-gray-600 mt-1">
            <span>-24 samples</span><span>Now</span>
          </div>
        </div>
      </div>

      {/* Feed-derived metrics */}
      <div>
        <div className="text-[11px] text-gray-500 uppercase tracking-widest mb-3">Alarm Feed Derived Metrics</div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {METRICS.map(m => (
            <div key={m.label} className="stat-card">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest">{m.label}</div>
              <div className={`text-xl font-bold ${m.color}`}>{m.val}</div>
              <div className="text-[11px] text-gray-600">{m.trend}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Analysis */}
      <div className="panel p-4 space-y-3">
        <div className="text-[11px] text-gray-500 uppercase tracking-widest">ML Engine Analysis</div>
        {[
          { label: "RADIUS Queue Spike", contrib: 38, color: "bg-red-500" },
          { label: "DB Lock Contention",  contrib: 29, color: "bg-orange-500" },
          { label: "DNS Failure Rate",    contrib: 18, color: "bg-yellow-500" },
          { label: "CPU Saturation",      contrib: 15, color: "bg-blue-500" },
        ].map(f => (
          <div key={f.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">{f.label}</span>
              <span className="text-gray-300 font-bold">{f.contrib}%</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${f.color}`} style={{ width: `${f.contrib}%`, transition: "width 1s ease" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
