import SiteSettings, { ALLOWED_PATHS } from "../models/SiteSettings.js";

const DEFAULT_MESSAGE =
  "The server is temporarily unavailable. Please try again shortly.";

const DAY_MS = 24 * 60 * 60 * 1000;

// The scheduled window that covers `now` and has not been switched off.
// A daily schedule repeats every 24 hours (India has no daylight saving time).
export function runningScheduleWindow(doc, now = Date.now()) {
  if (!doc?.schedule?.startAt) return null;

  let start = new Date(doc.schedule.startAt).getTime();
  if (now < start) return null;
  if (doc.schedule.daily) start += Math.floor((now - start) / DAY_MS) * DAY_MS;

  const end = start + doc.schedule.durationMinutes * 60000;
  const skippedUntil = doc.scheduleSkipUntil
    ? new Date(doc.scheduleSkipUntil).getTime()
    : 0;

  return now < end && skippedUntil < end ? { start, end } : null;
}

// Manual switch and schedule combined: either one turns maintenance on.
function formatMaintenanceResponse(doc, manual) {
  const planned = runningScheduleWindow(doc);
  const active = manual || Boolean(planned);

  // With both running, the later end wins; manual without expiry has no end.
  let endsAt = manual ? doc.expiresAt : null;
  if (planned && (!manual || (endsAt && endsAt.getTime() < planned.end))) {
    endsAt = new Date(planned.end);
  }

  return {
    active,
    manual: Boolean(manual),
    scheduled: Boolean(planned),
    maintenanceEnabled: active,
    message: doc?.message || DEFAULT_MESSAGE,
    estimatedMinutes: doc?.estimatedMinutes || 1,
    scope: doc?.scope || "all",
    affectedPaths:
      Array.isArray(doc?.affectedPaths) && doc.affectedPaths.length > 0
        ? doc.affectedPaths
        : ALLOWED_PATHS,
    expiresAt: endsAt ? endsAt.toISOString() : null,
    updatedAt: doc?.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

export async function getOrCreateSettings() {
  let settings = await SiteSettings.findOne({ key: "global" });
  if (!settings) {
    settings = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      {
        $setOnInsert: {
          key: "global",
          maintenanceEnabled: false,
          message: DEFAULT_MESSAGE,
          estimatedMinutes: 1,
          scope: "all",
          affectedPaths: ALLOWED_PATHS,
          expiresAt: null,
        },
      },
      { new: true, upsert: true }
    );
  }
  return settings;
}

export async function getEffectiveMaintenanceState() {
  const settings = await getOrCreateSettings();

  if (!settings.maintenanceEnabled) {
    return formatMaintenanceResponse(settings, false);
  }

  if (settings.expiresAt && settings.expiresAt.getTime() <= Date.now()) {
    const expired = await SiteSettings.findOneAndUpdate(
      {
        key: "global",
        maintenanceEnabled: true,
        expiresAt: { $lte: new Date() },
      },
      {
        $set: {
          maintenanceEnabled: false,
          expiresAt: null,
        },
      },
      { new: true }
    );

    if (expired) {
      console.log(
        "[Maintenance] Auto-restored site to online state after expiry."
      );
      return formatMaintenanceResponse(expired, false);
    }

    // Re-read in case an admin concurrently updated maintenance settings.
    const latest = await SiteSettings.findOne({ key: "global" });
    const latestActive = Boolean(
      latest?.maintenanceEnabled &&
        (!latest.expiresAt || latest.expiresAt.getTime() > Date.now())
    );
    return formatMaintenanceResponse(latest, latestActive);
  }

  return formatMaintenanceResponse(settings, true);
}

export function getRetryAfterSeconds(state) {
  if (state.expiresAt) {
    const diff = Math.ceil(
      (new Date(state.expiresAt).getTime() - Date.now()) / 1000
    );
    if (diff > 0) {
      return Math.min(diff, 3600);
    }
  }
  return Math.max(60, Math.min((state.estimatedMinutes || 2) * 60, 3600));
}

export function shouldBlockPublicApiRequest(state, routeGroup) {
  if (!state.active) {
    return false;
  }

  if (state.scope === "all") {
    return true;
  }

  const paths = state.affectedPaths || [];
  if (routeGroup === "current") {
    return paths.includes("/") || paths.includes("/results");
  }
  if (routeGroup === "history") {
    return paths.includes("/monthly");
  }
  if (routeGroup === "locations") {
    return paths.includes("/") && paths.includes("/results") && paths.includes("/monthly");
  }

  return false;
}
