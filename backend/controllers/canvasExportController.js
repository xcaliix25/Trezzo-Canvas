import crypto from "crypto";

import CanvasProjectUnlock from "../models/CanvasProjectUnlock.js";

function __pickExportProjectAndSnapshot(req, res) {
  const project =
    req?.canvasProject ||
    req?.project ||
    req?.canvas?.project ||
    res?.locals?.canvasProject ||
    res?.locals?.project ||
    res?.locals?.canvas?.project ||
    null;

  const curDoc =
    req?.canvasCurrent?.doc ||
    req?.current?.doc ||
    req?.canvas?.current?.doc ||
    res?.locals?.canvasCurrent?.doc ||
    res?.locals?.current?.doc ||
    res?.locals?.canvas?.current?.doc ||
    null;

  const curMeta =
    req?.canvasCurrent?.meta ||
    req?.current?.meta ||
    req?.canvas?.current?.meta ||
    res?.locals?.canvasCurrent?.meta ||
    res?.locals?.current?.meta ||
    res?.locals?.canvas?.current?.meta ||
    null;

  const doc = curDoc || (project && project.doc) || null;
  const meta = curMeta || (project && project.meta) || null;

  return { project, doc, meta };
}
/**
 * Canvas export pipeline v1
 * - For now returns a JSON export as a string (frontend can download it).
 * - Assumes paywall/monetization middleware already decided whether action is allowed.
 *
 * Response:
 * { ok:true, data:{ exportId, format, mime, filename, content }, meta:{ sizeBytes } }
 */
export async function exportCanvasV1(req, res, next) {
  try {
    const u = req?.user || {};
    const plan = String(u?.plan || u?.accountType || u?.role || "FREE").toUpperCase();

        // TM_CANVAS_EXPORT_UNLOCK_CHECK_V1
  // FREE can proceed if CanvasProjectUnlock exists for (userId, projectId, action=CANVAS_EXPORT).
  const __now = new Date();
  const __projectId =
    req.body?.projectId ||
    req.params?.id ||
    req.params?.projectId ||
    null;

  let __hasUnlock = false;
  if (String(plan).toUpperCase() === "FREE" && __projectId) {
    try {
      const row = await CanvasProjectUnlock.findOne({
        userId: req.user?._id,
        projectId: __projectId,
        action: "CANVAS_EXPORT",
        $or: [{ expiresAt: null }, { expiresAt: { $gt: __now } }],
      }).select("_id").lean();
      __hasUnlock = !!row;
    } catch (e) {
      // do not fail export; fallback to paywall behavior
      __hasUnlock = false;
    }
  }

    const bodyRaw = (req && req.body && typeof req.body === "object") ? req.body : {};
      const __pid = bodyRaw?.projectId || req?.params?.id || req?.params?.projectId || null;
      const body = (__pid && !bodyRaw?.projectId) ? { ...bodyRaw, projectId: String(__pid) } : bodyRaw;
    const exportId = (crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex"));

    // Allow passing either {canvasId,data} or arbitrary payload; we export a deterministic snapshot.
      const { project: __project, doc: __doc, meta: __meta } = __pickExportProjectAndSnapshot(req, res);

      const __canvasId =
        (body && body.canvasId) ||
        (body && body.id) ||
        (__project ? String(__project._id || __project.id || "") : null) ||
        null;

      const payload = {
        kind: "CANVAS_EXPORT_V1",
        exportId,
        createdAt: new Date().toISOString(),
        by: {
          userId: u?.id || u?._id || null,
          email: u?.email || null,
          plan,
        },
        canvasId: __canvasId,
        doc: __doc,
        meta: __meta,
        input: {
          ...body,
          projectId: (body && (body.projectId || body.id)) || (__project ? String(__project._id || "") : null) || body?.projectId || null,
        },
      };

const content = JSON.stringify(payload, null, 2);
    const sizeBytes = Buffer.byteLength(content, "utf8");

    return res.status(200).json({
      ok: true,
      data: {
        exportId,
        format: "json",
        mime: "application/json",
        filename: `canvas-export-${exportId}.json`,
        content,
      },
      meta: { sizeBytes },
    });
  } catch (e) {
    return next(e);
  }
}
