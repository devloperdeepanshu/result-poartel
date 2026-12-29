import mongoose from "mongoose";

const ALLOWED_PATHS = ["/", "/results", "/monthly"];

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: "global",
      enum: ["global"],
    },
    maintenanceEnabled: {
      type: Boolean,
      default: false,
    },
    message: {
      type: String,
      default: "The server is temporarily unavailable. Please try again shortly.",
      trim: true,
      maxlength: 300,
    },
    estimatedMinutes: {
      type: Number,
      default: 1,
      min: 1,
      max: 1440,
    },
    scope: {
      type: String,
      enum: ["all", "selected"],
      default: "all",
    },
    affectedPaths: {
      type: [String],
      default: ALLOWED_PATHS,
      validate: {
        validator: (paths) =>
          Array.isArray(paths) &&
          paths.every((item) => ALLOWED_PATHS.includes(item)),
        message: "affectedPaths may only contain /, /results, or /monthly.",
      },
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    // Maintenance planned in advance, each one-time or repeating daily.
    schedules: {
      type: [
        {
          _id: false,
          id: { type: String, required: true },
          startAt: { type: Date, required: true },
          durationMinutes: { type: Number, required: true },
          daily: { type: Boolean, default: false },
          createdAt: { type: Date, required: true },
        },
      ],
      default: [],
    },
    // Single schedule saved by the previous version; still honoured.
    schedule: {
      startAt: { type: Date, default: null },
      durationMinutes: { type: Number, default: 300 },
      daily: { type: Boolean, default: false },
    },
    // Last manual switch-off: windows already running then stay off.
    scheduleOffAt: { type: Date, default: null },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  { timestamps: true }
);

export { ALLOWED_PATHS };
export default mongoose.model("SiteSettings", siteSettingsSchema);
