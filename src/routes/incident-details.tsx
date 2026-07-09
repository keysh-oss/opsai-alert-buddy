import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { X, Hash, AlertTriangle, BookOpen, ExternalLink } from "lucide-react";
import { getSlackIncidents, SLACK_WORKSPACE_URL } from "@/lib/slack.functions";
import { getPrimaryRunbook } from "@/lib/runbooks";
import { RunbookModal } from "@/components/dashboard/RunbookModal";

const incidentsQuery = queryOptions({
  queryKey: ["slack-incidents"],
  queryFn: () => getSlackIncidents(),
  refetchInterval: 30000,
});

const sevColor = {
  P1: "text-[oklch(0.65_0.26_25)] border-[oklch(0.65_0.26_25)]",
  P2: "text-[oklch(0.82_0.18_80)] border-[oklch(0.82_0.18_80)]",
  P3: "text-[oklch(0.85_0.22_155)] border-[oklch(0.85_0.22_155)]",
} as const;

export const Route = createFileRoute("/incident-details")({
  component: IncidentDetailsPage,
});

function IncidentDetailsPage() {
  const [showRunbook, setShowRunbook] = useState(false);
  const [incidentId, setIncidentId] = useState<string | null>(null);
  
  const { data } = useSuspenseQuery(incidentsQuery);
  const incident = data.incidents.find((i) => i.id === incidentId);

  useEffect(() => {
    // Get incident ID from URL query params
    const params = new URLSearchParams(window.location.search);
    setIncidentId(params.get("id"));
  }, []);

  if (!incident) {
    return (
      <div className="min-h-screen p-4 bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Incident not found</p>
          <button
            onClick={() => window.close()}
            className="mt-4 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded hover:opacity-90 transition"
          >
            Close Window
          </button>
        </div>
      </div>
    );
  }

  const runbook = getPrimaryRunbook(incident.title, incident.summary, incident.severity);

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 bg-background">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">Incident Details</h1>
          <button
            onClick={() => window.close()}
            className="text-muted-foreground hover:text-foreground transition p-1"
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Main Card */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-border bg-secondary/40">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <div className="text-sm text-muted-foreground uppercase tracking-widest">
                  {incident.id} · {incident.openedAt}
                </div>
                <h2 className="text-2xl font-bold mt-2 text-foreground">{incident.title}</h2>
              </div>
              <span className={`text-sm font-bold px-3 py-1 border rounded ${sevColor[incident.severity]}`}>
                {incident.severity}
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Hash className="h-4 w-4" />
                {incident.channel.replace("#", "")}
              </span>
              <span>reported by {incident.reporter}</span>
              <a
                href={SLACK_WORKSPACE_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                View in Slack
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Status */}
            <div className="rounded-lg bg-secondary/40 p-4">
              <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Status</div>
              <div className="text-lg font-semibold text-accent uppercase tracking-widest">
                {incident.status}
              </div>
            </div>

            {/* Summary */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Summary</h3>
              <p className="text-sm text-muted-foreground leading-relaxed bg-secondary/20 p-4 rounded-lg">
                {incident.summary}
              </p>
            </div>

            {/* Runbook Section */}
            {runbook && (
              <div className="rounded-lg border border-primary/30 bg-primary/10 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <BookOpen className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <div>
                      <h3 className="text-sm font-semibold text-primary">Runbook Available</h3>
                      <p className="text-xs text-muted-foreground mt-1">{runbook.title}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowRunbook(true)}
                    className="px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded hover:opacity-90 transition shrink-0"
                  >
                    View Runbook
                  </button>
                </div>
              </div>
            )}

            {/* Timeline */}
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-3">Slack Timeline</h3>
              <div className="space-y-3 bg-secondary/20 p-4 rounded-lg max-h-96 overflow-y-auto">
                {incident.timeline.map((t, i) => (
                  <div key={i} className="flex gap-4 text-sm pb-3 border-b border-border/40 last:border-0 last:pb-0">
                    <div className="w-16 shrink-0">
                      <span className="text-xs text-muted-foreground font-mono">{t.ts}</span>
                    </div>
                    <div className="flex-1">
                      <div className="text-xs font-medium text-accent mb-1">@{t.by}</div>
                      <p className="text-sm text-foreground">{t.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border bg-secondary/20 flex justify-end gap-2">
            <button
              onClick={() => window.close()}
              className="px-4 py-2 text-sm font-medium bg-secondary border border-border rounded hover:bg-secondary/80 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {showRunbook && runbook && (
        <RunbookModal runbook={runbook} onClose={() => setShowRunbook(false)} />
      )}
    </div>
  );
}
