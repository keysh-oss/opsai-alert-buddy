const KEY    = "opsai_incidents_v1";
const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function now() { return Date.now(); }

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function save(incidents) {
  try { localStorage.setItem(KEY, JSON.stringify(incidents)); } catch {}
}

function prune(incidents) {
  const cutoff = now() - TTL_MS;
  return incidents.filter(i => i._storedAt > cutoff);
}

export function getIncidents() {
  const pruned = prune(load());
  save(pruned);
  return pruned;
}

export function addIncident(incident) {
  const existing = prune(load());
  if (incident.slackTs && existing.some(i => i.slackTs === incident.slackTs)) {
    return existing;
  }
  const next = [{ ...incident, _storedAt: now() }, ...existing];
  save(next);
  return next;
}

export function updateIncident(id, patch) {
  const incidents = load().map(i => i.id === id ? { ...i, ...patch } : i);
  save(incidents);
  return prune(incidents);
}

/**
 * Extracts only the **Alarm Details:** block from the iwr-1 bot message.
 * Falls back to the full text if the section isn't found.
 *
 * Expected bot message shape:
 *   🚨 **P1 - CRITICAL Alarm - IWR-1**
 *   ...
 *   **Alarm Details:**
 *   CRITICAL ALARM - ...
 *   Router: ...
 *   Customer: ...
 *   Impact: ...
 *
 *   **Alarm Timestamp:** ...
 *   **Action Items:**
 *   ...
 */
function extractAlarmDetails(rawText) {
  // Match everything between "**Alarm Details:**" and the next "**" section header
  const match = rawText.match(
    /\*\*Alarm Details:\*\*\s*\n([\s\S]*?)(?=\n\*\*|\n\n\*\*|$)/i
  );

  if (match && match[1].trim()) {
    return cleanText(match[1].trim());
  }

  // Fallback: strip all Slack formatting and return whole text (truncated)
  return cleanText(rawText).slice(0, 500);
}

function cleanText(text) {
  return text
    .replace(/:rotating_light:|:red_circle:|:warning:|:large_\w+_circle:/g, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")   // bold
    .replace(/\*(.*?)\*/g, "$1")       // italic
    .replace(/`(.*?)`/g, "$1")         // inline code
    .replace(/- summary = - summary =/gi, "") // double-prefix artifact
    .replace(/- summary =/gi, "")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function deriveTitleFromAlarmDetails(alarmDetails) {
  // Use the first non-empty line that looks meaningful (not "Router:", "Customer:", etc.)
  const lines = alarmDetails.split("\n").map(l => l.trim()).filter(Boolean);
  const firstMeaningful = lines.find(l =>
    !l.match(/^(Router|Customer|Impact|Severity|Status|Description):/i)
  );
  return firstMeaningful
    ? `P1 — ${firstMeaningful.slice(0, 80)}`
    : "P1 — CRITICAL Alarm from #iwr-1";
}

/** Build a new incident record from a Slack payload or simulation context. */
export function buildIncidentFromPayload(payload, overrides = {}) {
  const ts      = new Date();
  const timeStr = ts.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    timeZone: "UTC", timeZoneName: "short",
  });

  const isReal  = payload?.source === "slack-real";
  const rawText = payload?.text ?? payload?.summary ?? "";

  const alarmDetails = isReal
    ? extractAlarmDetails(rawText)
    : "P1 incident triggered from #iwr-1.";

  const title = isReal
    ? deriveTitleFromAlarmDetails(alarmDetails)
    : "P1 — Loss of RADIUS traffic for Liberty APN";

  return {
    id:           `INC-${ts.getTime().toString(36).toUpperCase().slice(-6)}`,
    slackTs:      payload?.ts ?? null,
    title,
    severity:     payload?.severity ?? "P1",
    status:       "open",
    assignee:     payload?.assignee ?? "Anand",
    channel:      `#${payload?.channel ?? "iwr-1"}`,
    openedAt:     timeStr,
    openedAtMs:   ts.getTime(),
    source:       payload?.source ?? "simulation",
    summary:      alarmDetails,
    rcaIndices:   payload?.rcaIndices ?? [],
    deltaProfile: payload?.deltaProfile ?? "",
    ...overrides,
  };
}
