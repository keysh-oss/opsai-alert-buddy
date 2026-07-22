import React from "react";

const PAGES = [
  { id: "dashboard",    label: "Dashboard",        icon: "⬡" },
  { id: "heatmap",      label: "Network Heatmap",  icon: "◈" },
  { id: "changes",      label: "Change Mgmt",      icon: "⟳" },
  { id: "topology",     label: "Topology Map",     icon: "◎" },
  { id: "alarms",       label: "Alarm Feed",       icon: "⚡" },
  { id: "incidents",    label: "Incidents",        icon: "🔥" },
  { id: "predictions",  label: "Predictions",      icon: "◈" },
  { id: "rca",          label: "RCA / PIR",        icon: "⊞" },
  { id: "integrations", label: "Integrations",     icon: "⟳" },
];

const POLL_DOT = {
  idle:      { color: "bg-gray-600",    label: "sim mode" },
  polling:   { color: "bg-yellow-400 animate-pulse", label: "connecting…" },
  connected: { color: "bg-emerald-500", label: "iwr-1 live" },
  error:     { color: "bg-red-500",     label: "poll error" },
};

export default function Sidebar({ page, setPage, criticalCount, pollStatus = "idle", onOpenCopilot, copilotActive }) {
  const dot = POLL_DOT[pollStatus] ?? POLL_DOT.idle;

  return (
    <aside className="w-56 shrink-0 bg-[#0d1017] border-r border-gray-800 flex flex-col min-h-screen">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <span className="text-blue-400 text-xl font-bold">◈</span>
          <span className="text-white font-bold tracking-widest text-sm">OPSAI</span>
        </div>
        <div className="text-[10px] text-gray-500 uppercase tracking-[0.3em] mt-0.5">Network Ops Console</div>
      </div>

      {/* Status bar */}
      <div className="px-4 py-2 border-b border-gray-800 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[11px] text-red-400 font-bold">{criticalCount} CRITICAL</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {PAGES.map((p) => (
          <button
            key={p.id}
            onClick={() => setPage(p.id)}
            className={`nav-item w-full text-left ${page === p.id ? "active" : ""}`}
          >
            <span className="text-base leading-none">{p.icon}</span>
            <span>{p.label}</span>
            {p.id === "alarms" && criticalCount > 0 && (
              <span className="ml-auto bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                {criticalCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Copilot toggle — always visible */}
      <div className="px-2 pb-2">
        <button
          onClick={onOpenCopilot}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all border ${
            copilotActive
              ? "bg-emerald-600/20 border-emerald-500/40 text-emerald-300"
              : "bg-gray-700/20 border-gray-700/40 text-gray-400 hover:text-white hover:border-gray-500/50"
          }`}
        >
          <span className="text-base leading-none">🤖</span>
          <span>OpsAI Copilot</span>
          {copilotActive && (
            <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-800 text-[10px] text-gray-600">
        <div>v1.0.0 · #iwr-1</div>
        <div className="flex items-center gap-1 mt-1">
          <span className={`h-1.5 w-1.5 rounded-full ${dot.color}`} />
          <span className={pollStatus === "connected" ? "text-emerald-600" : ""}>{dot.label}</span>
        </div>
      </div>
    </aside>
  );
}
