import mongoose from "mongoose";

const { Schema } = mongoose;

const CanvasProjectSchema = new Schema(
  {
    
      schemaVersion: { type: Number, default: 1, min: 1, index: true },
ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },


    documentId: { type: Schema.Types.ObjectId, ref: "CanvasDocument", default: null, index: true },
    currentVersion: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "archived"], default: "active", index: true },

    title: { type: String, default: "Untitled", maxlength: 140, trim: true },
    kind: { type: String, default: "canvas", maxlength: 40, trim: true }, // future: "banner", "post", "ebook", ...

    // Editor document payload (JSON)
    doc: { type: Schema.Types.Mixed, default: {} },

    // Optional metadata (size, theme, etc.)
    meta: { type: Schema.Types.Mixed, default: {} },

    // lightweight stats (optional)
    stats: {
      openedCount: { type: Number, default: 0 },
      exportedCount: { type: Number, default: 0 },
      lastOpenedAt: { type: Date, default: null },
      lastExportedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

// Common query helpers
CanvasProjectSchema.index({ ownerUserId: 1, status: 1, updatedAt: -1 });

CanvasProjectSchema.index({ ownerUserId: 1, documentId: 1 });
export default mongoose.models.CanvasProject ||
  mongoose.model("CanvasProject", CanvasProjectSchema);
