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
  return { lastTs: null };
}

function writeState(state) {
  try { writeFileSync(STATE_FILE, JSON.stringify(state), "utf8"); } catch {}
}

function iwr1SlackPlugin() {
  loadRootEnv();

  // Persist lastTs across restarts so we never re-fire an already-seen alarm
  const state = readState();
  let lastTs = state.lastTs;
  let latestAlarm = null;

  async function pollIwr1() {
    const apiKey = process.env.SLACK_API_KEY;
    const channelName = process.env.SLACK_IWR_CHANNEL_NAME ?? "iwr-1";
    if (!apiKey) return;

    try {
      const listRes = await fetch("https://slack.com/api/conversations.list", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ limit: "200", types: "public_channel,private_channel" }),
      });
      const listData = await listRes.json();
      const channel = (listData.channels ?? []).find(
        (c) => c.name?.toLowerCase() === channelName.toLowerCase()
      );
      if (!channel) return;

      const histRes = await fetch("https://slack.com/api/conversations.history", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ channel: channel.id, limit: "20" }),
      });
      const histData = await histRes.json();
      if (!histData.ok) return;

      const messages = histData.messages ?? [];
      if (!messages.length) return;

      // Find newest message that is newer than lastTs (or any if lastTs null)
      const newMessages = lastTs
        ? messages.filter(m => parseFloat(m.ts) > parseFloat(lastTs))
        : [messages[0]];

      for (const msg of newMessages.reverse()) {
        const text = (msg.text ?? "").toUpperCase();
        const isCritical =
          text.includes("CRITICAL") || text.includes("P1") || text.includes("SEV1") ||
          text.includes("ALERT") || text.includes("DOWN") || text.includes("OUTAGE") ||
          text.includes("INCIDENT");

        if (isCritical) {
          lastTs = msg.ts;
          writeState({ lastTs });
          latestAlarm = {
            ok:       true,
            ts:       msg.ts,
            // wallTime is what the UI uses as the incident open time
            wallTime: new Date(parseFloat(msg.ts) * 1000).toISOString(),
            text:     msg.text,
            severity: "P1",
            channel:  channelName,
            source:   "slack-real",
          };
          console.log(`[iwr1-plugin] 🚨 New CRITICAL in #${channelName} [${msg.ts}]: ${msg.text.slice(0, 80)}`);
        }
      }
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

      void pollIwr1();
      setInterval(() => { void pollIwr1(); }, 10_000);
      console.log(`[iwr1-plugin] started — lastTs=${lastTs ?? "none"} (10s poll)`);
    },
  };
}

export default defineConfig({
  plugins: [react(), iwr1SlackPlugin()],
});
