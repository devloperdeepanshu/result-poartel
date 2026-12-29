import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getPublicMaintenanceStatus,
  getAdminMaintenanceStatus,
  updateMaintenanceSettings,
  updateMaintenanceSchedule,
} from "../controllers/maintenanceController.js";

const router = express.Router();

// Public status check (never blocked)
router.get("/status", getPublicMaintenanceStatus);

// Protected admin controls (never blocked)
router.get("/admin", authMiddleware, getAdminMaintenanceStatus);
router.put("/admin", authMiddleware, updateMaintenanceSettings);
router.put("/admin/schedule", authMiddleware, updateMaintenanceSchedule);

export default router;
