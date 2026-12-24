import { useEffect, useState } from "react";
import { RefreshCw, Lock, ServerOff, Clock3, AlertOctagon } from "lucide-react";

function formatRemaining(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function MaintenanceScreen({ state, onRetry, retrying }) {
  const [remainingMs, setRemainingMs] = useState(() =>
    state?.expiresAt
      ? Math.max(0, new Date(state.expiresAt).getTime() - Date.now())
      : null
  );

  // Prevent background scrolling while locked in maintenance mode
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    if (!state?.expiresAt) {
      setRemainingMs(null);
      return undefined;
    }

    const target = new Date(state.expiresAt).getTime();
    if (Number.isNaN(target)) {
      setRemainingMs(null);
      return undefined;
    }

    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setRemainingMs(0);
        if (onRetry) {
          onRetry();
        }
        return false;
      }
      setRemainingMs(diff);
      return true;
    };

    if (!tick()) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      if (!tick()) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [state?.expiresAt, onRetry]);

  const isGateway = state?.reason === "gateway";
  const statusCode = state?.statusCode || 503;
  const StatusIcon = isGateway ? ServerOff : Lock;
  const message =
    state?.message ||
    "We're currently performing maintenance. Refreshing in 1–2 minutes.";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="maintenance-heading"
      className="fixed inset-0 z-[9999] flex min-h-screen w-screen flex-col items-center justify-center overflow-y-auto bg-[#090203] px-5 py-12 text-white select-none"
    >
      {/* Aggressive crimson grid & radial pulse */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(220,38,38,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(220,38,38,0.28) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-red-600/35 blur-3xl motion-safe:animate-pulse"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 right-1/4 h-80 w-80 rounded-full bg-red-800/30 blur-3xl"
      />

      {/* Top hazard stripe */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 h-1.5"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, #dc2626, #dc2626 14px, #1f0507 14px, #1f0507 28px)",
        }}
      />

      <main className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl border-2 border-red-600/80 bg-[#120406]/95 p-7 text-center shadow-[0_0_90px_-15px_rgba(220,38,38,0.75)] backdrop-blur-sm sm:p-10">
        {/* Inner red top bar */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-red-800 via-red-500 to-red-800 motion-safe:animate-pulse"
        />

        <div className="mx-auto mb-5 flex items-center justify-center gap-2 text-lg font-black uppercase tracking-[0.18em] text-red-200/90">
          <AlertOctagon size={18} className="text-red-500" />
          <span>
            Result<span className="text-red-500">Board</span>
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-red-400/50 bg-red-600 px-4 py-1.5 text-xs font-black uppercase tracking-[0.14em] text-white shadow-lg shadow-red-900/50">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-white motion-safe:animate-ping"
          />
          HTTP {statusCode} • Service Unavailable
        </div>

        <div className="relative mx-auto mt-7 flex h-20 w-20 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-2xl border-2 border-red-500/60 opacity-30 motion-safe:animate-ping"
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-red-500 bg-red-950/90 text-red-400 shadow-inner shadow-red-600/40">
            <StatusIcon size={36} strokeWidth={2.4} />
          </div>
        </div>

        <h1
          id="maintenance-heading"
          className="mt-6 text-2xl font-black uppercase tracking-tight text-white sm:text-4xl"
        >
          {isGateway ? "Server Down" : "Site Locked"}
        </h1>

        <p className="mt-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-red-400 sm:text-sm">
          {isGateway
            ? "Connection Unavailable"
            : "Maintenance Mode Active"}
        </p>

        <p className="mx-auto mt-4 max-w-md rounded-2xl border border-red-500/30 bg-red-950/50 px-4 py-3.5 text-sm font-medium leading-6 text-red-50 sm:text-base">
          {message}
        </p>

        {/* Bold animated progress indicator */}
        <div className="mx-auto mt-6 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-red-950">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-red-700 via-red-400 to-red-700 motion-safe:animate-pulse" />
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-2 rounded-full border border-red-500/40 bg-red-950/80 px-3.5 py-1.5 text-red-200">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border-2 border-red-500/30 border-t-red-400 motion-safe:animate-spin"
            />
            {isGateway ? "Reconnecting..." : "Refreshing in 1–2 min"}
          </span>

          {remainingMs !== null && remainingMs > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-600/20 px-3.5 py-1.5 tabular-nums text-white">
              <Clock3 size={13} className="text-red-400" />
              {formatRemaining(remainingMs)}
            </span>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-7 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg shadow-red-900/60 transition hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={retrying ? "animate-spin" : ""}
            />
            {retrying ? "Checking..." : "Retry Now"}
          </button>
        </div>

        <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-red-300/60">
          Public access is temporarily suspended
        </p>
      </main>

      {/* Bottom hazard stripe */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 h-1.5"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, #dc2626, #dc2626 14px, #1f0507 14px, #1f0507 28px)",
        }}
      />
    </div>
  );
}

export default MaintenanceScreen;
