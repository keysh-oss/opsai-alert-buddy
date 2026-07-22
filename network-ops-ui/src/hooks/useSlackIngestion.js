import { useEffect, useRef, useState } from "react";

const SLACK_CHANNEL      = import.meta.env.VITE_SLACK_CHANNEL ?? "iwr-1";
const POLL_INTERVAL_MS   = 10_000; // match server poll cadence
const SIMULATION_DELAY_MS = 5_000;

function buildSimPayload() {
  return {
    source:      "simulation",
    channel:     SLACK_CHANNEL,
    ts:          new Date().toISOString(),
    event:       "P1_INCIDENT_TRIGGERED",
    incidentId:  "INC-0042",
    severity:    "P1",
    assignee:    "Anand",
    rcaIndices:  ["RCA-DB-MISS-IDX-001", "RCA-DB-LOCK-CONT-002"],
    deltaProfile:"CHG-1190",
    summary:     "P1 — Loss of RADIUS traffic for Liberty APN",
  };
}

/**
 * Polls /iwr1-status (served by the Vite plugin in vite.config.js).
 * The plugin holds the Slack API key server-side and monitors #iwr-1 every 10s.
 * Falls back to a one-shot simulation when no real alarm is available.
 */
export function useSlackIngestion({ onPayload, enabled = true }) {
  const cbRef      = useRef(onPayload);
  cbRef.current    = onPayload;
  const firedTsRef = useRef(null); // tracks last dispatched alarm ts
  const [pollStatus, setPollStatus] = useState("idle");

  useEffect(() => {
    if (!enabled || SLACK_CHANNEL !== "iwr-1") return;

    let simTimer = null;

    const poll = async () => {
      try {
        const res  = await fetch("/iwr1-status");
        const data = await res.json();

        if (data.ok && data.ts && data.ts !== firedTsRef.current) {
          // Real alarm arrived
          firedTsRef.current = data.ts;
          setPollStatus("connected");
          clearTimeout(simTimer); // cancel sim if real beats it
          const payload = {
            source:      "slack-real",
            channel:     data.channel ?? "iwr-1",
            ts:          data.ts,
            event:       "P1_INCIDENT_TRIGGERED",
            incidentId:  "INC-LIVE",
            severity:    data.severity ?? "P1",
            assignee:    "Anand",
            rcaIndices:  [],
            deltaProfile:"",
            summary:     data.text ?? "CRITICAL alarm from #iwr-1",
          };
          window.dispatchEvent(new CustomEvent("slack:iwr-1", { detail: payload }));
          cbRef.current(payload);
        } else if (!data.ok) {
          // Plugin running but no CRITICAL alarm yet
          setPollStatus("polling");
        } else {
          setPollStatus("connected");
        }
      } catch {
        // /iwr1-status not reachable (build/preview mode) — stay in sim mode
        setPollStatus("idle");
      }
    };

    // Start polling immediately then every 10 s
    void poll();
    const pollTimer = setInterval(poll, POLL_INTERVAL_MS);

    // Simulation fallback — fires only if no real alarm arrives first
    simTimer = setTimeout(() => {
      if (firedTsRef.current) return; // real alarm already fired
      firedTsRef.current = "sim";
      const payload = buildSimPayload();
      window.dispatchEvent(new CustomEvent("slack:iwr-1", { detail: payload }));
      cbRef.current(payload);
    }, SIMULATION_DELAY_MS);

    return () => {
      clearInterval(pollTimer);
      clearTimeout(simTimer);
    };
  }, [enabled]);

  return { pollStatus };
}
