import { Lock, RefreshCw, Clock3, AlertOctagon } from "lucide-react";

function MaintenancePreview({ message, durationMinutes }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-red-600/80 bg-[#090203] p-6 text-center">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(220,38,38,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(220,38,38,0.28) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, #dc2626, #dc2626 10px, #1f0507 10px, #1f0507 20px)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-sm rounded-2xl border border-red-600/70 bg-[#120406]/95 p-5 shadow-[0_0_50px_-10px_rgba(220,38,38,0.65)]">
        <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.16em] text-red-200">
          <AlertOctagon size={13} className="text-red-500" />
          Result<span className="text-red-500">Board</span>
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          HTTP 503 • Service Unavailable
        </div>

        <div className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-red-500 bg-red-950 text-red-400">
          <Lock size={22} />
        </div>

        <h3 className="mt-3 text-base font-black uppercase tracking-tight text-white">
          Server Down
        </h3>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-red-400">
          Restarting Server in 1 Min
        </p>

        <p className="mt-3 rounded-xl border border-red-500/30 bg-red-950/50 px-3 py-2 text-xs leading-5 text-red-50">
          {message ||
            "Server is down for priority maintenance. Restarting server in 1 min."}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] font-bold uppercase text-red-200">
          <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 bg-red-950 px-2.5 py-1">
            <Clock3 size={10} className="text-red-400" />
            {durationMinutes ? `Auto-restore: ${durationMinutes} min` : "Restarting in 1 min"}
          </span>
        </div>

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-white">
          <RefreshCw size={12} />
          Retry Now
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1"
        style={{
          backgroundImage:
            "repeating-linear-gradient(-45deg, #dc2626, #dc2626 10px, #1f0507 10px, #1f0507 20px)",
        }}
      />
    </div>
  );
}

export default MaintenancePreview;
