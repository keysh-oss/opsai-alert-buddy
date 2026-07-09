export interface Runbook {
  id: string;
  title: string;
  faultTypes: string[];
  severities: ("P1" | "P2" | "P3")[];
  confluenceUrl: string;
  keywords: string[];
}

/**
 * Runbook mappings - match incidents to Confluence runbooks by fault type and severity
 * Add your runbooks here, configure keywords to match against incident title/summary/description
 */
export const runbooks: Runbook[] = [
  {
    id: "bgp-down",
    title: "BGP Peer Down - Troubleshooting & Recovery",
    faultTypes: ["BGP", "BGP Down", "BGP session drop"],
    severities: ["P1", "P2"],
    confluenceUrl: "https://collaborate.akamai.com/confluence/pages/viewpage.action?pageId=594763478&spaceKey=DubFOandPlatformOps&title=BGP%2Bpeer%2Band%2Broute%2Bcheck",
    keywords: ["bgp", "border gateway protocol", "peer", "session drop", "bgp down"],
  },
  {
    id: "bgp-troubleshooting",
    title: "BGP Troubleshooting Commands",
    faultTypes: ["BGP", "BGP Troubleshooting", "BGP session drop"],
    severities: ["P1", "P2", "P3"],
    confluenceUrl: "https://collaborate.akamai.com/confluence/spaces/DubFOandPlatformOps/pages/1097926764/BGP+troubleshooting+commands",
    keywords: ["bgp", "border gateway protocol", "troubleshooting", "commands", "debug", "session"],
  },
  // Add more runbooks here as needed:
  // {
  //   id: "radius-degradation",
  //   title: "RADIUS Signaling Degradation",
  //   faultTypes: ["RADIUS", "RADIUS Degradation"],
  //   severities: ["P1", "P2", "P3"],
  //   confluenceUrl: "https://your-confluence-url",
  //   keywords: ["radius", "aaa", "signaling", "authentication"],
  // },
];

/**
 * Find matching runbooks for an incident
 * Matches by keyword in title/summary and severity level
 */
export function findMatchingRunbooks(
  title: string,
  summary: string,
  severity: "P1" | "P2" | "P3"
): Runbook[] {
  const searchText = `${title} ${summary}`.toLowerCase();
  
  return runbooks.filter((runbook) => {
    // Check if severity matches
    const severityMatch = runbook.severities.includes(severity);
    if (!severityMatch) return false;

    // Check if any keyword matches
    const keywordMatch = runbook.keywords.some((keyword) =>
      searchText.includes(keyword.toLowerCase())
    );
    
    return keywordMatch;
  });
}

/**
 * Get the primary runbook for an incident
 * Returns the first matching runbook or null
 */
export function getPrimaryRunbook(
  title: string,
  summary: string,
  severity: "P1" | "P2" | "P3"
): Runbook | null {
  const matches = findMatchingRunbooks(title, summary, severity);
  return matches.length > 0 ? matches[0] : null;
}
