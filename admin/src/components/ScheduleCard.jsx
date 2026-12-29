import { useState } from "react";

const field =
  "mt-2 w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-brand-400";

function describe({ startAt, durationMinutes, daily }) {
  const date = new Date(startAt);
  const when = daily
    ? `Every day at ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
    : date.toLocaleString();
  return `${when} · ${durationMinutes / 60} hours`;
}

function ScheduleCard({ schedules, saving, onAdd, onRemove }) {
  const [startAt, setStartAt] = useState("");
  const [hours, setHours] = useState("5");
  const [daily, setDaily] = useState(false);

  function submit(event) {
    event.preventDefault();
    onAdd({
      startAt: new Date(startAt).toISOString(),
      durationMinutes: Math.round(Number(hours) * 60),
      daily,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-white/10 bg-slate-900 p-6">
      <div>
        <h3 className="text-lg font-extrabold text-white">Scheduled Maintenance</h3>
        <p className="mt-1 text-xs text-slate-400">
          Add up to 5 times. The website comes back by itself after each one.
        </p>
      </div>

      {schedules.length === 0 && (
        <p className="text-sm text-slate-400">No schedules yet.</p>
      )}
      <ul className="space-y-2">
        {schedules.map((item) => (
          <li key={item.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-slate-200">
            <span>{describe(item)}</span>
            <button type="button" disabled={saving} onClick={() => onRemove(item.id)}
              className="font-semibold text-rose-300 disabled:opacity-40">
              Remove
            </button>
          </li>
        ))}
      </ul>

      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
        Start date and time
        <input type="datetime-local" required value={startAt}
          onChange={(e) => setStartAt(e.target.value)} className={field} />
      </label>
      <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
        Duration (hours)
        <input type="number" min="0.5" max="23" step="0.5" required value={hours}
          onChange={(e) => setHours(e.target.value)} className={field} />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input type="checkbox" checked={daily} onChange={(e) => setDaily(e.target.checked)}
          className="h-4 w-4 accent-brand-400" />
        Repeat every day
      </label>

      <button type="submit" disabled={saving || schedules.length >= 5}
        className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-60">
        + Add schedule
      </button>
    </form>
  );
}

export default ScheduleCard;
