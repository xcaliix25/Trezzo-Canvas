import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

/**
 * CanvasDocumentVersion (immutable snapshot)
 * - snapshot = full editor document JSON used by engine
 * - doc is kept for backward compatibility but should mirror snapshot
 */
const CanvasDocumentVersionSchema = new Schema(
  {
    schemaVersion: { type: Number, default: 1, min: 1, index: true },

    ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    documentId: { type: Schema.Types.ObjectId, ref: "CanvasDocument", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "CanvasProject", required: true, index: true },

    version: { type: Number, required: true, min: 1, index: true },

    // Back-compat (legacy field). Keep but do not treat as SSoT.
    doc: { type: Schema.Types.Mixed, default: {} },

    // SSoT snapshot (engine reads this)
    snapshot: { type: Schema.Types.Mixed, default: {} },

    // Metadata about snapshot
    meta: { type: Schema.Types.Mixed, default: {} },

    sizeBytes: { type: Number, default: 0 },
    contentHash: { type: String, default: null, trim: true, index: true }, // sha256/sha1 (optional)
  },
  { timestamps: true }
);

CanvasDocumentVersionSchema.index(
  { documentId: 1, version: -1 },
  { unique: true, name: "uniq_document_version_desc" }
);

CanvasDocumentVersionSchema.index(
  { projectId: 1, createdAt: -1 },
  { name: "by_project_created_desc" }
);

// Helpful for dedupe / unchanged autosave (sparse => only if hash exists)
CanvasDocumentVersionSchema.index(
  { documentId: 1, contentHash: 1 },
  { sparse: true, name: "by_document_hash_sparse" }
);

export default models.CanvasDocumentVersion || model("CanvasDocumentVersion", CanvasDocumentVersionSchema);
