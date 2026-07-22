import React, { useState, useCallback } from "react";
import Sidebar from "./components/Sidebar.jsx";
import IncidentCascade from "./components/IncidentCascade.jsx";
import CopilotPanel from "./components/CopilotPanel.jsx";
import { useSlackIngestion } from "./hooks/useSlackIngestion.js";
import {
  getIncidents,
  addIncident,
  updateIncident,
  buildIncidentFromPayload,
} from "./lib/incidentStore.js";

import Dashboard       from "./pages/Dashboard.jsx";
import NetworkHeatmap  from "./pages/NetworkHeatmap.jsx";
import ChangeManagement from "./pages/ChangeManagement.jsx";
import TopologyMap     from "./pages/TopologyMap.jsx";
import AlarmFeed       from "./pages/AlarmFeed.jsx";
import Incidents       from "./pages/Incidents.jsx";
import Predictions     from "./pages/Predictions.jsx";
import RCAPIR          from "./pages/RCAPIR.jsx";
import Integrations    from "./pages/Integrations.jsx";
import { ALARMS }      from "./data/mockData.js";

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
  const [page, setPage]                   = useState("dashboard");
  const [activeIncident, setActiveIncident] = useState(null); // the incident record currently in the modal
  const [showCopilotGlobal, setShowCopilotGlobal] = useState(false);
  const [storedIncidents, setStoredIncidents] = useState(() => getIncidents());

  const criticalCount = ALARMS.filter(a => a.severity === "CRITICAL" && a.status === "open").length;
  const PageComponent = PAGES[page] ?? Dashboard;

  // Open the incident modal with a fully-built incident record
  const openIncident = useCallback((incident) => {
    setActiveIncident(incident);
  }, []);

  // Trigger a manual P1 (from Incidents page "Trigger P1" button)
  const triggerManual = useCallback(() => {
    const inc = buildIncidentFromPayload(null);
    const next = addIncident(inc);
    setStoredIncidents(next);
    openIncident(inc);
  }, [openIncident]);

  const resolveActive = useCallback(() => {
    if (!activeIncident) return;
    const next = updateIncident(activeIncident.id, { status: "resolved" });
    setStoredIncidents(next);
    setActiveIncident(prev => prev ? { ...prev, status: "resolved" } : prev);
  }, [activeIncident]);

  const closeModal = useCallback(() => setActiveIncident(null), []);

  // Real Slack / simulation ingestion
  const { pollStatus } = useSlackIngestion({
    enabled: true,
    onPayload: (payload) => {
      const inc = buildIncidentFromPayload(payload);
      const next = addIncident(inc);
      setStoredIncidents(next);
      openIncident(inc);
    },
  });

  const sharedProps = {
    onTriggerIncident: triggerManual,
    onResolve: resolveActive,
    storedIncidents,
    onUpdateIncidents: setStoredIncidents,
  };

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

      <main className={`flex-1 overflow-y-auto transition-all duration-300 ${showCopilotGlobal && !activeIncident ? "mr-80" : ""}`}>
        <PageComponent {...sharedProps} />
      </main>

      {showCopilotGlobal && !activeIncident && (
        <div className="fixed right-0 top-0 bottom-0 w-80 flex flex-col border-l border-gray-800 z-40">
          <CopilotPanel incidentContext={null} />
        </div>
      )}

      {activeIncident && (
        <IncidentCascade
          incident={activeIncident}
          onResolve={resolveActive}
          onClose={closeModal}
          onStatusChange={(id, status) => {
            const next = updateIncident(id, { status });
            setStoredIncidents(next);
            setActiveIncident(prev => prev ? { ...prev, status } : prev);
          }}
        />
      )}
    </div>
  );
}
