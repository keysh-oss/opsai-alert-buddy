# network-ops-ui

React-based Network Operations Dashboard for the OpsAI Alert Buddy platform.  
Simulates a live NOC environment: alarm feeds, incident cascades, topology maps, RCA/PIR workflows, and Slack-driven P1 incident automation.

---

## Quick Start

```bash
cd network-ops-ui
npm install       # or: bun install
npm run dev       # starts Vite dev server on http://localhost:5173
```

The app auto-opens at `http://localhost:5173`. No backend required — all data is simulated via `src/data/mockData.js`.

---

## Environment Variables

Create a `.env` file in `network-ops-ui/` (or copy from the root `.env`):

```env
VITE_SLACK_API_KEY=sim-key-iwr1
VITE_SLACK_CHANNEL=iwr-1
```

Both variables are optional — defaults match the `iwr-1` simulation channel.  
The ingestion hook reads `VITE_SLACK_CHANNEL` at runtime; any value other than `iwr-1` disables the auto-trigger.

---

## Architecture

```
src/
├── App.jsx                          # Root — page router, incident state, Slack ingestion wiring
├── hooks/
│   └── useSlackIngestion.js         # Simulated #iwr-1 Slack webhook hook
├── components/
│   ├── Sidebar.jsx                  # Navigation rail
│   ├── IncidentCascade.jsx          # P1 incident modal + sub-popup cascade
│   ├── SubpopupInfraMatrix.jsx      # Sub-Popup C — live AAA device telemetry
│   └── CopilotPanel.jsx             # OpsAI Copilot chatbot sidebar
├── pages/
│   ├── Dashboard.jsx
│   ├── AlarmFeed.jsx
│   ├── Incidents.jsx
│   ├── NetworkHeatmap.jsx
│   ├── TopologyMap.jsx
│   ├── ChangeManagement.jsx
│   ├── Predictions.jsx
│   ├── RCAPIR.jsx
│   └── Integrations.jsx
└── data/
    └── mockData.js                  # All simulated telemetry, alarms, incidents, transcripts
```

---

## Feature Guide

### Slack IWR-1 Ingestion Pipeline

`src/hooks/useSlackIngestion.js` simulates a live Slack webhook from channel `#iwr-1`.

- Fires **4 seconds after mount** (configurable via `SIMULATION_MS`).
- Validates `VITE_SLACK_CHANNEL === "iwr-1"` before dispatching.
- Emits a `CustomEvent("slack:iwr-1")` on `window` so any component can subscribe independently.
- On arrival, immediately forces the P1 Incident modal open with the full diagnostic context:
  - Assignee: **Anand**
  - RCA indices: `RCA-DB-MISS-IDX-001`, `RCA-DB-LOCK-CONT-002`
  - Delta config profile: `CHG-1190`
- The `⚡ iwr-1 webhook` badge in the incident header confirms the payload arrived.
- You can also trigger the incident manually via any page's "Trigger Incident" button.

### P1 Incident Modal — Cascading Sub-Popups

The modal auto-cascades in two timed steps (400 ms, 900 ms) after opening:

| Step | Content |
|------|---------|
| 0 | Summary panel — incident context |
| 1 | Runbook Automation Module — 3 RADIUS remediation steps with copy buttons |
| 2 | Contextual Correlations — Sub-popup launchers |

**Sub-Popup A** — RCA Correlation (INC-0042): missing index + lock contention pillars.  
**Sub-Popup B** — Historical Delta Change (CHG-1190): AT&T APN DE migration details.  
**Sub-Popup C** — Target Infrastructure Core Assets (see below).

Resolving the incident opens the PIR generator, which pre-loads the `#iwr-1` transcript and produces a downloadable `PIR-INC-0042.md`.

### Sub-Popup C: Target Infrastructure Core Assets

`src/components/SubpopupInfraMatrix.jsx`

Monitors the two physical AAA devices routing Liberty APN authentication:

| Asset | Management IP | HA Role |
|-------|--------------|---------|
| AAA-LAX01-01 | 10.124.44.11 | ACTIVE |
| AAA-LAX01-02 | 10.124.44.12 | STANDBY |

Each device card shows live-simulated (2 s refresh) status bars for:
- **Packet processing rate** (pps + % of capacity)
- **Active user sessions** (count + % of capacity)
- **CPU utilisation**
- **Memory utilisation**

Status labels (`HEALTHY` / `DEGRADED` / `CRITICAL`) update dynamically based on CPU threshold.

### OpsAI Copilot (Chatbot Panel)

`src/components/CopilotPanel.jsx`

Toggle with the **🤖 Copilot** button in the incident modal action bar. Opens as a side panel alongside the main modal.

The copilot is context-grounded: it reads from the in-memory telemetry snapshot of the two AAA devices and the INC-0042 diagnostic context.

**Supported query intents:**

| Query examples | Response domain |
|----------------|-----------------|
| "Check server availability" | Device health summary for both AAA nodes |
| "Show RADIUS traffic flow indicators" | Live pps rates + incident context |
| "Active session load" | Session counts per device |
| "HA state" / "failover" | HA ACTIVE/STANDBY matrix |
| "CPU utilisation" | CPU % per device |
| "RCA" / "root cause" | INC-0042 RCA pillars |
| "Runbook steps" | Remediation commands |
| "Who is on-call" | Assignee + channel |
| "CHG-1190" / "delta" | Change correlation detail |

Quick-prompt chips are provided for the most common queries. Press `Enter` or click `↵` to submit.

---

## Build

```bash
npm run build     # outputs to dist/
npm run preview   # serve the production build locally
```

---

## Tech Stack

- **React 18** — UI
- **Vite 5** — dev server + bundler
- **Tailwind CSS 3** — utility styling (custom design tokens in `tailwind.config.js`)
- **JetBrains Mono** — monospace font (loaded via CSS)
- No external state management library — React `useState` / `useEffect` / `useRef` throughout




                                                                       
   pkill -f "vite.*5173" 2>/dev/null; sleep 1
   cd /Users/keysh/Downloads/ops-buddy-demo/opsai-alert-buddy/network-ops-ui
   npm run dev 2>&1 &
   sleep 5
   echo "--- server status ---"
   curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/
   echo ""
   echo "--- iwr1-status ---"
   curl -s http://localhost:5173/iwr1-status | python3 -m json.tool


   pkill -f "vite" 2>/dev/null; sleep 2
   cd /Users/keysh/Downloads/ops-buddy-demo/opsai-alert-buddy/network-ops-ui
   npm run dev 2>&1 &
   sleep 6
   curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:5173/
   curl -s http://localhost:5173/iwr1-status
   Run shell command

to run on the linode.
   node node_modules/vite/bin/vite.js --port 5173 --host