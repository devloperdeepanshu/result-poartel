import {
  getEffectiveMaintenanceState,
  getRetryAfterSeconds,
  listSchedules,
} from "../utils/maintenance.js";
import { randomUUID } from "node:crypto";
import SiteSettings, { ALLOWED_PATHS } from "../models/SiteSettings.js";

export async function getPublicMaintenanceStatus(req, res) {
  try {
    const state = await getEffectiveMaintenanceState();
    res.set("Cache-Control", "no-store");
    return res.status(200).json({
      success: true,
      maintenance: state,
    });
  } catch (error) {
    console.error("Failed to fetch maintenance status:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load maintenance status.",
    });
  }
}

export async function getAdminMaintenanceStatus(req, res) {
  try {
    const state = await getEffectiveMaintenanceState();
    const doc = await SiteSettings.findOne({ key: "global" }).populate(
      "updatedBy",
      "username"
    );

    return res.status(200).json({
      success: true,
      maintenance: {
        ...state,
        updatedBy: doc?.updatedBy?.username || null,
        schedules: listSchedules(doc),
      },
    });
  } catch (error) {
    console.error("Failed to fetch admin maintenance status:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not load maintenance settings.",
    });
  }
}

export async function updateMaintenanceSettings(req, res) {
  try {
    const {
      maintenanceEnabled,
      message,
      estimatedMinutes,
      durationMinutes,
      scope,
      affectedPaths,
      settingsOnly,
    } = req.body || {};

    if (typeof maintenanceEnabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "maintenanceEnabled must be a boolean.",
      });
    }

    const update = {
      maintenanceEnabled,
      updatedBy: req.admin._id,
    };

    if (typeof message === "string") {
      const trimmed = message.trim();
      if (trimmed.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Maintenance message cannot be empty.",
        });
      }
      if (trimmed.length > 300) {
        return res.status(400).json({
          success: false,
          message: "Maintenance message must be 300 characters or fewer.",
        });
      }
      update.message = trimmed;
    }

    if (estimatedMinutes !== undefined) {
      const parsedEst = Number(estimatedMinutes);
      if (!Number.isFinite(parsedEst) || parsedEst < 1 || parsedEst > 1440) {
        return res.status(400).json({
          success: false,
          message: "estimatedMinutes must be between 1 and 1440.",
        });
      }
      update.estimatedMinutes = Math.round(parsedEst);
    }

    if (scope !== undefined) {
      if (scope !== "all" && scope !== "selected") {
        return res.status(400).json({
          success: false,
          message: "scope must be 'all' or 'selected'.",
        });
      }
      update.scope = scope;
    }

    if (affectedPaths !== undefined) {
      if (
        !Array.isArray(affectedPaths) ||
        affectedPaths.length === 0 ||
        !affectedPaths.every((p) => ALLOWED_PATHS.includes(p))
      ) {
        return res.status(400).json({
          success: false,
          message: "Select at least one valid public page (/, /results, /monthly).",
        });
      }
      update.affectedPaths = [...new Set(affectedPaths)];
    }

    if (!maintenanceEnabled) {
      update.expiresAt = null;
    } else if (durationMinutes === null || durationMinutes === 0 || durationMinutes === "") {
      update.expiresAt = null;
    } else if (durationMinutes !== undefined) {
      const parsedDuration = Number(durationMinutes);
      if (
        !Number.isFinite(parsedDuration) ||
        parsedDuration < 1 ||
        parsedDuration > 1440
      ) {
        return res.status(400).json({
          success: false,
          message: "durationMinutes must be between 1 and 1440 (or null for manual).",
        });
      }
      const roundedDuration = Math.round(parsedDuration);
      update.expiresAt = new Date(Date.now() + roundedDuration * 60 * 1000);
      if (estimatedMinutes === undefined) {
        update.estimatedMinutes = roundedDuration;
      }
    }

    if (settingsOnly === true) {
      // "Save Settings" must not switch maintenance on or off.
      delete update.maintenanceEnabled;
      delete update.expiresAt;
    } else if (!maintenanceEnabled) {
      // Switching off also ends any scheduled window that is running now.
      update.scheduleOffAt = new Date();
    }

    const updated = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("updatedBy", "username");

    const state = {
      ...(await getEffectiveMaintenanceState()),
      updatedBy: updated.updatedBy?.username || null,
    };

    console.log(
      `[Maintenance] ${state.active ? "ENABLED" : "DISABLED"} by admin "${
        req.admin.username
      }" (scope=${state.scope}, expiresAt=${state.expiresAt || "manual"})`
    );

    if (state.active) {
      res.set("Retry-After", String(getRetryAfterSeconds(state)));
    }

    return res.status(200).json({
      success: true,
      message: state.active
        ? "Maintenance mode enabled."
        : "Maintenance mode disabled. Public website is online.",
      maintenance: state,
    });
  } catch (error) {
    console.error("Failed to update maintenance settings:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not update maintenance settings.",
    });
  }
}

const MAX_SCHEDULES = 5;

function scheduleError(res, error) {
  console.error("Failed to update maintenance schedules:", error.message);
  return res.status(500).json({ success: false, message: "Could not save the schedule." });
}

export async function addMaintenanceSchedule(req, res) {
  try {
    const { startAt, durationMinutes, daily } = req.body || {};
    const fail = (message) => res.status(400).json({ success: false, message });

    const start = new Date(typeof startAt === "string" ? startAt : NaN);
    if (Number.isNaN(start.getTime())) return fail("Choose a start date and time.");
    if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 1380) {
      return fail("Duration must be between 1 minute and 23 hours.");
    }
    if (typeof daily !== "boolean") return fail("daily must be a boolean.");
    if (!daily && start.getTime() + durationMinutes * 60000 <= Date.now()) {
      return fail("That time has already passed.");
    }

    await getEffectiveMaintenanceState(); // Ensures the settings document exists.
    const current = await SiteSettings.findOne({ key: "global" });
    if (listSchedules(current).length >= MAX_SCHEDULES) {
      return fail(`You can keep up to ${MAX_SCHEDULES} schedules. Remove one first.`);
    }

    const item = {
      id: randomUUID(),
      startAt: start,
      durationMinutes,
      daily,
      createdAt: new Date(),
    };
    await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $push: { schedules: item }, $set: { updatedBy: req.admin._id } }
    );

    console.log(`[Maintenance] Schedule added by admin "${req.admin.username}"`);
    return getAdminMaintenanceStatus(req, res);
  } catch (error) {
    return scheduleError(res, error);
  }
}

export async function removeMaintenanceSchedule(req, res) {
  try {
    const { id } = req.params;
    const change =
      id === "legacy"
        ? { $set: { "schedule.startAt": null } }
        : { $pull: { schedules: { id } } };

    await SiteSettings.findOneAndUpdate({ key: "global" }, change);

    console.log(`[Maintenance] Schedule removed by admin "${req.admin.username}"`);
    return getAdminMaintenanceStatus(req, res);
  } catch (error) {
    return scheduleError(res, error);
  }
}
