export type Status = "ok" | "warn" | "crit";

export interface MetricField {
  label: string;
  value: string;
  status: Status;
  detail?: string;
}

export interface Incident {
  id: string;
  title: string;
  severity: "P1" | "P2" | "P3";
  status: "open" | "investigating" | "resolved";
  channel: string;
  reporter: string;
  openedAt: string;
  summary: string;
  pir?: string;
  rca?: string;
  timeline: { ts: string; text: string; by: string }[];
}

export const metrics: MetricField[] = [
  { label: "RADIUS Status", value: "OPERATIONAL", status: "ok", detail: "AAA cluster · 3/3 nodes · 12ms avg" },
  { label: "BGP Status", value: "DEGRADED", status: "warn", detail: "2 of 6 peers flapping · AS64512" },
  { label: "APN / Name", value: "iot.opsai.net", status: "ok", detail: "PDN active · 4,812 sessions" },
  { label: "Packet Loss", value: "3.7%", status: "crit", detail: "SGi uplink · threshold 1.0%" },
];

export const historicIncidents = [
  { id: "INC-1042", date: "2026-06-14", title: "SGW node failover", severity: "P2", duration: "42m" },
  { id: "INC-1039", date: "2026-06-02", title: "RADIUS auth latency spike", severity: "P3", duration: "18m" },
  { id: "INC-1031", date: "2026-05-21", title: "BGP session drop with upstream", severity: "P1", duration: "1h 12m" },
  { id: "INC-1025", date: "2026-05-08", title: "APN provisioning API 5xx", severity: "P2", duration: "27m" },
  { id: "INC-1018", date: "2026-04-27", title: "Packet loss on peering link", severity: "P2", duration: "51m" },
];

export const pirRca = [
  {
    id: "PIR-1031",
    title: "BGP session drop with upstream (INC-1031)",
    status: "Published",
    owner: "Network Ops",
    summary:
      "Route reflector held stale sessions after maintenance window. RCA: mismatched hold-timer values between edge and RR after config push.",
  },
  {
    id: "PIR-1025",
    title: "APN provisioning API 5xx (INC-1025)",
    status: "In review",
    owner: "Platform",
    summary:
      "Provisioning service exhausted DB connection pool during nightly bulk activation. RCA: unbounded retry loop from northbound OSS.",
  },
];

export const liveIncidents: Incident[] = [
  {
    id: "INC-1055",
    title: "Packet loss on SGi uplink to Tier-1 peer",
    severity: "P1",
    status: "investigating",
    channel: "#incidence-war-room",
    reporter: "@noc-bot",
    openedAt: "2026-07-07 09:14 UTC",
    summary:
      "Sustained 3.7% packet loss observed on SGi uplink. Impacts iot.opsai.net APN. Traffic being rerouted via secondary path.",
    timeline: [
      { ts: "09:14", by: "noc-bot", text: "Threshold breach: packet_loss > 1.0% for 3 consecutive intervals" },
      { ts: "09:16", by: "on-call", text: "Ack. Engaging transport team." },
      { ts: "09:22", by: "transport", text: "Confirmed CRC errors on port xe-0/1/3. Draining now." },
      { ts: "09:29", by: "noc-bot", text: "Traffic shifted to backup path. Loss dropping." },
    ],
  },
  {
    id: "INC-1056",
    title: "BGP peer flap — AS64512 ↔ AS15169",
    severity: "P2",
    status: "open",
    channel: "#incidence-war-room",
    reporter: "@bgp-monitor",
    openedAt: "2026-07-07 09:41 UTC",
    summary:
      "Two eBGP peers flapping every ~90s. Route churn detected. No customer impact yet — investigating hold-timer mismatch.",
    timeline: [
      { ts: "09:41", by: "bgp-monitor", text: "Peer 203.0.113.24 state: Established → Idle" },
      { ts: "09:42", by: "bgp-monitor", text: "Peer 203.0.113.24 state: Idle → Established" },
      { ts: "09:44", by: "on-call", text: "Ack. Pulling session logs." },
    ],
  },
];
