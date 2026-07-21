import { createIncidentFromAlarmChannel } from "../routes/api/public/create-alarm-incident";

const intervalMs = Number(process.env.SLACK_MONITOR_INTERVAL_MS ?? "10000");

// Look back 24 hours on startup so alerts sent before a server restart are picked up
let lastCheckedTs: string = String(Math.floor(Date.now() / 1000) - 86400);

async function runAlarmMonitor() {
  try {
    const result = await createIncidentFromAlarmChannel({ sinceTs: lastCheckedTs });
    console.log("[alarm-monitor]", result.message, result.error ?? "");
    if (result.ok && result.alarm_details?.timestamp) {
      lastCheckedTs = result.alarm_details.timestamp;
    }
  } catch (err) {
    console.error("[alarm-monitor] error:", err);
  }
}

console.log(`[alarm-monitor] starting — polling every ${intervalMs}ms`);
void runAlarmMonitor();
setInterval(() => { void runAlarmMonitor(); }, intervalMs);
