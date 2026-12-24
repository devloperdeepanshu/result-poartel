import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MaintenanceScreen from "../components/MaintenanceScreen";
import api, { MAINTENANCE_EVENT } from "../services/api";

const STATUS_POLL_INTERVAL_MS = 10000;

function isPathAffected(state, pathname) {
  if (!state?.active) {
    return false;
  }
  if (state.scope !== "selected") {
    return true;
  }
  return (
    Array.isArray(state.affectedPaths) && state.affectedPaths.includes(pathname)
  );
}

function MainLayout() {
  const location = useLocation();
  const [maintenanceState, setMaintenanceState] = useState(null);
  const [checkingInitial, setCheckingInitial] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const checkMaintenance = useCallback(async (isManualRetry = false) => {
    if (isManualRetry) {
      setRetrying(true);
    }

    try {
      const response = await api.get("/maintenance/status", {
        params: { _t: Date.now() },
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
      setCheckingInitial(false);
      if (isManualRetry) {
        setRetrying(false);
      }
    }
  }, []);

  // Re-check on mount and route navigation
  useEffect(() => {
    checkMaintenance(false);
  }, [checkMaintenance, location.pathname]);

  // Listen for immediate 503 maintenance/gateway events from any public API call
  // and poll status periodically so open tabs lock automatically when enabled.
  useEffect(() => {
    function handleMaintenanceEvent(event) {
      if (event.detail?.active) {
        setMaintenanceState(event.detail);
        setCheckingInitial(false);
      }
    }

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        checkMaintenance(false);
      }
    }

    window.addEventListener(MAINTENANCE_EVENT, handleMaintenanceEvent);
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        checkMaintenance(false);
      }
    }, STATUS_POLL_INTERVAL_MS);

    return () => {
      window.removeEventListener(MAINTENANCE_EVENT, handleMaintenanceEvent);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.clearInterval(interval);
    };
  }, [checkMaintenance]);

  // Lock screen completely while maintenance mode is active for this route
  if (isPathAffected(maintenanceState, location.pathname)) {
    return (
      <MaintenanceScreen
        state={maintenanceState}
        onRetry={() => checkMaintenance(true)}
        retrying={retrying}
      />
    );
  }

  // Prevent flashing interactive public UI before the first maintenance check resolves
  if (checkingInitial) {
    return (
      <div
        aria-busy="true"
        aria-label="Checking site status"
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950 text-white"
      >
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-white/20 border-t-brand-400 animate-spin" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Loading...
          </p>
        </div>
      </div>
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
