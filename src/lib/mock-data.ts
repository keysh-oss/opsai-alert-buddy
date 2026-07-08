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
  { label: "RADIUS Status", value: "RESTORED", status: "ok", detail: "Verizon + Liberty AAAs stable · post-rollback" },
  { label: "BGP Status", value: "OPERATIONAL", status: "ok", detail: "All eBGP peers Established" },
  { label: "APN / Carrier", value: "Verizon · Liberty", status: "warn", detail: "eaaa.* + secure APN — watchlist" },
  { label: "Packet Loss", value: "0.4%", status: "ok", detail: "SGi uplink · within threshold" },
];

export const historicIncidents = [
  { id: "SIAS-13307", date: "2026-07-07", title: "Verizon 2|3|10 RADIUS signaling degradation", severity: "P2", duration: "24h 10m" },
  { id: "LBTY-RADIUS", date: "2026-07-06", title: "Loss of RADIUS traffic for Liberty APN 'secure'", severity: "P1", duration: "2h 50m" },
  { id: "INC-1042", date: "2026-06-14", title: "SGW node failover", severity: "P2", duration: "42m" },
  { id: "INC-1031", date: "2026-05-21", title: "BGP session drop with upstream", severity: "P1", duration: "1h 12m" },
  { id: "INC-1025", date: "2026-05-08", title: "APN provisioning API 5xx", severity: "P2", duration: "27m" },
];

export const pirRca = [
  {
    id: "PIR-13307",
    title: "Verizon RADIUS signaling degradation (SIAS-13307)",
    status: "Published",
    owner: "Carrier Ops",
    summary:
      "External Verizon fault on Branchburg/Wall vExGW pair. RCA: bad configuration push; rolled back by Verizon. Impacted APNs eaaa.asavieii/asavietw/asfiveg.vzwentp.",
  },
  {
    id: "PIR-LBTY",
    title: "Loss of RADIUS traffic for Liberty APN",
    status: "In review",
    owner: "Network Ops",
    summary:
      "Internal fault: newly deployed Liberty 5G SA AAAs shipped with incorrect IPs that clashed with live AAAs. Change rolled back; deploy checklist to be updated.",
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
