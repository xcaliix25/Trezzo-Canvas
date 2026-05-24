import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

const CanvasAssetSchema = new Schema(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // pokud je asset svázaný s projektem/dokumentem
    projectId: { type: Schema.Types.ObjectId, ref: "CanvasProject", default: null, index: true },
    documentId: { type: Schema.Types.ObjectId, ref: "CanvasDocument", default: null, index: true },

    kind: { type: String, enum: ["image", "font", "pdf", "other"], default: "image", index: true },


    // UI metadata
    title: { type: String, default: "", trim: true },
    tags: { type: [String], default: [] },
    folderId: { type: String, default: "root", trim: true },
    filename: { type: String, default: "", trim: true },
    mime: { type: String, default: "", trim: true },
    bytes: { type: Number, default: 0 },

    // content hash (dedupe)
    sha256: { type: String, default: null, index: true },

    // kde je to uložené (local/s3/r2…)
    storage: {
      provider: { type: String, default: "local", trim: true }, // local|s3|r2...
      key: { type: String, default: "", trim: true }, // path / object key
      url: { type: String, default: null }, // public url (optional)
    },

    // pro GDPR/cleanup a revize
    status: { type: String, enum: ["active", "deleted"], default: "active", index: true },
  },
  { timestamps: true }
);
/* TM_CANVAS_ASSET_INDEXES_V3_1 */
try {
  // Core list/sort (per owner + status) - stable ordering
  CanvasAssetSchema.index({ ownerUserId: 1, status: 1, createdAt: -1, _id: -1 });

  // Folder listing
  CanvasAssetSchema.index({ ownerUserId: 1, folderId: 1, status: 1, createdAt: -1, _id: -1 });

  // Tag filtering
  CanvasAssetSchema.index({ ownerUserId: 1, tags: 1, status: 1, createdAt: -1 });

  // Dedupe (same owner + same content hash + same size; keeps history via createdAt)
  CanvasAssetSchema.index({ ownerUserId: 1, sha256: 1, bytes: 1, status: 1, createdAt: -1 });

  // Optional text search (Mongo allows only ONE text index per collection)
  CanvasAssetSchema.index({ title: "text" });
} catch (_) {}
/* /TM_CANVAS_ASSET_INDEXES_V3_1 */


// Dedupe index: same owner + same content

export default models.CanvasAsset || model("CanvasAsset", CanvasAssetSchema);
