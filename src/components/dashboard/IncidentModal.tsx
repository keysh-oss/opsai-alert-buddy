import type { Incident } from "@/lib/mock-data";
import { X, Hash, AlertTriangle, BookOpen } from "lucide-react";
import { useState } from "react";
import { getPrimaryRunbook } from "@/lib/runbooks";
import { RunbookModal } from "./RunbookModal";

const sevColor = {
  P1: "text-[oklch(0.65_0.26_25)] border-[oklch(0.65_0.26_25)]",
  P2: "text-[oklch(0.82_0.18_80)] border-[oklch(0.82_0.18_80)]",
  P3: "text-[oklch(0.85_0.22_155)] border-[oklch(0.85_0.22_155)]",
} as const;

export function IncidentModal({
  incident,
  onClose,
  onNext,
  index,
  total,
}: {
  incident: Incident;
  onClose: () => void;
  onNext: () => void;
  index: number;
  total: number;
}) {
  const [showRunbook, setShowRunbook] = useState(false);
  const runbook = getPrimaryRunbook(incident.title, incident.summary, incident.severity);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
        <div className="panel alarm-pulse w-full max-w-2xl border-[oklch(0.65_0.26_25)] border-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-[oklch(0.65_0.26_25)]/10">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-[oklch(0.65_0.26_25)] blink" />
              <span className="text-xs uppercase tracking-[0.25em] text-[oklch(0.65_0.26_25)] font-bold">
                Incoming Incident · {index + 1}/{total}
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-widest">
                  {incident.id} · {incident.openedAt}
                </div>
                <h2 className="text-lg font-bold mt-1 text-foreground">{incident.title}</h2>
              </div>
              <span className={`text-xs font-bold px-2 py-1 border rounded ${sevColor[incident.severity]}`}>
                {incident.severity}
              </span>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed">{incident.summary}</p>

            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Hash className="h-3 w-3" />
                {incident.channel.replace("#", "")}
              </span>
              <span>reported by {incident.reporter}</span>
              <span className="uppercase tracking-widest text-accent">{incident.status}</span>
            </div>

            {runbook && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 p-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <BookOpen className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-primary">Runbook Available</p>
                    <p className="text-xs text-muted-foreground mt-1">{runbook.title}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRunbook(true)}
                  className="px-2 py-1 text-xs font-medium bg-primary text-primary-foreground rounded hover:opacity-90 transition shrink-0"
                >
                  View
                </button>
              </div>
            )}

            <div className="border-t border-border pt-3">
              <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">
                Slack Timeline
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-2">
                {incident.timeline.map((t, i) => (
                  <div key={i} className="flex gap-3 text-xs">
                    <span className="text-muted-foreground w-12 shrink-0">{t.ts}</span>
                    <span className="text-accent w-24 shrink-0 truncate">@{t.by}</span>
                    <span className="text-foreground/90">{t.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-xs uppercase tracking-widest border border-border rounded hover:bg-secondary transition"
              >
                Acknowledge
              </button>
              {index + 1 < total && (
                <button
                  onClick={onNext}
                  className="px-3 py-1.5 text-xs uppercase tracking-widest bg-primary text-primary-foreground rounded hover:opacity-90 transition"
                >
                  Next Incident →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showRunbook && runbook && (
        <RunbookModal runbook={runbook} onClose={() => setShowRunbook(false)} />
      )}
    </>
  );
}
