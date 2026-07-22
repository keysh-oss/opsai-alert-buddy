import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve } from "path";

const STATE_FILE = resolve(__dirname, ".iwr1-state.json");

function loadRootEnv() {
  try {
    const envPath = resolve(__dirname, "../.env");
    const lines = readFileSync(envPath, "utf8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (key && !(key in process.env)) process.env[key] = val;
    }
  } catch {}
}

function readState() {
  try {
    if (existsSync(STATE_FILE)) return JSON.parse(readFileSync(STATE_FILE, "utf8"));
  } catch {}
  return { lastIwr1Ts: null, lastAlarmTs: null };
}

function writeState(state) {
  try { writeFileSync(STATE_FILE, JSON.stringify(state), "utf8"); } catch {}
}

async function slackPost(apiKey, method, params) {
  const res = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(params),
  });
  return res.json();
}

// Extract text from plain-text, Block Kit, or attachment messages
function extractText(msg) {
  if (msg.text?.trim()) return msg.text.trim();
  if (Array.isArray(msg.blocks)) {
    const parts = [];
    for (const b of msg.blocks) {
      if (b?.text?.text) parts.push(b.text.text);
      if (Array.isArray(b?.fields)) parts.push(...b.fields.map(f => f?.text).filter(Boolean));
    }
    if (parts.length) return parts.join("\n");
  }
  const att = msg.attachments?.[0];
  if (att) return [att.title, att.text, att.fallback].filter(Boolean).join("\n");
  return "";
}

function isCritical(text) {
  const t = text.toUpperCase();
  return t.includes("CRITICAL") || t.includes("P1") || t.includes("SEV1") ||
         t.includes("ALERT") || t.includes("DOWN") || t.includes("OUTAGE") ||
         t.includes("INCIDENT") || t.includes("FIRING");
}

