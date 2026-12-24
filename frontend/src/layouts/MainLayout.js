
import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MaintenanceScreen from "../components/MaintenanceScreen";
import api, { MAINTENANCE_EVENT } from "../services/api";

function isPathAffected(state, pathname) {
  if (!state?.active) {
    return false;
  }
  if (state.scope !== "selected") {
    return true;
  }
  return Array.isArray(state.affectedPaths) && state.affectedPaths.includes(pathname);
}

function MainLayout() {
  const location = useLocation();
  const [maintenanceState, setMaintenanceState] = useState(null);
  const [retrying, setRetrying] = useState(false);

  const checkMaintenance = useCallback(async (isManualRetry = false) => {
    if (isManualRetry) {
      setRetrying(true);
    }

    try {
      const response = await api.get("/maintenance/status", {
        headers: { "Cache-Control": "no-cache" },
      });
      const next = response.data?.maintenance;
      if (next?.active) {
        setMaintenanceState({ ...next, reason: "maintenance" });
      } else {
        setMaintenanceState(null);
      }
    } catch (error) {
      const status = error.response?.status;
      if (status === 502 || status === 503 || status === 504) {
        setMaintenanceState({
          active: true,
          reason: "gateway",
          statusCode: status,
          message:
            "We're temporarily unable to reach the server. Please try again in 1–2 minutes.",
          estimatedMinutes: 2,
          scope: "all",
          affectedPaths: ["/", "/results", "/monthly"],
        });
      }
    } finally {
      if (isManualRetry) {
        setRetrying(false);
      }
    }
  }, []);

  useEffect(() => {
    checkMaintenance(false);

    function handleMaintenanceEvent(event) {
      if (event.detail?.active) {
        setMaintenanceState(event.detail);
      }
    }

    window.addEventListener(MAINTENANCE_EVENT, handleMaintenanceEvent);
    return () => {
      window.removeEventListener(MAINTENANCE_EVENT, handleMaintenanceEvent);
    };
  }, [checkMaintenance]);

  if (isPathAffected(maintenanceState, location.pathname)) {
    return (
      <MaintenanceScreen
        state={maintenanceState}
        onRetry={() => checkMaintenance(true)}
        retrying={retrying}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-dark">
      <Navbar />

      <main className="flex-1 w-full">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
