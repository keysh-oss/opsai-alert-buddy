import React, { useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import IncidentCascade from "./components/IncidentCascade.jsx";
import CopilotPanel from "./components/CopilotPanel.jsx";
import { useSlackIngestion } from "./hooks/useSlackIngestion.js";

import Dashboard      from "./pages/Dashboard.jsx";
import NetworkHeatmap from "./pages/NetworkHeatmap.jsx";
import ChangeManagement from "./pages/ChangeManagement.jsx";
import TopologyMap    from "./pages/TopologyMap.jsx";
import AlarmFeed      from "./pages/AlarmFeed.jsx";
import Incidents      from "./pages/Incidents.jsx";
import Predictions    from "./pages/Predictions.jsx";
import RCAPIR         from "./pages/RCAPIR.jsx";
import Integrations   from "./pages/Integrations.jsx";
import { ALARMS }     from "./data/mockData.js";

const PAGES = {
  dashboard:    Dashboard,
  heatmap:      NetworkHeatmap,
  changes:      ChangeManagement,
  topology:     TopologyMap,
  alarms:       AlarmFeed,
  incidents:    Incidents,
  predictions:  Predictions,
  rca:          RCAPIR,
  integrations: Integrations,
};

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [showIncident, setShowIncident] = useState(false);
  const [incidentResolved, setIncidentResolved] = useState(false);
  const [slackPayload, setSlackPayload] = useState(null);
  const [showCopilotGlobal, setShowCopilotGlobal] = useState(false);

  const criticalCount = ALARMS.filter(a => a.severity === "CRITICAL" && a.status === "open").length;
  const PageComponent = PAGES[page] ?? Dashboard;

  const triggerIncident = () => {
    setIncidentResolved(false);
    setShowIncident(true);
  };

  const resolveIncident = () => setIncidentResolved(true);
  const closeIncident   = () => setShowIncident(false);

  // Fires on real Slack #iwr-1 CRITICAL alarm or simulation fallback
  const { pollStatus } = useSlackIngestion({
    enabled: true,
    onPayload: (payload) => {
      setSlackPayload(payload);
      setIncidentResolved(false);
      setShowIncident(true);
    },
  });

  const sharedProps = { onTriggerIncident: triggerIncident, onResolve: resolveIncident };

  return (
    <div className="flex min-h-screen bg-[#0f1117]">
      <Sidebar
        page={page}
        setPage={setPage}
        criticalCount={criticalCount}
        pollStatus={pollStatus}
        onOpenCopilot={() => setShowCopilotGlobal(p => !p)}
        copilotActive={showCopilotGlobal}
      />

      <main className={`flex-1 overflow-y-auto transition-all duration-300 ${showCopilotGlobal ? "mr-80" : ""}`}>
        <PageComponent {...sharedProps} />
      </main>

      {/* Global copilot panel — persists across pages */}
      {showCopilotGlobal && !showIncident && (
        <div className="fixed right-0 top-0 bottom-0 w-80 flex flex-col border-l border-gray-800 z-40">
          <CopilotPanel incidentContext={slackPayload} />
        </div>
      )}

      {showIncident && (
        <IncidentCascade
          onResolve={resolveIncident}
          onClose={closeIncident}
          slackPayload={slackPayload}
        />
      )}
    </div>
  );
}
