import React, { useState } from "react";

const INTEGRATIONS = [
  {
    id: "grafana",
    name: "Grafana",
    icon: "◈",
    color: "text-orange-400",
    border: "border-orange-500/40",
    bg: "bg-orange-500/5",
    status: "active",
    webhook: "https://grafana.opsai.internal/webhook/alerts",
    events: ["alert.firing", "alert.resolved", "annotation.created"],
    lastEvent: "09:14:22 UTC — alert.firing — Liberty APN RADIUS",
    health: 98.4,
  },
  {
    id: "slack",
    name: "Slack",
    icon: "#",
    color: "text-purple-400",
    border: "border-purple-500/40",
    bg: "bg-purple-500/5",
    status: "active",
    webhook: "https://hooks.slack.com/services/T0BFJHV9P8W/***",
    events: ["incident.created", "incident.updated", "alarm.critical"],
    lastEvent: "09:14:23 UTC — P1 posted to #iwr-1",
    health: 99.9,
    channel: "#iwr-1",
  },
  {
    id: "pagerduty",
    name: "PagerDuty",
    icon: "⚡",
    color: "text-green-400",
    border: "border-green-500/40",
    bg: "bg-green-500/5",
    status: "active",
    webhook: "https://events.pagerduty.com/v2/enqueue",
    events: ["incident.trigger", "incident.resolve", "incident.escalate"],
    lastEvent: "09:14:24 UTC — INC-0042 triggered — Anand paged",
    health: 100,
    routingKey: "R0***OPSAI***KEY",
  },
  {
    id: "prometheus",
    name: "Prometheus",
    icon: "◉",
    color: "text-yellow-400",
    border: "border-yellow-500/30",
    bg: "bg-yellow-500/5",
    status: "degraded",
    webhook: "http://prometheus.opsai.internal:9090",
    events: ["metrics.scrape", "alert.rule.eval"],
    lastEvent: "09:10:01 UTC — scrape target timeout",
    health: 72.1,
  },
];

export default function Integrations() {
  const [intgs, setIntgs] = useState(INTEGRATIONS);
  const [testing, setTesting] = useState(null);
  const [testResult, setTestResult] = useState({});

  const testWebhook = (id) => {
    setTesting(id);
    setTimeout(() => {
      setTesting(null);
      setTestResult(prev => ({ ...prev, [id]: id === "prometheus" ? "error" : "ok" }));
      setTimeout(() => setTestResult(prev => { const n = {...prev}; delete n[id]; return n; }), 3000);
    }, 1200);
  };

  const toggle = (id) => setIntgs(prev => prev.map(i => i.id === id ? { ...i, status: i.status === "active" ? "inactive" : "active" } : i));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Integrations</h1>
        <p className="text-xs text-gray-500 mt-1">Operational webhooks · Grafana · Slack · PagerDuty</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Active",   val: intgs.filter(i=>i.status==="active").length,   color: "text-emerald-400" },
          { label: "Degraded", val: intgs.filter(i=>i.status==="degraded").length, color: "text-yellow-400" },
          { label: "Inactive", val: intgs.filter(i=>i.status==="inactive").length, color: "text-gray-500" },
        ].map(s => (
          <div key={s.label} className="stat-card text-center">
            <div className={`text-3xl font-bold ${s.color}`}>{s.val}</div>
            <div className="text-[11px] text-gray-500 uppercase tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {intgs.map(intg => (
          <div key={intg.id} className={`panel border ${intg.border} ${intg.bg} p-5 space-y-4`}>
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`text-2xl ${intg.color}`}>{intg.icon}</span>
                <div>
                  <div className="text-sm font-bold text-white">{intg.name}</div>
                  {intg.channel && <div className="text-[11px] text-purple-400">{intg.channel}</div>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${intg.status === "active" ? "badge-ok" : intg.status === "degraded" ? "badge-warning" : "text-gray-500 border-gray-600"}`}>
                  {intg.status}
                </span>
                <button onClick={() => toggle(intg.id)}
                  className={`h-5 w-9 rounded-full border transition-colors relative ${intg.status === "active" ? "bg-emerald-600 border-emerald-500" : "bg-gray-700 border-gray-600"}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${intg.status === "active" ? "left-4" : "left-0.5"}`} />
                </button>
              </div>
            </div>

            {/* Webhook URL */}
            <div className="space-y-1">
              <div className="text-[10px] text-gray-500 uppercase tracking-widest">Endpoint</div>
              <div className="terminal py-1.5 text-[10px] truncate">{intg.webhook}</div>
            </div>

            {/* Events */}
            <div>
              <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Subscribed Events</div>
              <div className="flex flex-wrap gap-1">
                {intg.events.map(e => (
                  <span key={e} className="badge-info">{e}</span>
                ))}
              </div>
            </div>

            {/* Health */}
            <div>
              <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                <span>Uptime</span><span className={intg.health >= 90 ? "text-emerald-400" : "text-yellow-400"}>{intg.health}%</span>
              </div>
              <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${intg.health >= 90 ? "bg-emerald-500" : "bg-yellow-500"}`} style={{ width: `${intg.health}%` }} />
              </div>
            </div>

            {/* Last event */}
            <div className="text-[10px] text-gray-500 border-t border-gray-800/60 pt-2">
              Last: <span className="text-gray-400">{intg.lastEvent}</span>
            </div>

            {/* Test button */}
            <button onClick={() => testWebhook(intg.id)} disabled={testing === intg.id}
              className={`w-full text-xs py-1.5 rounded-lg border transition-colors ${
                testResult[intg.id] === "ok" ? "border-emerald-500 text-emerald-400 bg-emerald-500/10" :
                testResult[intg.id] === "error" ? "border-red-500 text-red-400 bg-red-500/10" :
                "border-gray-600 text-gray-400 hover:text-white hover:border-gray-400"
              }`}>
              {testing === intg.id ? "Testing..." : testResult[intg.id] === "ok" ? "✓ Webhook OK" : testResult[intg.id] === "error" ? "✕ Connection Error" : "Send Test Webhook"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
