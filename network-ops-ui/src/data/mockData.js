export const ALARMS = [
  { id: "ALM-001", severity: "CRITICAL", message: "Excessive delays on platform responsiveness to RADIUS accounting starts", source: "RADIUS-01", ts: "09:14:22", status: "open" },
  { id: "ALM-002", severity: "CRITICAL", message: "SQL join update lock queue escalation (>70 blocked processes)", source: "DB-PROD-02", ts: "09:14:35", status: "open" },
  { id: "ALM-003", severity: "CRITICAL", message: "Database process blocking delays — AAA orchestration latency spike", source: "DB-AAA-01", ts: "09:15:01", status: "open" },
  { id: "ALM-004", severity: "WARNING",  message: "BGP route flap detected on APAC uplink — peer AS64512", source: "RTR-APAC-03", ts: "09:15:18", status: "open" },
  { id: "ALM-005", severity: "CRITICAL", message: "DNS Failure for AAA-LAX-04 — RADIUS auth chain broken", source: "DNS-LAX-01", ts: "09:15:44", status: "open" },
  { id: "ALM-006", severity: "WARNING",  message: "Packet loss >3% on EU-WEST peering link", source: "RTR-EU-01", ts: "09:16:02", status: "open" },
  { id: "ALM-007", severity: "INFO",     message: "Certificate renewal scheduled — wildcard *.apn.opsai.net", source: "PKI-SVC-01", ts: "09:16:30", status: "open" },
  { id: "ALM-008", severity: "CRITICAL", message: "Access-Reject storm — Liberty APN RADIUS timeout cascade", source: "RADIUS-02", ts: "09:16:55", status: "open" },
  { id: "ALM-009", severity: "WARNING",  message: "CPU utilisation >90% on gateway GW-04 (AT&T DE node)", source: "GW-04", ts: "09:17:12", status: "open" },
  { id: "ALM-010", severity: "INFO",     message: "Scheduled maintenance window begins in 2 hours — US-EAST-1", source: "MAINT-SVC", ts: "09:17:40", status: "open" },
];

export const INCIDENTS = [
  { id: "INC-0042", title: "P1 - Loss of RADIUS traffic for Liberty APN", severity: "P1", status: "investigating", assignee: "Anand", openedAt: "2026-07-21 09:14 UTC", channel: "#iwr-1", summary: "RADIUS accounting starts failing — Access-Rejects cascading. Root cause: missing DB index + update lock contention on session ID sequence." },
  { id: "INC-0041", title: "P2 - BGP instability APAC uplink AS64512", severity: "P2", status: "investigating", assignee: "Priya", openedAt: "2026-07-21 09:15 UTC", channel: "#iwr-2", summary: "Route flap on APAC border router. Failover active. Monitoring." },
  { id: "INC-0040", title: "P3 - Certificate near-expiry PKI service", severity: "P3", status: "open", assignee: "Ravi", openedAt: "2026-07-21 08:00 UTC", channel: "#ops-alerts", summary: "Wildcard cert expires in 14 days. Renewal ticket raised." },
];

export const CHANGES = [
  { id: "CHG-1190", ts: "2026-07-20 22:15", type: "CRITICAL", description: "Migration of AT&T APN traffic to Distributed Edge (DE) topology via Gateway 4 deployment.", author: "Keyur", status: "Completed", impact: "High" },
  { id: "CHG-1189", ts: "2026-07-20 20:00", type: "NORMAL",   description: "Updated RADIUS client timeout thresholds — accounting start retry interval 30s→10s.", author: "Anand", status: "Completed", impact: "Medium" },
  { id: "CHG-1188", ts: "2026-07-20 18:30", type: "NORMAL",   description: "Deployed session ID sequence number query patch to staging — pending prod approval.", author: "Priya", status: "Pending", impact: "High" },
  { id: "CHG-1187", ts: "2026-07-20 15:45", type: "NORMAL",   description: "BGP policy update — added AS-path prepend for EU-WEST secondary uplink.", author: "Ravi", status: "Completed", impact: "Low" },
  { id: "CHG-1186", ts: "2026-07-20 12:00", type: "STANDARD", description: "Firewall ACL refresh — removed deprecated NAT rules on GW-02.", author: "Amit", status: "Completed", impact: "Low" },
  { id: "CHG-1185", ts: "2026-07-20 09:00", type: "STANDARD", description: "OS patching cycle — RHEL 8.9 applied to DB-PROD-01 and DB-PROD-02.", author: "Keyur", status: "Completed", impact: "Low" },
];

