import { useEffect, useState } from "react";
import { RefreshCw, Wrench, ServerOff, Clock3 } from "lucide-react";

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
  const StatusIcon = isGateway ? ServerOff : Wrench;
  const message =
    state?.message ||
    "We're currently performing maintenance. Refreshing in 1–2 minutes.";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-slate-950 px-5 py-14 text-white">
      {/* Subtle technical grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(250,204,21,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.16) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-brand-400/15 blur-3xl motion-safe:animate-pulse"
      />

      <main className="relative z-10 w-full max-w-xl rounded-3xl border border-white/10 bg-slate-900/90 p-7 text-center shadow-2xl backdrop-blur sm:p-10">
        <div className="mx-auto mb-6 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight">
          <span>
            Result<span className="text-brand-400">Board</span>
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1.5 text-xs font-bold tracking-wider text-amber-300">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-amber-400 motion-safe:animate-pulse"
          />
          {statusCode} Service Unavailable
        </div>

        <div className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-brand-400">
          <StatusIcon size={30} />
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Service Temporarily Unavailable
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-300 sm:text-base">
          {message}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-400">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border-2 border-brand-400/30 border-t-brand-400 motion-safe:animate-spin"
            />
            {isGateway ? "Reconnecting to server..." : "Refreshing in 1–2 minutes"}
          </span>

          {remainingMs !== null && remainingMs > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 tabular-nums text-slate-200">
              <Clock3 size={13} className="text-brand-400" />
              Est. {formatRemaining(remainingMs)}
            </span>
          )}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-brand-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={retrying ? "animate-spin" : ""}
            />
            {retrying ? "Checking status..." : "Retry"}
          </button>
        </div>

        <p className="mt-6 text-xs text-slate-500">
          Thank you for your patience. Your saved results remain intact.
        </p>
      </main>
    </div>
  );
}

export default MaintenanceScreen;
