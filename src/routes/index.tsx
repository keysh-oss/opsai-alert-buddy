import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bell,
  Flame,
  History,
  Radio,
  Search,
  Signal,
  TrendingDown,
  TrendingUp,
  Wifi,
  Zap,
} from "lucide-react";
import { IncidentModal } from "@/components/dashboard/IncidentModal";
import { metrics, historicIncidents, pirRca, type Incident } from "@/lib/mock-data";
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
          "Real-time OPSAI operations dashboard: RADIUS, BGP, APN, packet loss, ongoing and latest incidents, historic incidents, and PIR/RCA.",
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

const sevStyles = {
  P1: {
    badge: "bg-[oklch(0.65_0.26_25)]/15 text-[oklch(0.78_0.22_25)] border-[oklch(0.65_0.26_25)]/40",
    dot: "bg-[oklch(0.72_0.24_25)]",
  },
  P2: {
    badge: "bg-[oklch(0.82_0.18_80)]/15 text-[oklch(0.85_0.18_80)] border-[oklch(0.82_0.18_80)]/40",
    dot: "bg-[oklch(0.82_0.18_80)]",
  },
  P3: {
    badge: "bg-[oklch(0.85_0.22_155)]/15 text-[oklch(0.85_0.22_155)] border-[oklch(0.85_0.22_155)]/40",
    dot: "bg-[oklch(0.85_0.22_155)]",
  },
} as const;

const metricIcon: Record<string, typeof Wifi> = {
  "RADIUS Status": Signal,
  "BGP Status": Radio,
  "APN / Name": Wifi,
  "Packet Loss": Zap,
};

