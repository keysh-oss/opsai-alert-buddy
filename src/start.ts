import { createStart, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { createIncidentFromAlarmChannel } from "./routes/api/public/create-alarm-incident";
import { INCIDENT_START_TS } from "./lib/incident-start";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

let lastCheckedAlarmTs: string | null = INCIDENT_START_TS;

const monitorIntervalMs = Number(process.env.SLACK_MONITOR_INTERVAL_MS ?? "10000");

async function runAlarmMonitor() {
  try {
    const result = await createIncidentFromAlarmChannel({ sinceTs: lastCheckedAlarmTs });
    if (result.ok && result.alarm_details?.timestamp) {
      lastCheckedAlarmTs = result.alarm_details.timestamp;
    }
  } catch (error) {
    console.error("Alarm monitor failed:", error);
  }
}

if (typeof window === "undefined" && import.meta.env?.SSR && process.env.NODE_ENV !== "test") {
  setInterval(() => {
    void runAlarmMonitor();
  }, monitorIntervalMs);
}

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware],
}));
