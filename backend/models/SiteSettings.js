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
      default:
        "We're currently performing maintenance. Refreshing in 1–2 minutes.",
      trim: true,
      maxlength: 300,
    },
    estimatedMinutes: {
      type: Number,
      default: 2,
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