// Detect Grafana-originated alarms — works on both raw alarm text and relayed iwr-1 messages
function isGrafanaAlarm(text) {
  return /instance\s*=\s*Grafana/i.test(text) ||
         /grafana\.com\/static/i.test(text) ||
         /\[FIRING:/i.test(text) ||
         /\*Source App:\*\s*Grafana/i.test(text);
}

// Extract only the Annotations block from a Grafana alert attachment text.
// Strips Slack URL markup and the " - summary = " prefix.
function extractAnnotations(text) {
  const match = text.match(/Annotations:\s*\n([\s\S]*?)(?=\nSource:|\nSilence:|\nDashboard:|\nPanel:|$)/i);
  if (!match) return null;
  return match[1]
    .replace(/^ - summary = /gm, "")   // strip label prefix
    .replace(/<([^|>]+)\|([^>]+)>/g, "$2") // Slack rich links → label
    .replace(/<([^>]+)>/g, "")             // bare Slack URLs → remove
    .replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<")
    .trim();
}

function iwr1SlackPlugin() {
  loadRootEnv();

  const state     = readState();
  let lastIwr1Ts  = state.lastIwr1Ts  ?? null; // last iwr-1 msg seen by the UI
  let lastAlarmTs = state.lastAlarmTs ?? null; // last alarm-channel msg relayed
  let latestAlarm = null;                       // served to browser via /iwr1-status

  // Channel ID cache — resolved once
  const channelIds = {};

  async function resolveChannels(apiKey) {
    if (channelIds.iwr1 && channelIds.alarm) return;
    const iwr1Name  = process.env.SLACK_IWR_CHANNEL_NAME   ?? "iwr-1";
    const alarmName = process.env.SLACK_ALARM_CHANNEL_NAME ?? "ops-de-apac-alarms-dummy";
    const data = await slackPost(apiKey, "conversations.list", {
      limit: "200", types: "public_channel,private_channel",
    });
    for (const c of data.channels ?? []) {
      if (c.name?.toLowerCase() === iwr1Name.toLowerCase())  channelIds.iwr1  = c.id;
      if (c.name?.toLowerCase() === alarmName.toLowerCase()) channelIds.alarm = c.id;
    }
  }

  // Step 1 — relay new CRITICAL alarms from dummy channel → #iwr-1
  async function relayAlarmChannel(apiKey) {
    if (!channelIds.alarm || !channelIds.iwr1) return;

    const hist = await slackPost(apiKey, "conversations.history", {
      channel: channelIds.alarm, limit: "20",
    });
    if (!hist.ok) return;

    // On first start with no pointer, seed to current newest — skip all history
    if (!lastAlarmTs && hist.messages?.length) {
      lastAlarmTs = hist.messages[0].ts;
      writeState({ lastIwr1Ts, lastAlarmTs });
      console.log(`[iwr1-plugin] seeded lastAlarmTs=${lastAlarmTs} (skipping alarm history on first start)`);
      return;
    }

    const newMsgs = (hist.messages ?? [])
      .filter(m => lastAlarmTs ? parseFloat(m.ts) > parseFloat(lastAlarmTs) : false)
      .reverse(); // oldest-first

    for (const msg of newMsgs) {
      const text = extractText(msg);
      if (!text || !isCritical(text)) {
        // Still advance pointer so we don't re-check no-text messages forever
        if (!lastAlarmTs || parseFloat(msg.ts) > parseFloat(lastAlarmTs)) {
          lastAlarmTs = msg.ts;
        }
        continue;
      }

      // Check dedup — skip if iwr-1 already has this alarm's ts
      const iwr1Hist = await slackPost(apiKey, "conversations.history", {
        channel: channelIds.iwr1, limit: "10",
      });
      const alreadyPosted = (iwr1Hist.messages ?? []).some(m =>
        (m.text ?? "").includes(msg.ts)
      );

      if (!alreadyPosted) {
        const iwr1Name  = process.env.SLACK_IWR_CHANNEL_NAME   ?? "iwr-1";
        const alarmName = process.env.SLACK_ALARM_CHANNEL_NAME ?? "ops-de-apac-alarms-dummy";
        const grafana   = isGrafanaAlarm(text);
        const section   = grafana ? "Annotations" : "Alarm Details";
        const detail    = grafana ? (extractAnnotations(text) ?? text) : text;

        const incidentMsg =
          `:rotating_light: **P1 - CRITICAL Alarm - IWR-1**\n` +
          `*Severity:* P1 (Critical)\n*Status:* Investigating\n` +
          `*Source App:* ${grafana ? "Grafana" : alarmName}\n` +
          `*Description:* A critical alarm was detected and escalated to the IWR channel.\n\n` +
          `**${section}:**\n${detail}\n\n` +
          `**Alarm Timestamp:** ${msg.ts}\n\n` +
          `**Action Items:**\n` +
          `1. Verify the affected service or network path\n` +
          `2. Review the latest alert details\n` +
          `3. Escalate if the issue is not immediately contained\n` +
          `4. Update the incident thread with findings\n\n` +
          `Incident created from ${alarmName} -> ${iwr1Name}`;

        await slackPost(apiKey, "chat.postMessage", {
          channel: channelIds.iwr1,
          text:    incidentMsg,
        });
        console.log(`[iwr1-plugin] 📤 Relayed [${grafana ? "Grafana" : "manual"}] alarm to #${iwr1Name}: ${detail.slice(0, 80)}`);
      }

      lastAlarmTs = msg.ts;
      writeState({ lastIwr1Ts, lastAlarmTs });
    }
  }

  // Step 2 — watch #iwr-1 for new CRITICAL messages (relayed or manual)
  async function watchIwr1(apiKey) {
    if (!channelIds.iwr1) return;

    const hist = await slackPost(apiKey, "conversations.history", {
      channel: channelIds.iwr1, limit: "10",
    });
    if (!hist.ok) return;

    const newMsgs = (hist.messages ?? [])
      .filter(m => lastIwr1Ts ? parseFloat(m.ts) > parseFloat(lastIwr1Ts) : false)
      .reverse();

    for (const msg of newMsgs) {
      const text = extractText(msg);
      if (!text || !isCritical(text)) continue;

      lastIwr1Ts = msg.ts;
      writeState({ lastIwr1Ts, lastAlarmTs });

      latestAlarm = {
        ok:        true,
        ts:        msg.ts,
        wallTime:  new Date(parseFloat(msg.ts) * 1000).toISOString(),
        text:      text,
        severity:  "P1",
        channel:   process.env.SLACK_IWR_CHANNEL_NAME ?? "iwr-1",
        source:    "slack-real",
        sourceApp: isGrafanaAlarm(text) ? "Grafana" : "Slack",
      };
      console.log(`[iwr1-plugin] 🚨 New CRITICAL in #iwr-1 [${msg.ts}]: ${text.slice(0, 80)}`);
    }

    // On first start with no lastIwr1Ts, seed it to the newest message so we
    // don't immediately re-fire every old alarm on startup
    if (!lastIwr1Ts && hist.messages?.length) {
      lastIwr1Ts = hist.messages[0].ts;
      writeState({ lastIwr1Ts, lastAlarmTs });
      console.log(`[iwr1-plugin] seeded lastIwr1Ts=${lastIwr1Ts} (skipping history on first start)`);
    }
  }

  async function poll() {
    const apiKey = process.env.SLACK_API_KEY;
    if (!apiKey) return;
    try {
      await resolveChannels(apiKey);
      await relayAlarmChannel(apiKey); // dummy → iwr-1
      await watchIwr1(apiKey);         // iwr-1 → UI
    } catch (err) {
      console.warn("[iwr1-plugin] poll error:", err.message);
    }
  }

  return {
    name: "iwr1-slack-monitor",
    configureServer(server) {
      server.middlewares.use("/iwr1-status", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(latestAlarm ?? { ok: false }));
      });

      void poll();
      setInterval(poll, 10_000);
      console.log(`[iwr1-plugin] started — lastIwr1Ts=${lastIwr1Ts ?? "none"} lastAlarmTs=${lastAlarmTs ?? "none"} (10s poll)`);
    },
  };
}

export default defineConfig({
  plugins: [react(), iwr1SlackPlugin()],
});
