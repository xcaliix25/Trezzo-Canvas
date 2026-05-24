import express from "express";
import { exportCanvasV1 } from "../../controllers/canvasExportController.js";
import mongoose from "mongoose";
import CanvasProject from "../../models/canvas/CanvasProject.js";
import { requireCanvasExportUnlocked, requireCanvasPublishUnlocked } from "../../middleware/canvasPaywall.js";

import {
  requireAuth } from "../../middleware/authMiddleware.js";
import { requireEntitlement } from "../../middleware/monetizationSSoT.js";

import { attachCanvasMonetizationSSoT } from "../../middleware/attachCanvasMonetizationSSoT.js";
import canvasOpsRouter from "./canvasOpsRoutes.js";
import {
  listMyProjects,
  getProjectById,
  createProject,
  updateProject,
  duplicateProject,
  archiveProject,
  getCurrentProject,
  listProjectVersions,
  createProjectVersion} from "../../controllers/canvasController.js";

export const publicCanvasV1Router = express.Router();

publicCanvasV1Router.get("/overview", (_req, res) => {
  res.json({ ok: true, scope: "public", feature: "canvas", v: 1, ts: new Date().toISOString() });
});


const router = express.Router();


const { Types } = mongoose;
function asObjectId(x) {
  if (!x) return null;
  const s = String(x);
  if (!Types.ObjectId.isValid(s)) return null;
  return new Types.ObjectId(s);
}


async function loadCanvasProjectToReq(req, res, next) {
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return res.status(401).json({ ok:false, error:{ code:"AUTH_REQUIRED", message:"Nepřihlášený uživatel." } });

    const pid = asObjectId(req.params.id);
    if (!pid) return res.status(400).json({ ok:false, error:{ code:"BAD_ID", message:"Neplatné id." } });

    const project = await CanvasProject.findOne({ _id: pid, ownerUserId: owner }).lean();
    if (!project) return res.status(404).json({ ok:false, error:{ code:"NOT_FOUND", message:"Projekt nenalezen." } });

    req.canvasProject = project;
    return next();
  } catch (err) {
    return res.status(500).json({ ok:false, error:{ code:"CANVAS_PROJECT_LOAD_FAILED", message:"Načtení projektu selhalo." }, details:String(err?.message||err) });
  }
}
router.use(requireAuth);


// GET /api/v1/canvas/overview
router.get("/overview", (req, res) => {
  res.json({
    ok: true,
    scope: "private",
    feature: "canvas",
    v: 1,
    plan: req.user?.plan || req.user?.accountType || "FREE",
    ts: new Date().toISOString(),
  });
});


// canonical resources
router.get("/projects", listMyProjects);
router.post("/projects", express.json({ limit: "2mb" }), createProject);
router.get("/projects/:id", getProjectById);
router.patch("/projects/:id", express.json({ limit: "4mb" }), updateProject);

router.post("/projects/:id/duplicate", duplicateProject);
router.post("/projects/:id/archive", archiveProject);

// actions
router.post(
  "/projects/:id/open",
  attachCanvasMonetizationSSoT, requireEntitlement("CANVAS_OPEN"),
  express.json({ limit: "128kb" }),
  (req, res) => res.json({ ok: true, opened: true, projectId: String(req.params.id) })
);


/**
 * Compat alias:
 * POST /api/v1/canvas/export  body: { projectId }
 * -> forwards to /projects/:id/export pipeline
 */
router.post("/export",
  attachCanvasMonetizationSSoT,  express.json({ limit: "256kb" }),
  (req, _res, next) => {
    const pid = req.body?.projectId || req.body?.id || null;
    if (pid) req.params = { ...(req.params || {}), id: String(pid) };
    return next();
  },
  loadCanvasProjectToReq,
  requireCanvasExportUnlocked,
  (req, res, next) => exportCanvasV1(req, res, next)
);

router.post(
  "/projects/:id/export",
  attachCanvasMonetizationSSoT,
  express.json({ limit: "256kb" }),
  (req, _res, next) => {
    // normalize body: exportCanvasV1 expects projectId in body (same as /export compat)
    req.body = req.body && typeof req.body === "object" ? req.body : {};
    if (!req.body.projectId) req.body.projectId = String(req.params.id);
    return next();
  },
  loadCanvasProjectToReq,
  requireCanvasExportUnlocked,
  (req, res, next) => exportCanvasV1(req, res, next)
);
router.post(
    "/projects/:id/publish-to-social",
    loadCanvasProjectToReq,
    requireCanvasPublishUnlocked,
    express.json({ limit: "256kb" }),
    (_req, res) =>
      res.status(501).json({
        ok: false,
        error: { code: "NOT_IMPLEMENTED", message: "Publish-to-social pipeline není zatím implementovaná." },
      })
  );
// --- COMPAT aliases (keep FE working) ---
// GET /api/v1/canvas/my  -> /projects
router.get("/my", listMyProjects);

// POST /api/v1/canvas      -> /projects
router.post("/", express.json({ limit: "2mb" }), createProject);

// PATCH /api/v1/canvas/:id -> /projects/:id
router.patch("/:id", express.json({ limit: "4mb" }), updateProject);

// GET /api/v1/canvas/:id   -> /projects/:id
// (keep THIS last among GETs, to not shadow /overview, /projects, etc.)
router.get("/:id", getProjectById);

// duplicate + archive compat
router.post("/:id/duplicate", duplicateProject);
router.post("/:id/archive", archiveProject);

// current doc+meta (canonical)
router.get("/projects/:id/current", getCurrentProject);

// versions list + autosave create
router.get("/projects/:id/versions", listProjectVersions);
router.post("/projects/:id/versions", express.json({ limit: "8mb" }), createProjectVersion);

  // operations (append-only)
  // ops (canonical) – handled by dedicated ops router (snapshot + versioning)
  router.use("/", express.json({ limit: "512kb" }), canvasOpsRouter);
export default router;
