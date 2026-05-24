import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * CanvasDocument (SSoT pointers + metadata)
 * - 1 document per project (unique projectId)
 * - versions are stored in CanvasDocumentVersion (snapshot)
 */
const CanvasDocumentSchema = new Schema(
  {
    schemaVersion: { type: Number, default: 1, min: 1, index: true },

    ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "CanvasProject", required: true, index: true },

    status: { type: String, enum: ["active", "archived"], default: "active", index: true },

    // Pointer na poslední aktivní verzi (ObjectId) + číslo verze pro rychlý read bez joinu
    activeVersion: { type: Schema.Types.ObjectId, ref: "CanvasDocumentVersion", default: null, index: true },
    activeVersionNumber: { type: Number, default: 0, min: 0, index: true },

    // Typ dokumentu (future: banner/post/ebook/...)
    kind: { type: String, default: "canvas", maxlength: 40, trim: true, index: true },

    /**
     * Metadata (nemá to být “doc” – jen parametry dokumentu)
     * - format: rozměry, jednotky, DPI, bleed, safe area...
     * - pagesCount: pro list
     * - assetsCount: pro list
     * - lastExportAt: pro list
     */
    meta: {
      type: Schema.Types.Mixed,
      default: {
        format: {
          unit: "px",
          width: 1080,
          height: 1080,
          dpi: 96,
          bleed: 0,
          safe: 0,
          background: "#ffffff",
        },
        pagesCount: 1,
        assetsCount: 0,
        lastExportAt: null,
      },
    },
  },
  { timestamps: true }
);

// 1 document per project (nejjednodušší a bezpečné)
CanvasDocumentSchema.index({ projectId: 1 }, { unique: true, name: "uniq_project_document" });
CanvasDocumentSchema.index({ ownerUserId: 1, status: 1, updatedAt: -1 }, { name: "by_owner_status_updated" });

export default models.CanvasDocument || model("CanvasDocument", CanvasDocumentSchema);
