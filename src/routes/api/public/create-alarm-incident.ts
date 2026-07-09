import { createFileRoute } from "@tanstack/react-router";

const GATEWAY = "https://slack.com/api";
const ALARM_CHANNEL = "ops-de-apac-alarms-dummy";
const IWR1_CHANNEL = "iwr-1";

async function slack(method: string, params: Record<string, string> = {}) {
  const slackKey = process.env.SLACK_API_KEY;
  if (!slackKey) throw new Error("Slack connection not configured");
  const res = await fetch(`${GATEWAY}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${slackKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params).toString(),
  });
  const body = await res.text();
  let data: any;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Slack ${method} non-JSON: ${body.slice(0, 200)}`);
  }
  if (!res.ok || !data.ok)
    throw new Error(
      `Slack ${method} failed: ${data.error ?? data.message ?? res.status}`
    );
  return data;
}

async function resolveChannelId(channelName: string): Promise<string> {
  let cursor = "";
  const target = channelName.toLowerCase();
  do {
    const page = await slack("conversations.list", {
      limit: "200",
      types: "public_channel,private_channel",
      ...(cursor ? { cursor } : {}),
    });
    for (const c of page.channels ?? []) {
      if (
        c.name?.toLowerCase() === target ||
        (c.previous_names ?? []).some((n: string) => n.toLowerCase() === target)
      ) {
        return c.id;
      }
    }
    cursor = page.response_metadata?.next_cursor ?? "";
  } while (cursor);
  throw new Error(`Channel ${channelName} not found`);
}

export const Route = createFileRoute("/api/public/create-alarm-incident")({
  server: {
    handlers: {
      POST: async () => {
        try {
          // Resolve channel IDs
          const alarmChannelId = await resolveChannelId(ALARM_CHANNEL);
          const iwr1ChannelId = await resolveChannelId(IWR1_CHANNEL);

          // Join channels
          await slack("conversations.join", { channel: alarmChannelId }).catch(
            () => null
          );
          await slack("conversations.join", { channel: iwr1ChannelId }).catch(
            () => null
          );

          // Fetch latest messages from alarm channel
          const history = await slack("conversations.history", {
            channel: alarmChannelId,
            limit: "50",
          });

          // Find a BGP-related alarm
          const messages = history.messages ?? [];
          let bgpAlarm = null;

          for (const msg of messages) {
            if (msg.text && msg.text.toLowerCase().includes("bgp")) {
              bgpAlarm = msg;
              break;
            }
          }

          if (!bgpAlarm) {
            return new Response(
              JSON.stringify({
                ok: false,
                error: "No BGP alarms found in the channel",
              }),
              {
                status: 404,
                headers: { "content-type": "application/json" },
              }
            );
          }

          // Create incident message for IWR-1
          const incidentMessage = `🚨 **P1 - BGP Peer Down - IWR-1**
*Severity:* P1 (Critical)
*Status:* Investigating
*Description:* BGP peer connection failure detected

**Alarm Details:**
${bgpAlarm.text}

**Action Items:**
1. Verify BGP session status
2. Check router configuration
3. Review recent changes
4. Escalate to transport team if needed

Please update this thread with:
- Investigation findings
- Actions taken
- Resolution status`;

          // Post to IWR-1 channel
          const result = await slack("chat.postMessage", {
            channel: iwr1ChannelId,
            text: incidentMessage,
          });

          return new Response(
            JSON.stringify({
              ok: true,
              message: "BGP incident created successfully",
              ts: result.ts,
              channel: IWR1_CHANNEL,
              alarm_details: {
                original_alarm: bgpAlarm.text.slice(0, 200),
                timestamp: bgpAlarm.ts,
              },
            }),
            {
              headers: { "content-type": "application/json" },
            }
          );
        } catch (e: any) {
          console.error("Create alarm incident error:", e);
          return new Response(
            JSON.stringify({
              ok: false,
              error: e.message ?? String(e),
            }),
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
