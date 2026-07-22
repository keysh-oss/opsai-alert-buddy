const KEY        = "opsai_incidents_v1";
const TTL_MS     = 7 * 24 * 60 * 60 * 1000; // 7 days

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
  // Deduplicate by slackTs — don't add same Slack message twice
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

/** Build a new incident record from a Slack payload or simulation context. */
export function buildIncidentFromPayload(payload, overrides = {}) {
  const ts     = new Date();
  const timeStr = ts.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    timeZone: "UTC", timeZoneName: "short",
  });

  const isReal    = payload?.source === "slack-real";
  const rawText   = payload?.summary ?? "";

  // Trim Slack bot formatting noise for display
  const summary = rawText
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/:rotating_light:|:red_circle:|:warning:/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 600) || "P1 incident triggered from #iwr-1.";

  return {
    id:        `INC-${ts.getTime().toString(36).toUpperCase().slice(-6)}`,
    slackTs:   payload?.ts ?? null,
    title:     isReal
                 ? `P1 — ${summary.split("\n")[0].slice(0, 80)}`
                 : "P1 — Loss of RADIUS traffic for Liberty APN",
    severity:  payload?.severity ?? "P1",
    status:    "open",
    assignee:  payload?.assignee ?? "Anand",
    channel:   `#${payload?.channel ?? "iwr-1"}`,
    openedAt:  timeStr,
    openedAtMs: ts.getTime(),
    source:    payload?.source ?? "simulation",
    summary,
    rcaIndices:   payload?.rcaIndices ?? [],
    deltaProfile: payload?.deltaProfile ?? "",
    ...overrides,
  };
}
