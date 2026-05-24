import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * CanvasProjectUnlock
 * - evidence jednorázového odemčení projektu (FREE plan)
 * - SSoT pro export / download / publish
 */
const CanvasProjectUnlockSchema = new Schema(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "CanvasProject",
      required: true,
      index: true,
      unique: true,
    },

    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    planAtPurchase: {
      type: String,
      enum: ["FREE"],
      required: true,
    },

    priceMinor: {
      type: Number,
      required: true,
      min: 0,
    },

    currency: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8,
    },

    provider: {
      type: String,
      default: "stripe",
      trim: true,
    },

    providerSessionId: {
      type: String,
      trim: true,
      index: true,
    },

    unlockedAt: {
      type: Date,
      default: () => new Date(),
      index: true,
    },

    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

CanvasProjectUnlockSchema.index(
  { ownerUserId: 1, projectId: 1 },
  { unique: true }
);

export default models.CanvasProjectUnlock ||
  model("CanvasProjectUnlock", CanvasProjectUnlockSchema);
