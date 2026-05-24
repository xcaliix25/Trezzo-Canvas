import mongoose from "mongoose";

const Schema = new mongoose.Schema({
  templateId: mongoose.Types.ObjectId,
  revision: Number,

  previewUrl: String,
  thumbUrl: String,
  pagesCount: Number,
  dominantColors: [String]
}, { timestamps: true });

export default mongoose.model("CanvasTemplatePreview", Schema);
