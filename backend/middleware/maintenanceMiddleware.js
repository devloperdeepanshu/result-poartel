import {
  getEffectiveMaintenanceState,
  getRetryAfterSeconds,
  shouldBlockPublicApiRequest,
} from "../utils/maintenance.js";

function createMaintenanceMiddleware(routeGroup) {
  return async function maintenanceMiddleware(req, res, next) {
    try {
      const state = await getEffectiveMaintenanceState();

      if (shouldBlockPublicApiRequest(state, routeGroup)) {
        const retryAfter = getRetryAfterSeconds(state);
        res.set("Retry-After", String(retryAfter));
        res.set("Cache-Control", "no-store");

        return res.status(503).json({
          success: false,
          maintenance: true,
          status: 503,
          message: state.message,
          estimatedMinutes: state.estimatedMinutes,
          expiresAt: state.expiresAt,
          scope: state.scope,
          affectedPaths: state.affectedPaths,
        });
      }

      return next();
    } catch (error) {
      // Fail open on settings read errors so a transient issue does not take down the board.
      console.error("Maintenance middleware error:", error.message);
      return next();
    }
  };
}

export default createMaintenanceMiddleware;
