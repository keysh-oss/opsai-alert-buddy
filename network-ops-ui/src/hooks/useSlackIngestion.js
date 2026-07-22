import { useEffect, useRef, useState } from "react";

const SLACK_CHANNEL    = import.meta.env.VITE_SLACK_CHANNEL ?? "iwr-1";
const POLL_INTERVAL_MS = 10_000;

/**
 * Polls /iwr1-status (served by the Vite plugin in vite.config.js).
 * Only fires the incident modal when a new CRITICAL message arrives in #iwr-1.
 * No simulation — refreshing the page will never auto-trigger a P1.
 */
export function useSlackIngestion({ onPayload, enabled = true }) {
  const cbRef      = useRef(onPayload);
  cbRef.current    = onPayload;
  const firedTsRef = useRef(null);
  const [pollStatus, setPollStatus] = useState("idle");

  useEffect(() => {
    if (!enabled || SLACK_CHANNEL !== "iwr-1") return;

    const poll = async () => {
      try {
        const res  = await fetch("/iwr1-status");
        const data = await res.json();

        if (data.ok && data.ts && data.ts !== firedTsRef.current) {
          firedTsRef.current = data.ts;
          setPollStatus("connected");
          const payload = {
            source:    "slack-real",
            sourceApp: data.sourceApp ?? "Slack",
            channel:   data.channel ?? "iwr-1",
            ts:        data.ts,
            text:      data.text ?? "",
            event:     "P1_INCIDENT_TRIGGERED",
            severity:  data.severity ?? "P1",
            assignee:  "Anand",
          };
          window.dispatchEvent(new CustomEvent("slack:iwr-1", { detail: payload }));
          cbRef.current(payload);
        } else {
          setPollStatus(data.ok ? "connected" : "polling");
        }
      } catch {
        setPollStatus("idle");
      }
    };

    void poll();
    const pollTimer = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(pollTimer);
  }, [enabled]);

  return { pollStatus };
}