export const HEATMAP_NODES = [
  // US Region
  { id: "US-NYC-01", name: "NYC-01", region: "US", status: "critical", latency: 342 },
  { id: "US-LAX-01", name: "LAX-01", region: "US", status: "critical", latency: 289 },
  { id: "US-CHI-01", name: "CHI-01", region: "US", status: "delayed",  latency: 87  },
  { id: "US-DAL-01", name: "DAL-01", region: "US", status: "healthy",  latency: 12  },
  { id: "US-SEA-01", name: "SEA-01", region: "US", status: "healthy",  latency: 18  },
  { id: "US-ATL-01", name: "ATL-01", region: "US", status: "delayed",  latency: 65  },
  { id: "US-IAD-01", name: "IAD-01", region: "US", status: "critical", latency: 412 },
  { id: "US-MIA-01", name: "MIA-01", region: "US", status: "healthy",  latency: 22  },
  // EU Region
  { id: "EU-LON-01", name: "LON-01", region: "EU", status: "healthy",  latency: 14  },
  { id: "EU-AMS-01", name: "AMS-01", region: "EU", status: "delayed",  latency: 74  },
  { id: "EU-FRA-01", name: "FRA-01", region: "EU", status: "healthy",  latency: 19  },
  { id: "EU-PAR-01", name: "PAR-01", region: "EU", status: "healthy",  latency: 23  },
  { id: "EU-MAD-01", name: "MAD-01", region: "EU", status: "healthy",  latency: 31  },
  { id: "EU-STO-01", name: "STO-01", region: "EU", status: "delayed",  latency: 58  },
  // APAC Region
  { id: "AP-SIN-01", name: "SIN-01", region: "APAC", status: "delayed",  latency: 91  },
  { id: "AP-TOK-01", name: "TOK-01", region: "APAC", status: "healthy",  latency: 28  },
  { id: "AP-SYD-01", name: "SYD-01", region: "APAC", status: "critical", latency: 278 },
  { id: "AP-MUM-01", name: "MUM-01", region: "APAC", status: "critical", latency: 356 },
  { id: "AP-SEO-01", name: "SEO-01", region: "APAC", status: "healthy",  latency: 33  },
  { id: "AP-HKG-01", name: "HKG-01", region: "APAC", status: "delayed",  latency: 82  },
];

export const IWR1_TRANSCRIPT = `[09:14] @grafana-bot: 🚨 CRITICAL ALARM — DNS Failure for AAA-LAX-04 | Router: AAA-IAD-01 | Customer: AMIT/KEYUR | Impact: RADIUS Traffic impacted
[09:14] @anand: On it. Pulling RADIUS logs now.
[09:15] @anand: Confirmed — accounting starts not reaching orchestration server. Seeing AAA timeout on Liberty APN.
[09:16] @keyur: CHG-1190 deployed yesterday — AT&T APN migrated to GW-04 DE topology. Could be related.
[09:17] @anand: Checked GW-04 CPU — 92%. Possible bottleneck post-migration.
[09:18] @priya: DB-PROD-02 showing 71 blocked processes. SQL update lock contention on session ID seq table.
[09:19] @anand: Running radiusd -X now to check config syntax...
[09:20] @anand: Found it. Missing index on internal_identity_ip validation trigger. Full table scan under load.
[09:21] @ravi: BGP flap APAC also coincides — route convergence causing extra RADIUS retries.
[09:22] @anand: Index created. Blocked process count dropping — 71 → 34 → 12 → 3.
[09:25] @anand: RADIUS accounting starts recovering. Access-Rejects clearing.
[09:28] @anand: Liberty APN RADIUS traffic nominal. Incident mitigated.
[09:30] @keyur: All clear confirmed. Closing IWR-1. PIR to follow.`;

