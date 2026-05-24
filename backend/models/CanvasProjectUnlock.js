import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * CanvasProjectUnlock
 * - for FREE plan: a record here means export/publish unlocked for a given project (or global, if projectId null)
 * - paid plans: unlocked by plan (no record needed)
 */
const CanvasProjectUnlockSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, required: true, index: true },

    action: { type: String, required: true, default: "CANVAS_EXPORT", index: true },

    provider: { type: String, required: true, default: "stripe", index: true },
    providerSessionId: { type: String, required: true, index: true },

    currency: { type: String, required: true },
    priceMinor: { type: Number, required: true },

    unlockedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, default: null }, // optional future expiry
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

// hard uniqueness: one unlock per user+project+action
CanvasProjectUnlockSchema.index({ userId: 1, projectId: 1, action: 1 }, { unique: true });

// also avoid duplicates by provider session
CanvasProjectUnlockSchema.index({ provider: 1, providerSessionId: 1 }, { unique: true });

export default mongoose.models.CanvasProjectUnlock ||
  mongoose.model("CanvasProjectUnlock", CanvasProjectUnlockSchema);
