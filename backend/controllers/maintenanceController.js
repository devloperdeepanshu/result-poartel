import {
  getEffectiveMaintenanceState,
  getRetryAfterSeconds,
} from "../utils/maintenance.js";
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

    const updated = await SiteSettings.findOneAndUpdate(
      { key: "global" },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("updatedBy", "username");

    const state = {
      active: Boolean(updated.maintenanceEnabled),
      maintenanceEnabled: Boolean(updated.maintenanceEnabled),
      message: updated.message,
      estimatedMinutes: updated.estimatedMinutes,
      scope: updated.scope,
      affectedPaths: updated.affectedPaths,
      expiresAt: updated.expiresAt ? updated.expiresAt.toISOString() : null,
      updatedAt: updated.updatedAt ? updated.updatedAt.toISOString() : null,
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
