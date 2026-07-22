import React, { useState, useEffect } from "react";
import { IWR1_TRANSCRIPT, PIR_TEMPLATE } from "../data/mockData.js";
import SubpopupInfraMatrix from "./SubpopupInfraMatrix.jsx";
import CopilotPanel from "./CopilotPanel.jsx";

const RUNBOOK_STEPS = [
  { title: "Test config syntax & debug mode", cmd: "radiusd -X", desc: "Runs RADIUS in foreground debug mode — verify no parse errors in config." },
  { title: "Scan for double-backslash regressions", cmd: "grep '\\\\\\\\' $(find raddb -type f -print)", desc: "Detects escaped backslash syntax issues that silently break radiusd parsing." },
  { title: "Reload daemon via PID signal", cmd: "kill -HUP $(cat /var/run/radiusd/radiusd.pid)", desc: "Sends SIGHUP to reload configuration without dropping active sessions." },
];

function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="text-[10px] text-gray-500 hover:text-blue-400 transition-colors px-2 py-0.5 border border-gray-700 rounded"
    >
      {copied ? "✓ copied" : "copy"}
    </button>
  );
}

function SubpopupRCA({ onClose }) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 70 }}>
      <div className="modal-box w-full max-w-xl p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-bold text-yellow-400 uppercase tracking-widest">⊞ RCA Correlation — INC-0042</span>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="panel-sm p-3 border-l-4 border-red-500">
            <div className="text-[10px] text-red-400 uppercase tracking-widest mb-1 font-bold">Root Cause Pillar 1 — Missing Index</div>
            <p className="text-gray-300 text-xs leading-relaxed">A missing index required by a database validation trigger designed to block duplicate <code className="bg-gray-800 px-1 rounded text-yellow-300">internal_identity_ip</code> entries. Under elevated load post-CHG-1190, the highly inefficient full-table scan join triggered when volumes passed the latency threshold, blocking all RADIUS orchestration responses.</p>
          </div>
          <div className="panel-sm p-3 border-l-4 border-orange-500">
            <div className="text-[10px] text-orange-400 uppercase tracking-widest mb-1 font-bold">Root Cause Pillar 2 — Update Lock Contention</div>
            <p className="text-gray-300 text-xs leading-relaxed">A new session ID sequence number assignment query performed poorly under production workloads, acquiring an <strong>update lock</strong> within an already-locked table context (shared lock from identity trigger). This caused lock queue escalation to <strong>&gt;70 blocked DB processes</strong>, starving RADIUS of database access.</p>
          </div>
          <div className="panel-sm p-3 border-l-4 border-yellow-500">
            <div className="text-[10px] text-yellow-400 uppercase tracking-widest mb-1 font-bold">Headline Symptom</div>
            <p className="text-gray-300 text-xs leading-relaxed">"Excessive delays on RADIUS event handling (specifically Accounting Starts reaching the Orchestration Server), resulting in Access-Rejects and 'User Already Logged In' UX faults due to timeouts."</p>
          </div>
        </div>
        <button onClick={onClose} className="btn-ghost mt-4 w-full">Close</button>
      </div>
    </div>
  );
}

function SubpopupChange({ onClose }) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 70 }}>
      <div className="modal-box w-full max-w-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-bold text-blue-400 uppercase tracking-widest">⟳ Previous Day Change — CHG-1190</span>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
        </div>
        <div className="panel-sm p-4 border-l-4 border-blue-500 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-gray-500">Change ID</span><span className="text-white font-bold">CHG-1190</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Timestamp</span><span className="text-gray-300">2026-07-20 22:15 UTC</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Author</span><span className="text-blue-400">Keyur</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Impact</span><span className="badge-critical">High</span>
          </div>
          <div className="pt-2 border-t border-gray-700">
            <div className="text-gray-500 mb-1">Description</div>
            <p className="text-yellow-300 leading-relaxed">Migration of AT&T APN traffic to Distributed Edge (DE) topology via Gateway 4 deployment.</p>
          </div>
          <div className="pt-2 border-t border-gray-700">
            <div className="text-gray-500 mb-1">Correlation</div>
            <p className="text-gray-300 leading-relaxed">This change elevated aggregate RADIUS load on DB-PROD-02 past the threshold that exposed the missing index and update lock contention, triggering INC-0042.</p>
          </div>
        </div>
        <button onClick={onClose} className="btn-ghost mt-4 w-full">Close</button>
      </div>
    </div>
  );
}

