import { createServerFn } from "@tanstack/react-start";
import type { Incident } from "./mock-data";
import { INCIDENT_START_TS } from "./incident-start";

if (typeof window === "undefined") {
  const { config } = await import("dotenv");
  config();
}

const GATEWAY = "https://slack.com/api";
export const DEFAULT_SLACK_CHANNEL_NAME = process.env.SLACK_IWR_CHANNEL_NAME ?? "iwr-1";
// Fallback channel actually present in the workspace (previously named "new-channel")
export const DEFAULT_SLACK_CHANNEL_ID = "C0BFLJDR21Y";
export const SLACK_WORKSPACE_URL = `https://app.slack.com/client/T0BFJHV9P8W/${DEFAULT_SLACK_CHANNEL_ID}`;
const CHANNEL_NAME = typeof process !== "undefined" ? process.env.SLACK_CHANNEL_NAME ?? process.env.SLACK_IWR_CHANNEL_NAME ?? DEFAULT_SLACK_CHANNEL_NAME : DEFAULT_SLACK_CHANNEL_NAME;
const FALLBACK_CHANNEL_ID = typeof process !== "undefined" ? process.env.SLACK_CHANNEL_ID ?? DEFAULT_SLACK_CHANNEL_ID : DEFAULT_SLACK_CHANNEL_ID;
const RECENT_INCIDENT_WINDOW_MS =
  (Number(typeof process !== "undefined" ? process.env.SLACK_RECENT_INCIDENT_WINDOW_MINUTES : "60") || 60) * 60 * 1000;

interface SlackMessage {
  ts: string;
  thread_ts?: string;
  user?: string;
  bot_id?: string;
  username?: string;
  text: string;
  subtype?: string;
}

function slackScopeMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (message.toLowerCase().includes("missing_scope")) {
    return "Slack token is missing required scopes. Use a Slack bot token with conversations:read, channels:read, groups:read, channels:history, groups:history, chat:write, and channels:join permissions.";
  }
  return message;
}

async function slack(method: string, params: Record<string, string> = {}) {
  const slackKey = typeof process !== "undefined" ? process.env.SLACK_API_KEY : undefined;
  if (!slackKey) {
    throw new Error("Slack connection not configured. Add SLACK_API_KEY to the .env file.");
  }

  const body = new URLSearchParams(params).toString();
  const res = await fetch(`${GATEWAY}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${slackKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });

  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Slack ${method} returned non-JSON (HTTP ${res.status})`);
  }

  if (!res.ok || !data.ok) {
    throw new Error(`Slack ${method} failed: ${data.error ?? data.message ?? res.status}`);
  }
  return data;
}

async function resolveChannelId(): Promise<string> {
  let cursor = "";
  const target = CHANNEL_NAME.toLowerCase();
  do {
    try {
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
    } catch (error) {
      const message = slackScopeMessage(error);
      if (message.toLowerCase().includes("missing_scope")) {
        return FALLBACK_CHANNEL_ID;
      }
      throw error;
    }
  } while (cursor);
  return FALLBACK_CHANNEL_ID;
}

function detectSeverity(text: string): "P1" | "P2" | "P3" {
  const t = text.toUpperCase();
  if (t.includes("P1") || t.includes("SEV1") || t.includes("CRITICAL")) return "P1";
  if (t.includes("P2") || t.includes("SEV2") || t.includes("MAJOR")) return "P2";
  if (t.includes("P3") || t.includes("SEV3")) return "P3";
  return "P2";
}

function detectStatus(text: string): "open" | "investigating" | "resolved" {
  const t = text.toLowerCase();
  // Check for resolved status indicators
  if (
    t.includes("resolved") || 
    t.includes("closed") || 
    t.includes("mitigated") ||
    t.includes("fixed") ||
    t.includes("completed") ||
    t.includes("done") ||
    t.includes("reverted") ||
    t.includes("rolled back") ||
    t.includes("all clear") ||
    t.includes("back to normal") ||
    t.includes("incident closed") ||
    t.includes("✅") ||
    t.includes("✓") ||
    t.includes("status: resolved") ||
    t.includes("status: closed")
  ) {
    return "resolved";
  }
  // Check for investigating status
  if (
    t.includes("investigating") || 
    t.includes("ack") ||
    t.includes("acknowledged") ||
    t.includes("in progress") ||
    t.includes("assigned") ||
    t.includes("looking into") ||
    t.includes("working on")
  ) {
    return "investigating";
  }
  return "open";
}

