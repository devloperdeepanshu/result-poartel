import { useCallback, useEffect, useState } from "react";
import {
  Power,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Globe,
  FileCode2,
  Save,
} from "lucide-react";
import api, { clearToken, getToken } from "./services/api";
import LoginView from "./components/LoginView";
import MaintenancePreview from "./components/MaintenancePreview";
import ScheduleCard from "./components/ScheduleCard";

const PUBLIC_PAGES = [
  { path: "/", label: "Home (/)" },
  { path: "/results", label: "Results (/results)" },
  { path: "/monthly", label: "Monthly History (/monthly)" },
];

const DURATION_OPTIONS = [
  { value: "", label: "Manual (until turned off)" },
  { value: "1", label: "1 minute" },
  { value: "2", label: "2 minutes" },
  { value: "5", label: "5 minutes" },
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "60", label: "60 minutes" },
];

function formatCountdown(expiresAt) {
  if (!expiresAt) return null;
  const diff = Math.max(0, new Date(expiresAt).getTime() - Date.now());
  if (diff <= 0) return "00:00";
  const totalSec = Math.ceil(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function App() {
  const [authenticated, setAuthenticated] = useState(() => Boolean(getToken()));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [active, setActive] = useState(false);
  const [manual, setManual] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [message, setMessage] = useState(
    "The server is temporarily unavailable. Please try again shortly."
  );
  const [durationMinutes, setDurationMinutes] = useState("1");
  const [scope, setScope] = useState("all");
  const [affectedPaths, setAffectedPaths] = useState(["/", "/results", "/monthly"]);
  const [expiresAt, setExpiresAt] = useState(null);
  const [updatedBy, setUpdatedBy] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [countdown, setCountdown] = useState(null);

  const [feedback, setFeedback] = useState(null);

  const handleUnauthorized = useCallback(() => {
    clearToken();
    setAuthenticated(false);
  }, []);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/maintenance/admin");
      const m = response.data?.maintenance;
      if (m) {
        setActive(Boolean(m.active));
        setManual(Boolean(m.manual));
        setSchedules(m.schedules || []);
        setMessage(
          m.message ||
            "The server is temporarily unavailable. Please try again shortly."
        );
        setScope(m.scope === "selected" ? "selected" : "all");
        setAffectedPaths(
          Array.isArray(m.affectedPaths) && m.affectedPaths.length > 0
            ? m.affectedPaths
            : ["/", "/results", "/monthly"]
        );
        setExpiresAt(m.expiresAt || null);
        setUpdatedBy(m.updatedBy || null);
        setUpdatedAt(m.updatedAt || null);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setFeedback({
        type: "error",
        text:
          error.response?.data?.message ||
          "Could not load maintenance settings from backend.",
      });
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    if (authenticated) {
      loadStatus();
    } else {
      setLoading(false);
    }
  }, [authenticated, loadStatus]);

  useEffect(() => {
    if (!active || !expiresAt) {
      setCountdown(null);
      return undefined;
    }

    const update = () => {
      const formatted = formatCountdown(expiresAt);
      setCountdown(formatted);
      if (formatted === "00:00") {
        loadStatus();
      }
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [active, expiresAt, loadStatus]);

  // Keeps the status correct when a schedule starts or ends by itself.
  // Only status is refreshed, so unsaved form edits are kept.
  useEffect(() => {
    if (!authenticated) return undefined;

    const timer = window.setInterval(async () => {
      try {
        const m = (await api.get("/maintenance/admin")).data?.maintenance;
        if (!m) return;
        setActive(Boolean(m.active));
        setManual(Boolean(m.manual));
        setSchedules(m.schedules || []);
        setExpiresAt(m.expiresAt || null);
      } catch (error) {
        if (error.response?.status === 401) handleUnauthorized();
      }
    }, 10000);

    return () => window.clearInterval(timer);
  }, [authenticated, handleUnauthorized]);

  async function changeSchedules(request, successText) {
    setFeedback(null);
    setSaving(true);

    try {
      const response = await request();
      const m = response.data?.maintenance;
      if (m) {
        setActive(Boolean(m.active));
        setManual(Boolean(m.manual));
        setSchedules(m.schedules || []);
        setExpiresAt(m.expiresAt || null);
      }
      setFeedback({ type: "success", text: successText });
      return true;
    } catch (error) {
      if (error.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setFeedback({
        type: "error",
        text: error.response?.data?.message || "Could not update schedules.",
      });
    } finally {
      setSaving(false);
    }
  }

  function togglePath(path) {
    setAffectedPaths((prev) => {
      if (prev.includes(path)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== path);
      }
      return [...prev, path];
    });
  }

  async function submitUpdate(nextEnabled, settingsOnly = false) {
    setFeedback(null);
    setSaving(true);

    try {
      const payload = {
        maintenanceEnabled: nextEnabled,
        settingsOnly,
        message: message.trim(),
        scope,
        affectedPaths,
        durationMinutes: nextEnabled
          ? durationMinutes === ""
            ? null
            : Number(durationMinutes)
          : null,
        estimatedMinutes:
          durationMinutes !== "" ? Number(durationMinutes) : 2,
      };

      const response = await api.put("/maintenance/admin", payload);
      const m = response.data?.maintenance;
      if (m) {
        setActive(Boolean(m.active));
        setManual(Boolean(m.manual));
        setMessage(m.message);
        setScope(m.scope);
        setAffectedPaths(m.affectedPaths);
        setExpiresAt(m.expiresAt || null);
        setUpdatedBy(m.updatedBy || null);
        setUpdatedAt(m.updatedAt || null);
      }

      setFeedback({
        type: "success",
        text: settingsOnly
          ? "Settings saved."
          : response.data?.message ||
            (nextEnabled
              ? "Maintenance mode enabled."
              : "Public website restored online."),
      });
    } catch (error) {
      if (error.response?.status === 401) {
        handleUnauthorized();
        return;
      }
      setFeedback({
        type: "error",
        text:
          error.response?.data?.message ||
          "Failed to update maintenance settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    clearToken();
    setAuthenticated(false);
  }

  if (!authenticated) {
    return <LoginView onLogin={() => setAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-white">
              Result<span className="text-brand-400">Board</span>{" "}
              <span className="text-sm font-medium text-slate-400">
                / Maintenance Control
              </span>
            </p>
            <p className="text-xs text-slate-400">
              Manually switch the public website between Online and HTTP 503 Maintenance Mode
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadStatus}
              disabled={loading || saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        {feedback && (
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
              feedback.type === "error"
                ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Status banner */}
        <section
          className={`flex flex-col justify-between gap-5 rounded-3xl border p-6 sm:flex-row sm:items-center ${
            active
              ? "border-amber-400/40 bg-amber-400/10"
              : "border-emerald-500/30 bg-emerald-500/10"
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                active
                  ? "bg-amber-400 text-slate-950"
                  : "bg-emerald-500 text-slate-950"
              }`}
            >
              {active ? <AlertTriangle size={24} /> : <CheckCircle2 size={24} />}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
                  Current Status
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    active
                      ? "bg-amber-400 text-slate-950"
                      : "bg-emerald-500 text-slate-950"
                  }`}
                >
                  {active ? "MAINTENANCE (503)" : "ONLINE"}
                </span>
              </div>

              <h2 className="mt-1.5 text-xl font-extrabold text-white">
                {active
                  ? "Public website is showing the maintenance screen"
                  : "Public website is operating normally"}
              </h2>

              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                {active && countdown && (
                  <span className="inline-flex items-center gap-1 tabular-nums text-amber-200">
                    <Clock3 size={13} />
                    Auto-restores in {countdown}
                  </span>
                )}
                {active && !expiresAt && (
                  <span>Mode: Manual (stays on until disabled)</span>
                )}
                {updatedBy && (
                  <span>Last updated by: {updatedBy}</span>
                )}
                {updatedAt && (
                  <span>{new Date(updatedAt).toLocaleString()}</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || saving}
            onClick={() => submitUpdate(!active)}
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition disabled:opacity-60 ${
              active
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "bg-amber-400 text-slate-950 hover:bg-amber-300"
            }`}
          >
            <Power size={18} />
            {saving
              ? "Updating..."
              : active
              ? "Restore Website Online"
              : "Enable Maintenance Mode"}
          </button>
        </section>

        <ScheduleCard
          schedules={schedules}
          saving={saving}
          onAdd={(payload) =>
            changeSchedules(
              () => api.post("/maintenance/admin/schedules", payload),
              "Schedule added."
            )
          }
          onRemove={(id) =>
            changeSchedules(
              () => api.delete(`/maintenance/admin/schedules/${id}`),
              "Schedule removed."
            )
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.9fr]">
          {/* Controls form */}
          <section className="space-y-6 rounded-3xl border border-white/10 bg-slate-900 p-6">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Maintenance Settings
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Changes are stored in MongoDB and apply across all devices. The main admin dashboard stays accessible.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="maintenance-message"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Public Maintenance Message
              </label>
              <textarea
                id="maintenance-message"
                rows={3}
                maxLength={300}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="The server is temporarily unavailable. Please try again shortly."
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-brand-400"
              />
              <p className="text-right text-[11px] text-slate-500">
                {message.length}/300
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="maintenance-duration"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Auto-Restore Duration
              </label>
              <select
                id="maintenance-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-brand-400"
              >
                {DURATION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Affected Public Scope
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setScope("all")}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                    scope === "all"
                      ? "border-brand-400 bg-brand-400/10 text-white"
                      : "border-white/10 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  <Globe size={17} />
                  Entire Public Website
                </button>

                <button
                  type="button"
                  onClick={() => setScope("selected")}
                  className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                    scope === "selected"
                      ? "border-brand-400 bg-brand-400/10 text-white"
                      : "border-white/10 bg-slate-950 text-slate-400 hover:text-white"
                  }`}
                >
                  <FileCode2 size={17} />
                  Selected Pages Only
                </button>
              </div>

              {scope === "selected" && (
                <div className="grid gap-2 rounded-2xl border border-white/10 bg-slate-950 p-4 sm:grid-cols-3">
                  {PUBLIC_PAGES.map((page) => {
                    const checked = affectedPaths.includes(page.path);
                    return (
                      <label
                        key={page.path}
                        className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePath(page.path)}
                          className="h-4 w-4 accent-brand-400"
                        />
                        {page.label}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={loading || saving || !message.trim()}
                onClick={() => submitUpdate(manual, true)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-slate-200 disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </section>

          {/* Live preview */}
          <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900 p-6">
            <div>
              <h3 className="text-lg font-extrabold text-white">
                Public Screen Preview
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                What visitors see during maintenance or a gateway outage (502/503/504).
              </p>
            </div>

            <MaintenancePreview
              message={message}
              durationMinutes={durationMinutes}
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
