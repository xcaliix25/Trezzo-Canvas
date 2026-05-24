import mongoose from "mongoose";

const CanvasTemplateSchema = new mongoose.Schema({
  title: String,
  description: String,

  category: String,
  subCategory: String,
  templateType: {
    type: String,
    enum: ["ebook","cv","menu","workout","post","funnel"]
  },

  pageSizePreset: String,
  aspectRatio: String,

  pricing: {
    type: String,
    enum: ["FREE","PAID"],
    default: "FREE"
  },

  authorId: mongoose.Types.ObjectId,

  publishedAt: Date,
  isPublished: { type: Boolean, default: false },

  currentRevision: { type: Number, required: true }
}, { timestamps: true });

export default mongoose.model("CanvasTemplate", CanvasTemplateSchema);
