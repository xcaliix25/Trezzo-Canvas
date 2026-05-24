import express from "express";
import { renderPreview } from "../../controllers/admin/canvasTemplateAdminController.js";

const router = express.Router();

router.post("/canvas/templates/:id/renderPreview", renderPreview);

export default router;
