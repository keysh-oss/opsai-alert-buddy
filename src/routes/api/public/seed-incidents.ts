import { createFileRoute } from "@tanstack/react-router";

const GATEWAY = "https://connector-gateway.lovable.dev/slack/api";
const CHANNEL_NAME = "incidence-war-room";
const FALLBACK_CHANNEL_ID = "C0BFLJDR21Y";

async function slack(method: string, params: Record<string, string> = {}) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const slackKey = process.env.SLACK_API_KEY;
  if (!lovableKey || !slackKey) throw new Error("Slack connection not configured");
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
  try { data = JSON.parse(body); } catch { throw new Error(`Slack ${method} non-JSON: ${body.slice(0,200)}`); }
  if (!res.ok || !data.ok) throw new Error(`Slack ${method} failed: ${data.error ?? res.status}`);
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
      if (c.name?.toLowerCase() === target ||
        (c.previous_names ?? []).some((n: string) => n.toLowerCase() === target)) {
        return c.id;
      }
    }
    cursor = page.response_metadata?.next_cursor ?? "";
  } while (cursor);
  return FALLBACK_CHANNEL_ID;
}

const INCIDENTS = [
  `P2 ~ Status: Closed
Description: Verizon 2 | 3 | 10 RADIUS Signaling Degradation
Asavie Fault: External
Actual Downtime: 1450
Carrier: Verizon
APN: eaaa.asavieii.vzwentp, eaaa.asavietw.vzwentp & eaaa.asfiveg.vzwentp
Fault Type: RADIUS
Circuit Provider: N/A
Customer Impacted: multiple
Incident Category: Network
Resolution: Verizon implemented a rollback to a bad configuration on the Branchburg/Wall vExGW pair
Jira: https://track.akamai.com/jira/browse/SIAS-13307`,
  `P1 ~ Status: Closed
Description: Loss of Radius traffic for Liberty APN
Asavie Fault: Internal
Actual Downtime: 170
Carrier: Liberty
APN: secure
Fault Type: Radius
Circuit Provider:
Customer Impacted: Multiple
Incident Category: Network
Resolution: Newly deployed Liberty 5G SA AAAs had incorrect IPs which interfered with live AAAs. Change was rolled back.`,
];

export const Route = createFileRoute("/api/public/seed-incidents")({
  server: {
    handlers: {
      POST: async () => {
        let channel = "";
        let joinErr: string | null = null;
        try {
          channel = await resolveChannelId();
          try { await slack("conversations.join", { channel }); }
          catch (e: any) { joinErr = e.message ?? String(e); }
          const posted: string[] = [];
          for (const text of INCIDENTS) {
            const r = await slack("chat.postMessage", { channel, text });
            posted.push(r.ts);
          }
          return new Response(JSON.stringify({ ok: true, channel, joinErr, posted }), {
            headers: { "content-type": "application/json" },
          });
        } catch (e: any) {
          return new Response(JSON.stringify({ ok: false, channel, joinErr, error: e.message ?? String(e) }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});
