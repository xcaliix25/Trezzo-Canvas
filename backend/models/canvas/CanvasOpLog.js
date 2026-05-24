import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * Append-only ops log for CanvasProject.
 * - Deterministic versioning: each op gets an incremented v.
 * - Dedupe: unique (projectId, opId)
 */
const CanvasOpLogSchema = new Schema(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "CanvasProject", required: true, index: true },
    ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },

    v: { type: Number, required: true, min: 1, index: true }, // version AFTER applying this op
    opId: { type: String, required: true, trim: true },        // client-generated uuid

    t: { type: String, required: true, trim: true },           // op type
    at: { type: Date, default: () => new Date(), index: true }, // client/server time
    p: { type: Schema.Types.Mixed, default: {} },               // payload
      // Inverse evidence (for undo/redo)
      invT: { type: String, trim: true, default: null },
      invP: { type: Schema.Types.Mixed, default: null },

      // Flags (optional)
      isUndo: { type: Boolean, default: false },
      undoOfV: { type: Number, default: null },
      isRedo: { type: Boolean, default: false },
      redoOfV: { type: Number, default: null },
  },
  { timestamps: true }
);

CanvasOpLogSchema.index({ projectId: 1, v: 1 }, { unique: true });
CanvasOpLogSchema.index({ projectId: 1, opId: 1 }, { unique: true });

export default models.CanvasOpLog || model("CanvasOpLog", CanvasOpLogSchema);
