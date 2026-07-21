import { createFileRoute } from "@tanstack/react-router";
import { INCIDENT_START_TS } from "@/lib/incident-start";

const GATEWAY = "https://slack.com/api";
const ALARM_CHANNEL = process.env.SLACK_ALARM_CHANNEL_NAME ?? "ops-de-apac-alarms-dummy";
const IWR1_CHANNEL = process.env.SLACK_IWR_CHANNEL_NAME ?? "iwr-1";
// Only use explicit IDs from env — never fall back to hardcoded values that may belong to a different workspace
const ALARM_CHANNEL_ID = process.env.SLACK_ALARM_CHANNEL_ID ?? "";
const IWR1_CHANNEL_ID = process.env.SLACK_IWR_CHANNEL_ID ?? "";

async function slack(method: string, params: Record<string, string> = {}) {
  const slackKey = process.env.SLACK_API_KEY;
  if (!slackKey) {
    throw new Error("Slack connection not configured");
  }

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

  if (!res.ok || !data.ok) {
    throw new Error(`Slack ${method} failed: ${data.error ?? data.message ?? res.status}`);
  }

  return data;
}

async function resolveChannelId(channelName: string): Promise<string> {
  const normalizedName = channelName.replace(/^#/, "");
  const target = normalizedName.toLowerCase();
  let cursor = "";

  try {
    do {
      const page = await slack("conversations.list", {
        limit: "200",
        types: "public_channel,private_channel",
        ...(cursor ? { cursor } : {}),
      });

      for (const channel of page.channels ?? []) {
        if (
          channel.name?.toLowerCase() === target ||
          (channel.previous_names ?? []).some((name: string) => name.toLowerCase() === target)
        ) {
          return channel.id;
        }
      }

      cursor = page.response_metadata?.next_cursor ?? "";
    } while (cursor);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error ?? "");
    if (message.toLowerCase().includes("missing_scope")) {
      return normalizedName;
    }
    throw error;
  }

  return normalizedName;
}

function extractAlarmText(message: any): string {
  if (message?.text?.trim()) return message.text;

  // Grafana unified alerts use Block Kit — pull text out of section blocks
  if (Array.isArray(message?.blocks)) {
    const parts: string[] = [];
    for (const block of message.blocks) {
      if (block?.text?.text) parts.push(block.text.text);
      if (Array.isArray(block?.fields)) {
        for (const f of block.fields) {
          if (f?.text) parts.push(f.text);
        }
      }
    }
    if (parts.length) return parts.join("\n");
  }

  // Legacy Grafana alerts use attachments
  const att = message?.attachments?.[0];
  if (att) {
    return [att.title, att.text, att.fallback].filter(Boolean).join("\n") || "No alarm details available";
  }

  return "No alarm details available";
}

function parseSlackTs(value?: string): number {
  const normalized = value ?? "0";
  const [seconds] = normalized.split(".");
  return Number(seconds || 0);
}

async function hasMatchingIncidentInIwrChannel(iwrChannelId: string, alarmTimestamp: string): Promise<boolean> {
  try {
    const history = await slack("conversations.history", {
      channel: iwrChannelId,
      limit: "20",
    });

    return (history.messages ?? []).some((message: any) => {
      const text = (message.text ?? "").toLowerCase();
      return text.includes(alarmTimestamp);
    });
  } catch {
    return false;
  }
}

export interface IncidentCreationResult {
  ok: boolean;
  message: string;
  ts?: string;
  channel?: string;
  alarm_details?: {
    original_alarm: string;
    timestamp: string;
  };
  error?: string;
}

export async function createIncidentFromAlarmChannel(options: { sinceTs?: string | null } = {}): Promise<IncidentCreationResult> {
  // Default to 24 hours ago so alerts sent before the server started are still picked up
  const oneDayAgoTs = String(Math.floor(Date.now() / 1000) - 86400);
  const startTs = options.sinceTs ?? oneDayAgoTs;
  const alarmChannelId = ALARM_CHANNEL_ID || (await resolveChannelId(ALARM_CHANNEL));
  const iwr1ChannelId = IWR1_CHANNEL_ID || (await resolveChannelId(IWR1_CHANNEL));

  await slack("conversations.join", { channel: alarmChannelId }).catch(() => null);
  await slack("conversations.join", { channel: iwr1ChannelId }).catch(() => null);

  const history = await slack("conversations.history", {
    channel: alarmChannelId,
    limit: "50",
  });

  const messages = history.messages ?? [];
  console.log(`[alarm-monitor] channel=${alarmChannelId} total_messages=${messages.length} startTs=${startTs}`);

  messages.slice(0, 5).forEach((msg: any, i: number) => {
    const ts = msg.ts ?? "0";
    const age = parseSlackTs(ts) - parseSlackTs(startTs);
    console.log(`[alarm-monitor] msg[${i}] ts=${ts} age_vs_start=${age}s subtype=${msg.subtype ?? "none"} has_text=${Boolean(msg.text?.trim())} has_blocks=${Boolean(msg.blocks?.length)} has_attachments=${Boolean(msg.attachments?.length)} text_preview="${(msg.text ?? "").slice(0, 80)}"`);
  });

  const newestRelevantAlarm = messages.find((msg: any) => {
    const timestamp = msg.ts ?? "0";
    // Accept plain text, Block Kit (blocks), or legacy attachment messages
    const hasContent = Boolean(msg.text?.trim() || msg.blocks?.length || msg.attachments?.length);
    if (!hasContent) return false;
    return parseSlackTs(timestamp) > parseSlackTs(startTs);
  });

  if (!newestRelevantAlarm) {
    return {
      ok: false,
      message: "No CRITICAL alarm found in the monitored channel",
      error: "No CRITICAL alarm found in the monitored channel",
    };
  }

  const alarmText = extractAlarmText(newestRelevantAlarm);
  const timestamp = newestRelevantAlarm.ts ?? "0";
  const alreadyPosted = await hasMatchingIncidentInIwrChannel(iwr1ChannelId, timestamp);

  if (alreadyPosted) {
    return {
      ok: true,
      message: "Duplicate incident already exists in the IWR channel",
      alarm_details: {
        original_alarm: alarmText.slice(0, 200),
        timestamp,
      },
    };
  }

  const incidentMessage = `🚨 **P1 - CRITICAL Alarm - IWR-1**
*Severity:* P1 (Critical)
*Status:* Investigating
*Description:* A critical alarm was detected in the monitored Slack channel and escalated to the IWR channel.

**Alarm Details:**
${alarmText}

**Alarm Timestamp:** ${timestamp}

**Action Items:**
1. Verify the affected service or network path
2. Review the latest alert details
3. Escalate if the issue is not immediately contained
4. Update the incident thread with findings

Incident created from ${ALARM_CHANNEL} -> ${IWR1_CHANNEL}`;

  const result = await slack("chat.postMessage", {
    channel: iwr1ChannelId,
    text: incidentMessage,
  });

  return {
    ok: true,
    message: "Critical incident created successfully",
    ts: result.ts,
    channel: IWR1_CHANNEL,
    alarm_details: {
      original_alarm: alarmText.slice(0, 200),
      timestamp,
    },
  };
}

export const Route = createFileRoute("/api/public/create-alarm-incident")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const result = await createIncidentFromAlarmChannel();
          if (!result.ok) {
            return new Response(JSON.stringify(result), {
              status: 404,
              headers: { "content-type": "application/json" },
            });
          }

          return new Response(JSON.stringify(result), {
            headers: { "content-type": "application/json" },
          });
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
