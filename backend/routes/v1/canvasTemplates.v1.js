import express from "express";
import { requireAuth } from "../../middleware/authMiddleware.js";

import {
  adminListTemplates,
  publicListTemplates,
  adminCreateTemplateFromProject,
  adminGetTemplate,
  adminUpdateTemplate,
  publicGetTemplate,
  useTemplate,
} from "../../controllers/canvasTemplatesController.js";

function requireAdmin(req, res, next) {
  const u = req.user || {};
  const t = String(u.accountType || u.plan || "").toUpperCase();
  if (t === "ADMIN") return next();
  return res.status(403).json({ ok: false, error: { code: "FORBIDDEN", message: "Admin only." } });
}

/**
 * PUBLIC router
 * Mounted at: /api/v1/public/canvas/templates
 * - GET /              list published
 * - GET /:id           public detail (published only)
 */
const publicRouter = express.Router();
publicRouter.get("/", publicListTemplates);
publicRouter.get("/templates", publicListTemplates); // compat
publicRouter.get("/:id", publicGetTemplate);

/**
 * ADMIN router
 * Mounted at: /api/v1/admin/canvas/templates
 * - GET /              list (all statuses)
 * - GET /:id           detail
 * - POST /             create template from project
 * - PATCH /:id         update (publish/unpublish, title, tags, price...)
 */
const adminRouter = express.Router();
adminRouter.use(requireAuth);
adminRouter.use(requireAdmin);

adminRouter.get("/", adminListTemplates);
adminRouter.get("/templates", adminListTemplates); // compat
adminRouter.get("/:id", adminGetTemplate);

adminRouter.post("/", express.json({ limit: "6mb" }), adminCreateTemplateFromProject);
adminRouter.post("/templates", express.json({ limit: "6mb" }), adminCreateTemplateFromProject); // compat
adminRouter.patch("/:id", express.json({ limit: "2mb" }), adminUpdateTemplate);

/**
 * WRAPPER (compat /api/v1/canvas/templates/*)
 * - /api/v1/canvas/templates           -> public list
 * - /api/v1/canvas/templates/:id       -> public detail
 * - /api/v1/canvas/templates/:id/use   -> authenticated use -> create new project from template
 */
const router = express.Router();
router.use("/", publicRouter);
router.post("/:id/use", requireAuth, useTemplate);
router.use("/admin", adminRouter); // compat old admin path if you ever used it

export { adminRouter as adminCanvasTemplatesV1Router, publicRouter as publicCanvasTemplatesV1Router };
export default router;
