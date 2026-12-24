import { RefreshCw } from "lucide-react";

function MaintenancePreview({ message, durationMinutes }) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0d0f12] p-5">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-red-600" />

      <div className="rounded-lg border border-white/10 bg-[#14171c] p-5 text-left">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <span className="text-sm font-bold tracking-tight text-white">
            Result<span className="text-red-500">Board</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-red-400">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
            HTTP 503
          </span>
        </div>

        <h3 className="mt-4 text-base font-bold tracking-tight text-white">
          Service Temporarily Unavailable
        </h3>

        <p className="mt-2 text-xs leading-5 text-slate-300">
          {message ||
            "The server is temporarily unavailable. Please try again shortly."}
        </p>

        <dl className="mt-4 divide-y divide-white/10 rounded-md border border-white/10 bg-[#0f1216] text-[11px]">
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-slate-400">Status Code</dt>
            <dd className="font-semibold text-slate-100">503 Service Unavailable</dd>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-slate-400">Server State</dt>
            <dd className="inline-flex items-center gap-1 font-semibold text-red-400">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
              Temporarily Down
            </dd>
          </div>
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-slate-400">Estimated Retry</dt>
            <dd className="font-semibold tabular-nums text-slate-100">
              {durationMinutes ? `${durationMinutes} min` : "~1 min"}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-500">
            Please wait and retry.
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white">
            <RefreshCw size={11} />
            Retry
          </span>
        </div>
      </div>
    </div>
  );
}

export default MaintenancePreview;