function PIRModal({ onClose }) {
  const [transcript, setTranscript] = useState(IWR1_TRANSCRIPT);
  const [pirDoc, setPirDoc] = useState(null);

  return (
    <div className="modal-backdrop" style={{ zIndex: 80 }}>
      <div className="modal-box w-full max-w-3xl p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm font-bold text-emerald-400 uppercase tracking-widest">📋 Generate PIR from #iwr-1 Transcript</span>
          <button onClick={onClose} className="text-gray-500 hover:text-white text-lg">✕</button>
        </div>

        {!pirDoc ? (
          <>
            <p className="text-xs text-gray-400 mb-3">Review the live transcript from <span className="text-blue-400">#iwr-1</span> before generating the PIR document:</p>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="w-full h-52 bg-[#0a0d14] border border-gray-700 rounded-lg p-3 text-xs text-green-400 font-mono resize-none focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={() => setPirDoc(PIR_TEMPLATE(transcript))}
              className="btn-primary w-full mt-4"
            >
              Generate New PIR from Chat History
            </button>
          </>
        ) : (
          <>
            <div className="text-[11px] text-emerald-400 mb-2 font-bold">✓ PIR document generated</div>
            <pre className="w-full h-96 bg-[#0a0d14] border border-gray-700 rounded-lg p-3 text-xs text-gray-300 overflow-auto whitespace-pre-wrap font-mono">
              {pirDoc}
            </pre>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => { const b = new Blob([pirDoc], { type: "text/markdown" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "PIR-INC-0042.md"; a.click(); }}
                className="btn-primary flex-1"
              >
                Download PIR.md
              </button>
              <button onClick={() => setPirDoc(null)} className="btn-ghost">Re-edit</button>
              <button onClick={onClose} className="btn-ghost">Close</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const STATUS_BADGE = {
  open:          { label: "OPEN",          cls: "bg-red-500/20 text-red-400 border-red-500/40" },
  investigating: { label: "INVESTIGATING", cls: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40" },
  resolved:      { label: "RESOLVED",      cls: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" },
};

export default function IncidentCascade({ incident, onResolve, onClose, onStatusChange }) {
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState(incident?.status ?? "open");
  const [showRCA, setShowRCA] = useState(false);
  const [showChange, setShowChange] = useState(false);
  const [showInfra, setShowInfra] = useState(false);
  const [showPIR, setShowPIR] = useState(false);
  const [showCopilot, setShowCopilot] = useState(false);
  const [runbookDone, setRunbookDone] = useState({});

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 400);
    const t2 = setTimeout(() => setStep(2), 900);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  const handleAcknowledge = () => {
    setStatus("investigating");
    onStatusChange?.(incident?.id, "investigating");
  };

  const handleResolve = () => {
    setStatus("resolved");
    onStatusChange?.(incident?.id, "resolved");
    onResolve?.();
    setShowPIR(true);
  };

  const isReal      = incident?.source === "slack-real";
  const isGrafana   = incident?.sourceApp === "Grafana";
  const incidentSummary = incident?.summary ?? "RADIUS accounting starts failing — Access-Reject cascade on Liberty APN. Missing DB index + update lock contention on session ID sequence table.";
  const incidentTitle   = incident?.title   ?? "P1 — Loss of RADIUS traffic for Liberty APN";
  const incidentTime    = incident?.openedAt ?? new Date().toUTCString();
  const incidentId      = incident?.id       ?? "INC-????";
  const assignee        = incident?.assignee ?? "Anand";
  const channel         = incident?.channel  ?? "#iwr-1";

  return (
    <>
      {/* Main incident modal — side-by-side with copilot when open */}
      <div className="modal-backdrop" style={{ zIndex: 60 }}>
        <div className={`flex gap-4 w-full max-w-5xl transition-all duration-300 ${showCopilot ? "" : "justify-center"}`}>
        <div className="modal-box flex-1 max-w-3xl p-0 overflow-hidden flex flex-col" style={{ maxHeight: "90vh" }}>
          {/* Header */}
          <div className="bg-gradient-to-r from-red-900/60 to-gray-900 px-6 py-4 border-b border-red-700/50">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="badge-critical animate-pulse">P1 · CRITICAL</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${STATUS_BADGE[status].cls}`}>
                    {STATUS_BADGE[status].label}
                  </span>
                  <span className="text-[10px] text-gray-500">{incidentId} · {channel}</span>
                  {isReal && (
                    <span className="text-[10px] text-emerald-500 font-mono">⚡ iwr-1 live</span>
                  )}
                  {isGrafana && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-orange-500/20 text-orange-400 border-orange-500/40">◈ Grafana</span>
                  )}
                </div>
                <h2 className="text-lg font-bold text-white">{incidentTitle}</h2>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                  <span>🕐 {incidentTime}</span>
                  <span className="text-blue-400 font-bold">Primary On-Call: <span className="text-white">{assignee}</span></span>
                </div>
              </div>
              <button onClick={onClose} className="text-gray-500 hover:text-white ml-4 shrink-0">✕</button>
            </div>
          </div>

          {/* Scrollable body — header and actions stay pinned */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Summary — real Slack text when available */}
            <div className="panel-sm p-3 text-xs text-gray-300 leading-relaxed border-l-4 border-red-500 whitespace-pre-wrap">
              {incidentSummary}
            </div>

            {/* Runbook */}
            {step >= 1 && (
              <div className="animate-fade-in">
                <div className="text-[11px] text-blue-400 uppercase tracking-widest font-bold mb-2">⚙ Runbook Automation Module</div>
                <div className="space-y-2">
                  {RUNBOOK_STEPS.map((s, i) => (
                    <div key={i} className={`panel-sm p-3 transition-all ${runbookDone[i] ? "opacity-50" : ""}`}>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-xs text-gray-300 font-medium">{i + 1}. {s.title}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <CopyBtn text={s.cmd} />
                          <button
                            onClick={() => setRunbookDone(p => ({ ...p, [i]: !p[i] }))}
                            className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${runbookDone[i] ? "border-emerald-500 text-emerald-400" : "border-gray-600 text-gray-500 hover:border-gray-400"}`}
                          >
                            {runbookDone[i] ? "✓ done" : "mark done"}
                          </button>
                        </div>
                      </div>
                      <code className="block terminal p-2 text-[11px] text-yellow-300 mb-1">{s.cmd}</code>
                      <p className="text-[11px] text-gray-500">{s.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Contextual sub-popup launchers */}
            {step >= 2 && (
              <div className="animate-fade-in">
                <div className="text-[11px] text-purple-400 uppercase tracking-widest font-bold mb-2">◈ Contextual Correlations</div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => setShowRCA(true)} className="panel-sm p-3 text-left hover:border-yellow-500/50 transition-colors group">
                    <div className="text-[10px] text-yellow-400 font-bold uppercase tracking-widest mb-1">Sub-popup A</div>
                    <div className="text-xs text-gray-300 group-hover:text-white">RCA/PIR Correlation →</div>
                    <div className="text-[10px] text-gray-500">Missing index · Lock contention</div>
                  </button>
                  <button onClick={() => setShowChange(true)} className="panel-sm p-3 text-left hover:border-blue-500/50 transition-colors group">
                    <div className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">Sub-popup B</div>
                    <div className="text-xs text-gray-300 group-hover:text-white">Historical Delta Change →</div>
                    <div className="text-[10px] text-gray-500">CHG-1190 · AT&T APN migration</div>
                  </button>
                  <button onClick={() => setShowInfra(true)} className="panel-sm p-3 text-left hover:border-cyan-500/50 transition-colors group">
                    <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest mb-1">Sub-popup C</div>
                    <div className="text-xs text-gray-300 group-hover:text-white">Target Infra Matrix →</div>
                    <div className="text-[10px] text-gray-500">AAA-LAX01-01/02 · Live HA</div>
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Pinned action bar — always visible regardless of scroll position */}
          <div className="flex flex-wrap gap-2 px-6 py-3 border-t border-gray-800 bg-[#161b27] shrink-0">
            <button
              onClick={handleAcknowledge}
              disabled={status !== "open"}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                status === "investigating"
                  ? "border-yellow-500/50 text-yellow-300 bg-yellow-500/10 cursor-default"
                  : status === "resolved"
                  ? "border-gray-700 text-gray-600 cursor-not-allowed"
                  : "btn-primary"
              }`}
            >
              {status === "investigating" ? "✓ Acknowledged" : status === "resolved" ? "Acknowledged" : "Acknowledge"}
            </button>
            <button
              onClick={handleResolve}
              disabled={status === "resolved"}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                status === "resolved"
                  ? "bg-emerald-700/30 text-emerald-600 border border-emerald-700/30 cursor-default"
                  : "btn-success"
              }`}
            >
              {status === "resolved" ? "✓ Resolved" : "Resolve"}
            </button>
            <button
              onClick={() => setShowCopilot(p => !p)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${showCopilot ? "border-emerald-500/50 text-emerald-400 bg-emerald-500/10" : "border-gray-600 text-gray-400 hover:text-white bg-gray-700/30"}`}
            >
              🤖 Copilot
            </button>
            <button onClick={onClose} className="btn-ghost ml-auto">Dismiss</button>
          </div>
        </div>

        {/* Copilot sidebar panel */}
        {showCopilot && (
          <div className="modal-box w-80 p-0 overflow-hidden flex flex-col" style={{ height: "80vh" }}>
            <CopilotPanel incidentContext={incident} />
          </div>
        )}
        </div>
      </div>

      {showRCA   && <SubpopupRCA    onClose={() => setShowRCA(false)} />}
      {showChange && <SubpopupChange onClose={() => setShowChange(false)} />}
      {showInfra && <SubpopupInfraMatrix onClose={() => setShowInfra(false)} />}
      {showPIR   && <PIRModal       onClose={() => { setShowPIR(false); onClose(); }} />}
    </>
  );
}
