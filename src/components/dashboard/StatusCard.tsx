import type { MetricField } from "@/lib/mock-data";

const styles = {
  ok: { text: "text-[oklch(0.85_0.22_155)]", label: "OK", dot: "bg-[oklch(0.85_0.22_155)]" },
  warn: { text: "text-[oklch(0.82_0.18_80)]", label: "WARN", dot: "bg-[oklch(0.82_0.18_80)]" },
  crit: { text: "text-[oklch(0.65_0.26_25)]", label: "CRIT", dot: "bg-[oklch(0.65_0.26_25)]" },
} as const;

export function StatusCard({ field }: { field: MetricField }) {
  const s = styles[field.status];
  return (
    <div className="panel p-4 flex flex-col gap-3 relative overflow-hidden">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {field.label}
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`status-dot ${s.dot} ${field.status === "crit" ? "blink" : ""}`} />
          <span className={`text-[10px] font-bold ${s.text}`}>{s.label}</span>
        </div>
      </div>
      <div className={`text-2xl font-bold tracking-tight ${s.text}`}>{field.value}</div>
      {field.detail && (
        <div className="text-xs text-muted-foreground leading-relaxed">{field.detail}</div>
      )}
    </div>
  );
}