export const PIR_TEMPLATE = (transcript) => `# Post-Incident Review (PIR)
**Incident ID:** INC-0042
**Title:** P1 — Loss of RADIUS Traffic for Liberty APN
**Date:** 2026-07-21
**Duration:** ~16 minutes (09:14 – 09:30 UTC)
**Severity:** P1 — Critical
**On-Call Lead:** Anand
**Reviewed By:** Anand, Keyur, Priya, Ravi

---

## Executive Summary
A critical P1 incident caused complete loss of RADIUS traffic for the Liberty APN, resulting in Access-Reject cascades and "User Already Logged In" UX faults. Root cause was a missing database index on an internal identity IP validation trigger, compounded by an update lock contention introduced by a session ID sequence query. The previous day's AT&T APN DE migration (CHG-1190) elevated traffic load past the threshold that exposed both issues.

---

## Timeline
| Time (UTC) | Event |
|---|---|
| 09:14 | Grafana alert fires — DNS Failure / RADIUS timeout on Liberty APN |
| 09:14 | IWR-1 channel activated. Anand assumes incident command. |
| 09:15 | Confirmed accounting starts not reaching orchestration server |
| 09:17 | GW-04 CPU at 92% — potential bottleneck post CHG-1190 |
| 09:18 | DB-PROD-02: 71 blocked processes, SQL update lock on session ID table |
| 09:19 | radiusd -X run — config syntax check clean |
| 09:20 | Missing index identified on internal_identity_ip validation trigger |
| 09:22 | Index created — blocked process count: 71→34→12→3 |
| 09:25 | RADIUS accounting starts recovering |
| 09:28 | Liberty APN traffic nominal — incident mitigated |
| 09:30 | All-clear confirmed — IWR-1 closed |

---

## Root Cause Analysis

### Pillar 1 — Missing Database Index
A validation trigger designed to block duplicate internal identity IPs was missing a required index. Under normal load, the full-table scan completed within threshold. After CHG-1190 increased traffic volume, the inefficient lookup join caused escalating database latency, blocking RADIUS orchestration response paths.

### Pillar 2 — Update Lock Contention
A new session ID sequence number assignment query — introduced as part of the Liberty APN onboarding — performed poorly under elevated production workloads. It acquired an update lock within an already-locked table context (shared lock from the identity trigger), causing lock queue escalation to >70 blocked processes.

---

## Contributing Factor
**CHG-1190** (previous day): Migration of AT&T APN traffic to Distributed Edge topology via GW-04 increased aggregate RADIUS load on DB-PROD-02 beyond the threshold that exposed both the missing index and the lock contention.

---

## Action Items
| # | Action | Owner | Due |
|---|---|---|---|
| 1 | Add missing index to internal_identity_ip validation trigger (prod verified) | Anand | Done |
| 2 | Refactor session ID sequence query to avoid update lock in shared lock context | Priya | 2026-07-25 |
| 3 | Load test RADIUS DB tier post CHG-1190 migration at 2× expected traffic | Keyur | 2026-07-28 |
| 4 | Add DB blocked-process alert threshold ≥10 processes to Grafana | Ravi | 2026-07-24 |
| 5 | Review all AT&T APN migration gateways for similar lock contention patterns | Amit | 2026-07-28 |

---

## IWR-1 Transcript
\`\`\`
${transcript}
\`\`\`

---
*Generated by OPSAI PIR Engine — ${new Date().toISOString()}*`;
