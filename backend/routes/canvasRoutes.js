import express from "express";
import { exportCanvasV1 } from "../controllers/canvasExportController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { requireEntitlement } from "../middleware/monetizationSSoT.js";

import { attachCanvasMonetizationSSoT } from "../middleware/attachCanvasMonetizationSSoT.js";
import {
  listMyProjects,
  getProjectById,
  createProject,
  updateProject,
  duplicateProject,
  archiveProject,
} from "../controllers/canvasController.js";

export const publicCanvasRouter = express.Router();

// GET /api/public/canvas/overview
publicCanvasRouter.get("/overview", (_req, res) => {
  res.json({ ok: true, scope: "public", feature: "canvas", ts: new Date().toISOString() });
});

const router = express.Router();

// all private canvas endpoints require auth
router.use(requireAuth);

// GET /api/canvas/overview
router.get("/overview", (req, res) => {
  res.json({
    ok: true,
    scope: "private",
    feature: "canvas",
    plan: req.user?.plan || req.user?.accountType || "FREE",
    ts: new Date().toISOString(),
  });
});

// --- CRUD (Mongo) ---
// GET /api/canvas/my
router.get("/my", listMyProjects);

// GET /api/canvas/:id
router.get("/:id", getProjectById);

// POST /api/canvas
router.post("/", express.json({ limit: "2mb" }), createProject);

// PATCH /api/canvas/:id
router.patch("/:id", express.json({ limit: "4mb" }), updateProject);

// duplicate + archive
router.post("/:id/duplicate", duplicateProject);
router.post("/:id/archive", archiveProject);

/**
 * POST /api/canvas/open
 * - FREE může editor otevřít, paywall řeší akce/export
 */
router.post("/open", attachCanvasMonetizationSSoT, requireEntitlement("CANVAS_OPEN"), express.json({ limit: "128kb" }), async (req, res) => {
  // if client sends projectId, just echo it; otherwise create ephemeral id
  const pid = (req.body && (req.body.projectId || req.body.id)) ? String(req.body.projectId || req.body.id) : `cv_${Date.now()}`;
  res.json({ ok: true, opened: true, projectId: pid });
});

/**
 * POST /api/canvas/export
 * - FREE vždy 402 (paid action), PLUS/BIZ ok
 */
router.post("/export", attachCanvasMonetizationSSoT, requireEntitlement("CANVAS_EXPORT"), express.json({ limit: "256kb" }), (_req, res) => {
    return exportCanvasV1(req, res, next);
  });
export default router;
