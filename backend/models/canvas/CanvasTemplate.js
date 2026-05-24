import mongoose from "mongoose";
const { Schema, model, models } = mongoose;

const CanvasTemplateSchema = new Schema(
  {
    ownerUserId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true }, // kdo vytvořil (admin)

    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },

    title: { type: String, required: true, trim: true, maxlength: 140 },
    kind: { type: String, default: "canvas", trim: true, maxlength: 40 },

    tags: { type: [String], default: [] },

    // reference na zdrojový projekt+verzi (šablona je "snapshot" z verze)
    sourceProjectId: { type: Schema.Types.ObjectId, ref: "CanvasProject", required: true, index: true },
    sourceDocumentId: { type: Schema.Types.ObjectId, ref: "CanvasDocument", required: true, index: true },
    sourceVersion: { type: Number, required: true, min: 1 },

    // cache/snapshot pro rychlé “Use template” (bez joinů)
    doc: { type: Schema.Types.Mixed, default: {} },
    meta: { type: Schema.Types.Mixed, default: {} },
    sizeBytes: { type: Number, default: 0 },

    // monetizace (teď zatím jen placeholder)
    priceMinor: { type: Number, default: 0 },
    currency: { type: String, default: "CZK", trim: true, maxlength: 8 },
  },
  { timestamps: true }
);

CanvasTemplateSchema.index({ status: 1, kind: 1, updatedAt: -1, _id: -1 });
CanvasTemplateSchema.index({ status: 1, tags: 1, updatedAt: -1, _id: -1 });
CanvasTemplateSchema.index({ title: "text", tags: "text" });

export default models.CanvasTemplate || model("CanvasTemplate", CanvasTemplateSchema);
