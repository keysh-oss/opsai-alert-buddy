import React, { useState, useRef, useEffect } from "react";

// Telemetry snapshot that the copilot can reference
const TELEMETRY = {
  "AAA-LAX01-01": { ip: "10.124.44.11", ha: "ACTIVE",  cpu: 77, sessions: 89431, pps: 142380, status: "DEGRADED" },
  "AAA-LAX01-02": { ip: "10.124.44.12", ha: "STANDBY", cpu: 22, sessions: 1244,  pps: 3200,   status: "HEALTHY"  },
};

const RESPONSES = [
  {
    patterns: ["server availability", "check server", "device status", "health"],
    answer: () =>
      `Device status summary:\n` +
      Object.entries(TELEMETRY).map(([n, d]) =>
        `• ${n} (${d.ip}) — HA: ${d.ha} · Status: ${d.status} · CPU: ${d.cpu}%`
      ).join("\n"),
  },
  {
    patterns: ["radius traffic", "radius flow", "aaa traffic", "accounting"],
    answer: () =>
      `RADIUS traffic indicators:\n` +
      `• AAA-LAX01-01: ${TELEMETRY["AAA-LAX01-01"].pps.toLocaleString()} pps (HA ACTIVE — Liberty APN primary path)\n` +
      `• AAA-LAX01-02: ${TELEMETRY["AAA-LAX01-02"].pps.toLocaleString()} pps (HA STANDBY — minimal load)\n` +
      `INC-0042 context: Access-Reject storm cleared · Accounting starts recovering.`,
  },
  {
    patterns: ["session load", "active sessions", "user sessions"],
    answer: () =>
      `Active session loads:\n` +
      `• AAA-LAX01-01 — ${TELEMETRY["AAA-LAX01-01"].sessions.toLocaleString()} sessions · ${TELEMETRY["AAA-LAX01-01"].cpu}% CPU\n` +
      `• AAA-LAX01-02 — ${TELEMETRY["AAA-LAX01-02"].sessions.toLocaleString()} sessions · ${TELEMETRY["AAA-LAX01-02"].cpu}% CPU`,
  },
  {
    patterns: ["ha state", "high availability", "failover", "standby"],
    answer: () =>
      `HA state matrix:\n` +
      `• AAA-LAX01-01 → ACTIVE  (primary auth routing · Liberty APN)\n` +
      `• AAA-LAX01-02 → STANDBY (hot standby · ready for automatic failover)\n` +
      `No failover event detected in current incident window.`,
  },
  {
    patterns: ["cpu", "utilisation", "utilization", "load"],
    answer: () =>
      `CPU utilisation:\n` +
      `• AAA-LAX01-01: ${TELEMETRY["AAA-LAX01-01"].cpu}% — elevated, post-incident load\n` +
      `• AAA-LAX01-02: ${TELEMETRY["AAA-LAX01-02"].cpu}% — nominal standby load`,
  },
  {
    patterns: ["rca", "root cause", "cause"],
    answer: () =>
      `RCA summary — INC-0042:\n` +
      `1. Missing index on internal_identity_ip validation trigger → full table scan under load\n` +
      `2. Update lock contention on session ID sequence table → >70 blocked DB processes\n` +
      `Trigger: CHG-1190 (AT&T APN DE migration) elevated RADIUS load past threshold.`,
  },
  {
    patterns: ["runbook", "remediation", "fix", "steps"],
    answer: () =>
      `Active runbook steps:\n` +
      `1. radiusd -X  →  debug config syntax\n` +
      `2. grep '\\\\\\\\' $(find raddb -type f)  →  scan for backslash regressions\n` +
      `3. kill -HUP $(cat /var/run/radiusd/radiusd.pid)  →  reload daemon\n` +
      `Assigned: Anand · Status: in-progress`,
  },
  {
    patterns: ["assignee", "on-call", "engineer", "who"],
    answer: () =>
      `On-call assignment — INC-0042:\n` +
      `• Primary on-call: Anand\n` +
      `• Channel: #iwr-1\n` +
      `• Opened: 2026-07-21 09:14 UTC`,
  },
  {
    patterns: ["change", "chg", "delta"],
    answer: () =>
      `Previous day delta — CHG-1190:\n` +
      `Migration of AT&T APN traffic to Distributed Edge topology via Gateway 4.\n` +
      `Author: Keyur · Impact: High · Status: Completed\n` +
      `This change elevated DB-PROD-02 load and exposed missing index + lock contention.`,
  },
];

function FALLBACK(query) {
  return `No telemetry match for "${query}".\nTry: "check server availability", "show RADIUS traffic flow", "HA state", "RCA", or "runbook steps".`;
}

function resolve(query) {
  const lower = query.toLowerCase();
  for (const rule of RESPONSES) {
    if (rule.patterns.some(p => lower.includes(p))) return rule.answer();
  }
  return FALLBACK(query);
}

export default function CopilotPanel({ incidentContext }) {
  const [messages, setMessages] = useState([
    {
      role: "system",
      text: `OpsAI Copilot ready. Incident context loaded: ${incidentContext?.incidentId ?? "INC-0042"} · Assignee: ${incidentContext?.assignee ?? "Anand"}.`,
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const send = () => {
    const q = input.trim();
    if (!q) return;
    const userMsg  = { role: "user", text: q };
    const botMsg   = { role: "bot",  text: resolve(q) };
    setMessages(prev => [...prev, userMsg, botMsg]);
    setInput("");
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const roleStyle = {
    system: "text-gray-500 italic",
    user:   "text-blue-300 text-right",
    bot:    "text-emerald-300",
  };

  return (
    <div className="flex flex-col h-full bg-[#10141e] border-l border-gray-800">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-800 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">OpsAI Copilot</span>
        <span className="ml-auto text-[10px] text-gray-600">INC-0042 · #iwr-1</span>
      </div>

      {/* Message log */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-xs">
        {messages.map((m, i) => (
          <div key={i} className={`${roleStyle[m.role]} whitespace-pre-wrap leading-relaxed`}>
            {m.role === "user" && (
              <span className="text-[10px] text-gray-600 block mb-0.5 text-right">you</span>
            )}
            {m.role === "bot" && (
              <span className="text-[10px] text-gray-600 block mb-0.5">copilot</span>
            )}
            {m.text}
          </div>
        ))}
      </div>

      {/* Quick prompts */}
      <div className="px-4 pb-2 flex flex-wrap gap-1">
        {["Check server availability", "Show RADIUS traffic flow", "HA state", "RCA summary"].map(p => (
          <button
            key={p}
            onClick={() => { setInput(p); }}
            className="text-[10px] px-2 py-0.5 rounded border border-gray-700 text-gray-500 hover:text-blue-400 hover:border-blue-700 transition-colors"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input row */}
      <div className="px-4 pb-4 flex gap-2">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder="Query the incident environment…"
          className="flex-1 bg-[#1c2333] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-600"
        />
        <button
          onClick={send}
          disabled={!input.trim()}
          className="btn-primary py-2 px-3 disabled:opacity-30"
        >
          ↵
        </button>
      </div>
    </div>
  );
}
