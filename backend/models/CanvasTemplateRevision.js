import mongoose from "mongoose";

const Schema = new mongoose.Schema({
  templateId: mongoose.Types.ObjectId,
  revision: Number,
  canvasDoc: Object,
  createdBy: mongoose.Types.ObjectId
}, { timestamps: true });

export default mongoose.model("CanvasTemplateRevision", Schema);
