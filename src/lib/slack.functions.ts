import { createServerFn } from "@tanstack/react-start";
import type { Incident } from "./mock-data";

const GATEWAY = "https://connector-gateway.lovable.dev/slack/api";
const CHANNEL_NAME = "incidence-war-room";
// Fallback channel actually present in the workspace (previously named "new-channel")
const FALLBACK_CHANNEL_ID = "C0BFLJDR21Y";

interface SlackMessage {
  ts: string;
  user?: string;
  bot_id?: string;
  username?: string;
  text: string;
  subtype?: string;
}

async function slack(method: string, params: Record<string, string> = {}) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const slackKey = process.env.SLACK_API_KEY;
  if (!lovableKey || !slackKey) {
    throw new Error("Slack connection not configured");
  }
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${GATEWAY}/${method}${qs ? `?${qs}` : ""}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": slackKey,
    },
  });
  const body = await res.text();
  let data: any;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`Slack ${method} returned non-JSON (HTTP ${res.status})`);
  }
  if (!res.ok || !data.ok) {
    throw new Error(`Slack ${method} failed: ${data.error ?? res.status}`);
  }
  return data;
}

async function resolveChannelId(): Promise<string> {
  let cursor = "";
  const target = CHANNEL_NAME.toLowerCase();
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
  if (t.includes("resolved") || t.includes("closed") || t.includes("mitigated")) return "resolved";
  if (t.includes("investigating") || t.includes("ack")) return "investigating";
  return "open";
}

function firstLine(text: string) {
  return text.split("\n")[0].replace(/[*_`>]/g, "").trim().slice(0, 140) || "(no title)";
}

function formatTs(ts: string) {
  const d = new Date(Number(ts.split(".")[0]) * 1000);
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

function shortTs(ts: string) {
  const d = new Date(Number(ts.split(".")[0]) * 1000);
  return d.toISOString().slice(11, 16);
}

const SEEDED: Incident[] = [
  {
    id: "SIAS-13307",
    title: "Verizon 2 | 3 | 10 RADIUS Signaling Degradation",
    severity: "P2",
    status: "resolved",
    channel: "#incidence-war-room",
    reporter: "@noc-bot",
    openedAt: "2026-07-07 08:12 UTC",
    summary:
      "Carrier: Verizon · Fault Type: RADIUS · Asavie Fault: External · Downtime: 1450m · APN: eaaa.asavieii.vzwentp, eaaa.asavietw.vzwentp & eaaa.asfiveg.vzwentp · Customer Impacted: multiple · Incident Category: Network. Resolution: Verizon implemented a rollback to a bad configuration on the Branchburg/Wall vExGW pair.",
    timeline: [
      { ts: "08:12", by: "noc-bot", text: "RADIUS signaling degradation detected on Verizon 2 | 3 | 10." },
      { ts: "08:24", by: "on-call", text: "Ack. Engaged Verizon NOC — fault appears external." },
      { ts: "09:05", by: "verizon", text: "Confirmed bad configuration on Branchburg/Wall vExGW pair." },
      { ts: "32:22", by: "verizon", text: "Rollback complete. Signaling restored. Closed. Jira: SIAS-13307" },
    ],
  },
  {
    id: "LBTY-RADIUS",
    title: "Loss of Radius traffic for Liberty APN",
    severity: "P1",
    status: "resolved",
    channel: "#incidence-war-room",
    reporter: "@aaa-monitor",
    openedAt: "2026-07-06 22:40 UTC",
    summary:
      "Carrier: Liberty · Fault Type: RADIUS · Asavie Fault: Internal · Downtime: 170m · APN: secure · Customer Impacted: Multiple · Incident Category: Network. Resolution: Newly deployed Liberty 5G SA AAAs had incorrect IPs which interfered with live AAAs. Change was rolled back.",
    timeline: [
      { ts: "22:40", by: "aaa-monitor", text: "Radius traffic loss on Liberty 'secure' APN." },
      { ts: "22:48", by: "on-call", text: "Ack. Investigating recent 5G SA AAA deployment." },
      { ts: "23:15", by: "netops", text: "IP conflict identified with live AAAs. Preparing rollback." },
      { ts: "01:30", by: "netops", text: "Rollback complete. Radius traffic restored. Closed." },
    ],
  },
];

export const getSlackIncidents = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ incidents: Incident[]; channel: string; error?: string }> => {
    try {
      const channelId = await resolveChannelId();
      const info = await slack("conversations.info", { channel: channelId }).catch(() => null);
      const channelName = info?.channel?.name ?? CHANNEL_NAME;

      await slack("conversations.join", { channel: channelId }).catch(() => null);

      const history = await slack("conversations.history", {
        channel: channelId,
        limit: "50",
      });

      const messages: SlackMessage[] = (history.messages ?? []).filter(
        (m: SlackMessage) => !m.subtype && m.text?.trim(),
      );

      const slackIncidents: Incident[] = messages.slice(0, 10).map((m) => {
        const severity = detectSeverity(m.text);
        const status = detectStatus(m.text);
        return {
          id: `SLK-${m.ts.replace(".", "").slice(-6)}`,
          title: firstLine(m.text),
          severity,
          status,
          channel: `#${channelName}`,
          reporter: m.username ? `@${m.username}` : m.bot_id ? "@bot" : m.user ? `<@${m.user}>` : "@unknown",
          openedAt: formatTs(m.ts),
          summary: m.text.slice(0, 500),
          timeline: [
            { ts: shortTs(m.ts), by: m.username ?? m.user ?? "slack", text: m.text.slice(0, 200) },
          ],
        };
      });

      // Merge seeded incidents (avoid duplicates by title)
      const seen = new Set(slackIncidents.map((i) => i.title.toLowerCase()));
      const merged = [
        ...slackIncidents,
        ...SEEDED.filter((s) => !seen.has(s.title.toLowerCase())),
      ];

      return { incidents: merged, channel: `#${channelName}` };
    } catch (e: any) {
      return { incidents: SEEDED, channel: `#${CHANNEL_NAME}`, error: e.message ?? String(e) };
    }
  },
);
