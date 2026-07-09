import { createFileRoute } from "@tanstack/react-router";
import { createIncidentFromAlarmChannel } from "./create-alarm-incident";

let lastAlarmTs: string | null = null;

export const Route = createFileRoute("/api/public/auto-monitor-alarms")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const result = await createIncidentFromAlarmChannel({ sinceTs: lastAlarmTs });
          if (result.ok && result.alarm_details?.timestamp) {
            lastAlarmTs = result.alarm_details.timestamp;
          }

          return new Response(JSON.stringify(result), {
            headers: { "content-type": "application/json" },
          });
        } catch (e: any) {
          return new Response(
            JSON.stringify({ ok: false, error: e.message ?? String(e) }),
            {
              status: 500,
              headers: { "content-type": "application/json" },
            }
          );
        }
      },
    },
  },
});
