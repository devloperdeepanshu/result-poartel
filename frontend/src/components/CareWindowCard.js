import { useEffect, useState } from "react";
import { Clock3, ShieldAlert, Server, X } from "lucide-react";
import {
  CARE_CARD_DISMISSED_KEY,
  CARE_WINDOW_EXPIRY_ISO,
  CARE_WINDOW_RENEWED,
  SHOW_ADMIN_CARE_CARD,
} from "../config/careWindow";

const MAX_TIMEOUT_MS = 2147483647;

function isDismissedThisSession() {
  try {
    return window.sessionStorage.getItem(CARE_CARD_DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

function CareWindowCard({
  enabled = SHOW_ADMIN_CARE_CARD,
  expiryIso = CARE_WINDOW_EXPIRY_ISO,
  isRenewed = CARE_WINDOW_RENEWED,
}) {
  const [dismissed, setDismissed] = useState(isDismissedThisSession);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const expiryMs = new Date(expiryIso).getTime();
  const isExpired =
    !Number.isNaN(expiryMs) && nowMs >= expiryMs && !isRenewed;

  useEffect(() => {
    if (!enabled || dismissed || isRenewed || Number.isNaN(expiryMs)) {
      return undefined;
    }

    const remaining = expiryMs - Date.now();
    if (remaining <= 0) {
      setNowMs(Date.now());
      return undefined;
    }

    const delay = Math.min(remaining, MAX_TIMEOUT_MS);
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, delay);

    return () => window.clearTimeout(timer);
  }, [dismissed, enabled, expiryMs, isRenewed, nowMs]);

  if (!enabled || isRenewed || dismissed) {
    return null;
  }

  function handleDismiss() {
    try {
      window.sessionStorage.setItem(CARE_CARD_DISMISSED_KEY, "true");
    } catch {
      // Ignore storage failures so dismissal still works in memory
    }
    setDismissed(true);
  }

  const cardTheme = isExpired
    ? {
        wrapper: "border-rose-300/80 border-l-rose-700",
        badge: "border-rose-200 bg-rose-50 text-rose-900",
        dot: "bg-rose-700",
        label: "Care Window Ended",
        icon: ShieldAlert,
        iconColor: "text-rose-700",
        planCard: "border-rose-200/70 bg-rose-50/40",
      }
    : {
        wrapper: "border-amber-300/90 border-l-amber-600",
        badge: "border-amber-300 bg-amber-50 text-amber-900",
        dot: "bg-amber-600",
        label: "Care Window Notice",
        icon: Clock3,
        iconColor: "text-amber-700",
        planCard: "border-amber-200/80 bg-amber-50/40",
      };

  const StatusIcon = cardTheme.icon;

  return (
    <section
      aria-label="Care and Priority Window Status"
      data-status={isExpired ? "expired" : "active"}
      className={`relative rounded-2xl border border-l-4 bg-white p-5 shadow-soft sm:p-6 ${cardTheme.wrapper}`}
    >
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss care window notice"
        title="Dismiss for this session"
        className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
      >
        <X size={18} />
      </button>

      <div className="grid gap-6 pr-8 lg:grid-cols-[1.35fr_0.95fr] lg:items-center lg:pr-10">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold tracking-wide ${cardTheme.badge}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${cardTheme.dot}`}
                aria-hidden="true"
              />
              {cardTheme.label}
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <StatusIcon
              size={20}
              className={`mt-0.5 shrink-0 ${cardTheme.iconColor}`}
              aria-hidden="true"
            />
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Care &amp; Priority Window ends on 24 Dec, 9:00 PM IST.
            </h2>
          </div>

          <div className="space-y-2 pl-0 text-sm leading-6 sm:pl-7">
            <p className="flex items-start gap-2 font-medium text-slate-800">
              <Server
                size={16}
                className="mt-1 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span>Hosting &amp; database remain active for the 1-year term.</span>
            </p>
            <p className="text-slate-600">
              After this window, peak-time/live maintenance and priority support
              are no longer included (moves to standard/unmanaged).
            </p>
          </div>
        </div>

        <div
          className={`rounded-xl border p-4 sm:p-5 ${cardTheme.planCard}`}
        >
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-700">
            Renew Plan
          </p>

          <div className="mt-3 space-y-2.5">
            <div className="flex items-baseline justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <span className="text-sm font-semibold text-slate-800">
                Monthly Care
              </span>
              <span className="text-sm font-extrabold tabular-nums text-slate-900">
                ₹2,000/mo
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold text-slate-800">
                  Annual Lock
                </span>
                <span className="text-sm font-extrabold tabular-nums text-slate-900">
                  ₹18,000–₹20,000/yr
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                (12-month coverage + rate lock)
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CareWindowCard;