function firstLine(text: string) {
  return text.split("\n")[0].replace(/[*_`>]/g, "").trim().slice(0, 140) || "(no title)";
}

function isIncidentMessage(text: string) {
  const normalized = text.toLowerCase();
  return /\bincidence\b/i.test(normalized) || /\bincident\b/i.test(normalized) || /\bissue\b/i.test(normalized) || /\balert\b/i.test(normalized) || /\bdegradation\b/i.test(normalized) || /\boutage\b/i.test(normalized) || /\bseveri(?:ty|t[yi])\b/i.test(normalized);
}

function formatTs(ts: string) {
  const d = new Date(Number(ts.split(".")[0]) * 1000);
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

function shortTs(ts: string) {
  const d = new Date(Number(ts.split(".")[0]) * 1000);
  return d.toISOString().slice(11, 16);
}

export const getSlackIncidents = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ incidents: Incident[]; channel: string; error?: string }> => {
    try {
      const channelId = await resolveChannelId();
      const info = await slack("conversations.info", { channel: channelId }).catch(() => null);
      const channelName = info?.channel?.name ?? CHANNEL_NAME;

      await slack("conversations.join", { channel: channelId }).catch(() => null);

      const history = await slack("conversations.history", {
        channel: channelId,
        limit: "200",
      });

      const messages: SlackMessage[] = (history.messages ?? []).filter((m: SlackMessage) => {
        if (!m.subtype && m.text?.trim() && isIncidentMessage(m.text)) {
          const createdAtMs = Number(m.ts.split(".")[0]) * 1000;
          const createdAfterStart = Number(m.ts.split(".")[0]) >= Number(INCIDENT_START_TS);
          return createdAfterStart && Date.now() - createdAtMs <= RECENT_INCIDENT_WINDOW_MS;
        }
        return false;
      });

      const slackIncidents: Incident[] = await Promise.all(
        messages.map(async (m) => {
          const severity = detectSeverity(m.text);
          let status = detectStatus(m.text);
          let timeline: { ts: string; text: string; by: string }[] = [
            { ts: shortTs(m.ts), by: m.username ?? m.user ?? "slack", text: m.text.slice(0, 200) },
          ];

          // Check thread replies for status updates
          if (m.thread_ts) {
            try {
              const thread = await slack("conversations.replies", {
                channel: channelId,
                ts: m.thread_ts,
                limit: "100",
              });
              const replies = thread.messages ?? [];
              
              // Look through replies for status updates
              for (const reply of replies) {
                if (reply.text && isIncidentMessage(reply.text)) {
                  const replyStatus = detectStatus(reply.text);
                  if (replyStatus !== "open") {
                    status = replyStatus;
                  }
                  timeline.push({
                    ts: shortTs(reply.ts),
                    by: reply.username ?? reply.user ?? "slack",
                    text: reply.text.slice(0, 200),
                  });
                }
              }
            } catch (e) {
              // Continue if thread fetch fails
            }
          }

          const isIwr1 = /iwr-?1|incident war room|war-room/i.test(m.text);
          return {
            id: `SLK-${m.ts.replace(".", "").slice(-6)}`,
            title: `${isIwr1 ? "[IWR-1] " : ""}${firstLine(m.text)}`,
            severity,
            status,
            channel: `#${channelName}`,
            reporter: m.username ? `@${m.username}` : m.bot_id ? "@bot" : m.user ? `<@${m.user}>` : "@unknown",
            openedAt: formatTs(m.ts),
            summary: m.text.slice(0, 500),
            timeline,
          };
        })
      );

      return { incidents: slackIncidents, channel: `#${channelName}` };
    } catch (e: any) {
      return { incidents: [], channel: `#${CHANNEL_NAME}`, error: slackScopeMessage(e) || e.message || String(e) };
    }
  },
);
