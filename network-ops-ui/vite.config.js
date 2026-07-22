import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "fs";
import { resolve } from "path";

// Load the root .env so SLACK_API_KEY is available to the Vite process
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
  } catch {
    // root .env absent — fine, will fall back to simulation
  }
}

function iwr1SlackPlugin() {
  loadRootEnv();

  let lastTs = null;
  let latestAlarm = null; // { text, ts, severity }

  async function pollIwr1() {
    const apiKey = process.env.SLACK_API_KEY;
    const channelName = process.env.SLACK_IWR_CHANNEL_NAME ?? "iwr-1";
    if (!apiKey) return;

    try {
      // Resolve channel ID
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

      // Fetch recent history
      const histRes = await fetch("https://slack.com/api/conversations.history", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ channel: channel.id, limit: "10" }),
      });
      const histData = await histRes.json();
      if (!histData.ok) return;

      const messages = histData.messages ?? [];
      if (!messages.length) return;

      const newest = messages[0];
      if (newest.ts === lastTs) return; // no new messages

      // Check if it looks like a CRITICAL/P1 alarm
      const text = (newest.text ?? "").toUpperCase();
      const isCritical =
        text.includes("CRITICAL") ||
        text.includes("P1") ||
        text.includes("SEV1") ||
        text.includes("ALERT") ||
        text.includes("DOWN") ||
        text.includes("OUTAGE");

      if (isCritical) {
        lastTs = newest.ts;
        latestAlarm = {
          ok:        true,
          ts:        newest.ts,
          text:      newest.text,
          severity:  "P1",
          channel:   channelName,
          source:    "slack-real",
        };
        console.log(`[iwr1-plugin] 🚨 New CRITICAL in #${channelName}: ${newest.text.slice(0, 80)}`);
      }
    } catch (err) {
      console.warn("[iwr1-plugin] poll error:", err.message);
    }
  }

  return {
    name: "iwr1-slack-monitor",
    configureServer(server) {
      // Expose a local API endpoint the browser polls
      server.middlewares.use("/iwr1-status", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(latestAlarm ?? { ok: false }));
      });

      // Start polling immediately and every 10 s
      void pollIwr1();
      setInterval(() => { void pollIwr1(); }, 10_000);

      console.log("[iwr1-plugin] Slack #iwr-1 monitor started (10s interval)");
    },
  };
}

export default defineConfig({
  plugins: [react(), iwr1SlackPlugin()],
});
