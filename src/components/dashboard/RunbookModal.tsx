import { X, BookOpen, ExternalLink } from "lucide-react";
import type { Runbook } from "@/lib/runbooks";

export function RunbookModal({
  runbook,
  onClose,
}: {
  runbook: Runbook;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-lg overflow-hidden bg-card border border-border shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/40">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">{runbook.title}</h2>
              <p className="text-xs text-muted-foreground uppercase tracking-widest mt-0.5">
                Runbook · {runbook.faultTypes.join(" / ")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={runbook.confluenceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded hover:opacity-90 transition"
            >
              Open in Confluence
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition p-1"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content - Iframe to Confluence */}
        <div className="relative h-[calc(90vh-80px)] bg-background">
          <iframe
            src={runbook.confluenceUrl}
            className="w-full h-full border-0"
            title={runbook.title}
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-top-navigation"
          />
          
          {/* Note overlay on top if needed */}
          <div className="absolute top-4 left-4 right-4 bg-background/90 border border-primary/30 rounded-lg px-4 py-3 pointer-events-none">
            <p className="text-xs text-muted-foreground">
              📖 This runbook has been automatically selected based on the incident fault type. Use the steps below to troubleshoot and resolve.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