const statusPill = {
  ok: "bg-[oklch(0.85_0.22_155)] text-[oklch(0.15_0.02_250)]",
  warn: "bg-[oklch(0.82_0.18_80)] text-[oklch(0.15_0.02_250)]",
  crit: "bg-[oklch(0.65_0.26_25)] text-white",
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

  const ongoing = liveIncidents.filter((i) => i.status !== "resolved");
  const latest: Incident | undefined = liveIncidents[0];
  const p1Count = liveIncidents.filter((i) => i.severity === "P1").length;
  const openCount = ongoing.length;
  const ackCount = seen.size;

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 bg-background">
      <div className="max-w-[1400px] mx-auto panel p-5 sm:p-7 lg:p-9 space-y-7">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center">
              <Radio className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold tracking-tight">
                OPSAI<span className="text-primary">.</span>Dashboard
              </div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
                Network Operations Console
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-secondary/60 p-1">
            {["Overview", "Incidents", "Metrics", "History", "Teams"].map((t, i) => (
              <button
                key={t}
                className={`px-4 py-1.5 rounded-full text-xs transition ${
                  i === 0
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button className="h-9 w-9 rounded-full bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground">
              <Search className="h-4 w-4" />
            </button>
            <button className="h-9 w-9 rounded-full bg-secondary/60 flex items-center justify-center text-muted-foreground hover:text-foreground relative">
              <Bell className="h-4 w-4" />
              {openCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-destructive text-[9px] font-bold text-white flex items-center justify-center">
                  {openCount}
                </span>
              )}
            </button>
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent" />
          </div>
        </header>

        {/* Welcome + hero stats */}
        <section className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
              Welcome in, <span className="text-muted-foreground">NOC Ops</span>
            </h1>
            <div className="mt-4 flex flex-wrap gap-2">
              {metrics.map((m) => (
                <div key={m.label} className="flex flex-col gap-1.5">
                  <span className="text-[10px] text-muted-foreground uppercase tracking-widest px-1">
                    {m.label}
                  </span>
                  <span
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold ${statusPill[m.status]}`}
                  >
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-8">
            <HeroStat
              label="Critical P1"
              value={p1Count}
              trend={p1Count > 0 ? "up" : "down"}
              trendLabel={p1Count > 0 ? "+active" : "clear"}
            />
            <HeroStat
              label="Ongoing"
              value={openCount}
              trend={openCount > 0 ? "up" : "down"}
              trendLabel={`${openCount} open`}
            />
            <HeroStat
              label="Acknowledged"
              value={ackCount}
              trend="down"
              trendLabel="today"
            />
          </div>
        </section>

        {/* Row 1: Ongoing incidents · Latest incident · PIR/RCA */}
        <section className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr_1fr] gap-4">
          {/* Ongoing */}
          <div className="rounded-[var(--radius)] bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Ongoing incidents</h2>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
                {ongoing.length} active
              </span>
            </div>
            <div className="space-y-2">
              {ongoing.length === 0 && (
                <EmptyRow label="No ongoing incidents." />
              )}
              {ongoing.slice(0, 4).map((inc, i) => {
                const idxInFeed = liveIncidents.findIndex((x) => x.id === inc.id);
                return (
                  <button
                    key={inc.id}
                    onClick={() => setActiveIndex(idxInFeed)}
                    className="w-full text-left rounded-2xl bg-secondary/40 hover:bg-secondary/70 transition p-3 flex items-center gap-3"
                  >
                    <span className={`h-8 w-8 rounded-full flex items-center justify-center ${sevStyles[inc.severity].dot}/20`}>
                      <Flame className="h-4 w-4 text-foreground" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{inc.title}</div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">
                        {inc.id} · {inc.status}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sevStyles[inc.severity].badge}`}
                    >
                      {inc.severity}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Latest incident */}
          <div className="rounded-[var(--radius)] bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Latest incident</h2>
              <span className="text-[10px] text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                <span className={`status-dot bg-primary ${latest ? "blink" : ""}`} />
                {channelLabel.replace(/^#/, "")}
              </span>
            </div>
            {data.error && (
              <div className="flex items-center gap-2 text-[11px] text-destructive border border-destructive/40 bg-destructive/5 rounded-2xl px-3 py-2 mb-3">
                <AlertTriangle className="h-3 w-3" />
                Slack: {data.error}
              </div>
            )}
            {!latest && !data.error && <EmptyRow label={`No messages in ${channelLabel} yet.`} />}
            {latest && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground uppercase tracking-widest">
                      {latest.id} · {latest.openedAt}
                    </div>
                    <div className="text-lg font-semibold leading-snug mt-1">
                      {latest.title}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-1 rounded-full border ${sevStyles[latest.severity].badge}`}
                  >
                    {latest.severity}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {latest.summary}
                </p>
                <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <span>reporter · {latest.reporter}</span>
                  <span>·</span>
                  <span className="text-accent">{latest.status}</span>
                </div>
                <button
                  onClick={() => setActiveIndex(0)}
                  className="w-full rounded-full bg-primary text-primary-foreground text-xs font-semibold py-2.5 hover:opacity-90 transition"
                >
                  Open incident
                </button>
              </div>
            )}
          </div>

          {/* PIR / RCA */}
          <div className="rounded-[var(--radius)] bg-gradient-to-br from-[oklch(0.55_0.18_260)] to-[oklch(0.42_0.16_275)] p-5 text-white">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">PIR / RCA</h2>
              <span className="h-7 w-7 rounded-full bg-white/15 flex items-center justify-center">
                <TrendingUp className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="text-xs text-white/85 leading-relaxed mb-4">
              Post-incident reviews keep root-cause loops closed and prevent regressions.
            </p>
            <div className="space-y-2">
              {pirRca.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm px-3 py-2.5"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-white/70">
                    <span>{p.id}</span>
                    <span>{p.status}</span>
                  </div>
                  <div className="text-xs font-semibold mt-1 leading-snug">{p.title}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Row 2: Metric detail cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((m) => {
            const Icon = metricIcon[m.label] ?? Activity;
            return (
              <div key={m.label} className="rounded-[var(--radius)] bg-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-9 w-9 rounded-full bg-secondary/60 flex items-center justify-center">
                    <Icon className="h-4 w-4 text-foreground" />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest ${statusPill[m.status]}`}
                  >
                    {m.status === "ok" ? "OK" : m.status === "warn" ? "WARN" : "CRIT"}
                  </span>
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-widest">
                  {m.label}
                </div>
                <div className="text-2xl font-semibold tracking-tight mt-1 truncate">
                  {m.value}
                </div>
                {m.detail && (
                  <div className="text-[11px] text-muted-foreground mt-2 leading-relaxed">
                    {m.detail}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Row 3: Historic incidents */}
        <section className="rounded-[var(--radius)] bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <History className="h-4 w-4 text-muted-foreground" /> Historic incidents
            </h2>
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
              last 90 days
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground uppercase tracking-widest text-[10px]">
                  <th className="py-2 pr-4 font-medium">ID</th>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Title</th>
                  <th className="py-2 pr-4 font-medium">Severity</th>
                  <th className="py-2 pr-4 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody>
                {historicIncidents.map((h) => (
                  <tr
                    key={h.id}
                    className="border-t border-border/40 hover:bg-secondary/40 transition"
                  >
                    <td className="py-3 pr-4 text-muted-foreground">{h.id}</td>
                    <td className="py-3 pr-4 tabular-nums">{h.date}</td>
                    <td className="py-3 pr-4">{h.title}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          sevStyles[h.severity as keyof typeof sevStyles].badge
                        }`}
                      >
                        {h.severity}
                      </span>
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-muted-foreground">
                      {h.duration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-[0.25em]">
          <span>OPSAI · Ops Intelligence · via {channelLabel}</span>
          <span className="tabular-nums normal-case tracking-normal">
            {now.toISOString().replace("T", " ").slice(0, 19)} UTC
          </span>
        </footer>
      </div>

      {activeIndex !== null && liveIncidents[activeIndex] && (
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

function HeroStat({
  label,
  value,
  trend,
  trendLabel,
}: {
  label: string;
  value: number | string;
  trend: "up" | "down";
  trendLabel: string;
}) {
  const Icon = trend === "up" ? TrendingUp : TrendingDown;
  const tone =
    trend === "up"
      ? "bg-[oklch(0.65_0.26_25)]/15 text-[oklch(0.78_0.22_25)]"
      : "bg-[oklch(0.85_0.22_155)]/15 text-[oklch(0.85_0.22_155)]";
  return (
    <div className="flex items-center gap-3">
      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${tone}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="text-3xl font-semibold tracking-tight leading-none tabular-nums">
          {value}
        </div>
        <div className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">
          {label} · {trendLabel}
        </div>
      </div>
    </div>
  );
}

function EmptyRow({ label }: { label: string }) {
  return (
    <div className="text-[11px] text-muted-foreground px-3 py-6 text-center border border-dashed border-border rounded-2xl">
      {label}
    </div>
  );
}
