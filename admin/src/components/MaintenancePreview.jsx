import { Wrench, RefreshCw, Clock3 } from "lucide-react";

function MaintenancePreview({ message, durationMinutes }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950 p-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(250,204,21,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(250,204,21,0.16) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-sm rounded-2xl border border-white/10 bg-slate-900/90 p-5">
        <p className="text-sm font-extrabold">
          Result<span className="text-brand-400">Board</span>
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-300">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          503 Service Unavailable
        </div>

        <div className="mx-auto mt-4 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-brand-400">
          <Wrench size={20} />
        </div>

        <h3 className="mt-3 text-base font-extrabold text-white">
          Service Temporarily Unavailable
        </h3>

        <p className="mt-2 text-xs leading-5 text-slate-300">
          {message ||
            "We're currently performing maintenance. Refreshing in 1–2 minutes."}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
            <Clock3 size={11} className="text-brand-400" />
            {durationMinutes ? `Auto-restore: ${durationMinutes} min` : "Refreshing in 1–2 min"}
          </span>
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-400 px-4 py-1.5 text-xs font-bold text-slate-950">
          <RefreshCw size={12} />
          Retry
        </div>
      </div>
    </div>
  );
}

export default MaintenancePreview;
