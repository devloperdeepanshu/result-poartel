import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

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

  // Prevent background scrolling while locked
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

  const statusCode = state?.statusCode || 503;
  const message =
    state?.message ||
    "The server is temporarily unavailable. Please try again shortly.";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="service-status-heading"
      className="fixed inset-0 z-[9999] flex min-h-screen w-screen flex-col items-center justify-center overflow-y-auto bg-[#0d0f12] px-5 py-12 text-slate-100"
    >
      {/* Clean top status bar */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 h-1 bg-red-600" />

      <main className="w-full max-w-lg rounded-xl border border-white/10 bg-[#14171c] p-7 shadow-2xl sm:p-9">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
          <span className="text-base font-bold tracking-tight text-white">
            Result<span className="text-red-500">Board</span>
          </span>

          <span className="inline-flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-red-400">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-red-500"
            />
            HTTP {statusCode}
          </span>
        </div>

        <div className="mt-6">
          <h1
            id="service-status-heading"
            className="text-xl font-bold tracking-tight text-white sm:text-2xl"
          >
            Service Temporarily Unavailable
          </h1>

          <p className="mt-2.5 text-sm leading-6 text-slate-300">
            {message}
          </p>
        </div>

        <dl className="mt-6 divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0f1216] text-xs">
          <div className="flex items-center justify-between px-4 py-3">
            <dt className="font-medium text-slate-400">Status Code</dt>
            <dd className="font-semibold tabular-nums text-slate-100">
              {statusCode} Service Unavailable
            </dd>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <dt className="font-medium text-slate-400">Server State</dt>
            <dd className="inline-flex items-center gap-1.5 font-semibold text-red-400">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-red-500"
              />
              Temporarily Down
            </dd>
          </div>

          <div className="flex items-center justify-between px-4 py-3">
            <dt className="font-medium text-slate-400">Estimated Retry</dt>
            <dd className="font-semibold tabular-nums text-slate-100">
              {remainingMs !== null && remainingMs > 0
                ? formatRemaining(remainingMs)
                : "~1 min"}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Please wait a moment and try refreshing.
          </p>

          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={retrying ? "animate-spin" : ""}
            />
            {retrying ? "Checking..." : "Retry"}
          </button>
        </div>
      </main>
    </div>
  );
}

export default MaintenanceScreen;
