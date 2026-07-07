import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Activity, Hash, Radio, FileText, History, AlertTriangle } from "lucide-react";
import { StatusCard } from "@/components/dashboard/StatusCard";
import { IncidentModal } from "@/components/dashboard/IncidentModal";
import { metrics, historicIncidents, pirRca } from "@/lib/mock-data";
import { getSlackIncidents } from "@/lib/slack.functions";

const incidentsQuery = queryOptions({
  queryKey: ["slack-incidents"],
  queryFn: () => getSlackIncidents(),
  refetchInterval: 15000,
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "OPSAI Dashboard — Network Operations Console" },
      {
        name: "description",
        content:
          "Real-time OPSAI operations dashboard: RADIUS, BGP, APN, packet loss, historic incidents, and PIR/RCA tracking.",
      },
      { property: "og:title", content: "OPSAI Dashboard" },
      { property: "og:description", content: "Network operations console for OPSAI." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(incidentsQuery),
  errorComponent: ({ error }) => (
    <div className="p-6 text-sm text-destructive">Failed to load dashboard: {error.message}</div>
  ),
  notFoundComponent: () => <div className="p-6 text-sm">Not found.</div>,
  component: Dashboard,
});


const sevBadge = {
  P1: "text-[oklch(0.65_0.26_25)] border-[oklch(0.65_0.26_25)]",
  P2: "text-[oklch(0.82_0.18_80)] border-[oklch(0.82_0.18_80)]",
  P3: "text-[oklch(0.85_0.22_155)] border-[oklch(0.85_0.22_155)]",
} as const;

function Dashboard() {
  const [now, setNow] = useState(new Date());
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const alertedRef = useRef<Set<string>>(new Set());

  const { data } = useSuspenseQuery(incidentsQuery);
  const liveIncidents = data.incidents;
  const channelLabel = data.channel;

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  // Auto-popup when a new incident arrives from Slack
  useEffect(() => {
    if (activeIndex !== null) return;
    const idx = liveIncidents.findIndex(
      (inc) => !alertedRef.current.has(inc.id) && !seen.has(inc.id),
    );
    if (idx >= 0) {
      alertedRef.current.add(liveIncidents[idx].id);
      setActiveIndex(idx);
    }
  }, [liveIncidents, activeIndex, seen]);

  const dismiss = () => {
    if (activeIndex !== null && liveIncidents[activeIndex]) {
      setSeen((s) => new Set(s).add(liveIncidents[activeIndex].id));
    }
    setActiveIndex(null);
  };
  const nextIncident = () => {
    if (activeIndex !== null && activeIndex + 1 < liveIncidents.length) {
      setSeen((s) => new Set(s).add(liveIncidents[activeIndex].id));
      setActiveIndex(activeIndex + 1);
    }
  };

  const activeCount = liveIncidents.length;


  return (
    <div className="min-h-screen text-foreground">
      {/* Header */}
      <header className="border-b border-border panel rounded-none">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded bg-primary/10 border border-primary/40 flex items-center justify-center">
              <Radio className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-[0.25em] uppercase">
                OPSAI <span className="text-primary">Dashboard</span>
              </h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest">
                Network Operations Console · v1.0
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <div className="flex items-center gap-2">
              <span className="status-dot bg-primary blink" />
              <span className="text-muted-foreground uppercase tracking-widest">Live</span>
            </div>
            <div className="text-muted-foreground tabular-nums">
              {now.toISOString().replace("T", " ").slice(0, 19)} UTC
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Status grid */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground flex items-center gap-2">
              <Activity className="h-3 w-3" /> System Health
            </h2>
            <span className="text-[10px] text-muted-foreground">Refreshed every 5s</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {metrics.map((m) => (
              <StatusCard key={m.label} field={m} />
            ))}
          </div>
        </section>

        {/* Slack feed + Active incidents */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="panel p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground flex items-center gap-2">
                <Hash className="h-3 w-3" /> {channelLabel.replace(/^#/, "")} · live feed
              </h2>
              <span className="text-[10px] text-primary">
                {activeCount} active · {seen.size} ack'd
              </span>
            </div>
            <div className="space-y-2">
              {data.error && (
                <div className="flex items-center gap-2 text-[11px] text-destructive border border-destructive/40 bg-destructive/5 rounded px-3 py-2">
                  <AlertTriangle className="h-3 w-3" />
                  Slack: {data.error}
                </div>
              )}
              {liveIncidents.length === 0 && !data.error && (
                <div className="text-[11px] text-muted-foreground px-3 py-6 text-center border border-dashed border-border rounded">
                  No messages in {channelLabel} yet.
                </div>
              )}
              {liveIncidents.map((inc, i) => {
                const isSeen = seen.has(inc.id);
                return (
                  <button
                    key={inc.id}
                    onClick={() => setActiveIndex(i)}
                    className="w-full text-left flex items-center gap-3 px-3 py-2 rounded border border-border hover:bg-secondary/50 transition"
                  >
                    <span
                      className={`status-dot ${
                        inc.severity === "P1"
                          ? "bg-[oklch(0.65_0.26_25)]"
                          : "bg-[oklch(0.82_0.18_80)]"
                      } ${!isSeen ? "blink" : ""}`}
                    />
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 border rounded ${sevBadge[inc.severity]}`}>
                      {inc.severity}
                    </span>
                    <span className="text-xs text-muted-foreground w-20 shrink-0">{inc.id}</span>
                    <span className="text-sm flex-1 truncate">{inc.title}</span>
                    <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                      {inc.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel p-4">
            <h2 className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3 flex items-center gap-2">
              <FileText className="h-3 w-3" /> PIR / RCA
            </h2>
            <div className="space-y-3">
              {pirRca.map((p) => (
                <div key={p.id} className="border border-border rounded p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">{p.id}</span>
                    <span className="text-[10px] text-accent uppercase tracking-widest">{p.status}</span>
                  </div>
                  <div className="text-xs font-semibold mt-1">{p.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                    {p.summary}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-2">owner · {p.owner}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Historic incidents */}
        <section className="panel p-4">
          <h2 className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-3 flex items-center gap-2">
            <History className="h-3 w-3" /> Historic Incidents
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground uppercase tracking-widest text-[10px] border-b border-border">
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Severity</th>
                  <th className="py-2 pr-4">Duration</th>
                </tr>
              </thead>
              <tbody>
                {historicIncidents.map((h) => (
                  <tr key={h.id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="py-2 pr-4 text-muted-foreground">{h.id}</td>
                    <td className="py-2 pr-4 tabular-nums">{h.date}</td>
                    <td className="py-2 pr-4">{h.title}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 border rounded ${
                          sevBadge[h.severity as keyof typeof sevBadge]
                        }`}
                      >
                        {h.severity}
                      </span>
                    </td>
                    <td className="py-2 pr-4 tabular-nums text-muted-foreground">{h.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="text-center text-[10px] text-muted-foreground uppercase tracking-[0.3em] py-4">
          OPSAI · Ops Intelligence · pulling from {channelLabel} via Slack API
        </footer>
      </main>

      {activeIndex !== null && (
        <IncidentModal
          incident={liveIncidents[activeIndex]}
          onClose={dismiss}
          onNext={nextIncident}
          index={activeIndex}
          total={liveIncidents.length}
        />
      )}
    </div>
  );
}
