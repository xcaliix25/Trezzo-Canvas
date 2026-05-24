// backend/routes/v1/canvasOpsRoutes.js
// POST /api/v1/canvas/projects/:id/ops
// Canva-level autosave: optimistic concurrency (baseVersion), deterministic ops apply, dedupe by hash+bytes.

import express from "express";
import { appendProjectOps, listProjectOpsSince, undoProjectOps, redoProjectOps } from "../../controllers/canvasController.js";

function __attachInverseEvidenceFromSnapshot(beforeSnapshot, ops) {
  try {
    if (!beforeSnapshot || typeof beforeSnapshot !== "object") return;
    if (!Array.isArray(ops) || !ops.length) return;

    const pages = Array.isArray(beforeSnapshot.pages) ? beforeSnapshot.pages : [];
    const byPageId = new Map();
    for (const p of pages) {
      if (!p || typeof p !== "object") continue;
      const pid = String(p.id || p.pageId || "").trim();
      if (!pid) continue;
      byPageId.set(pid, p);
    }

    for (const op of ops) {
      const t = String(op?.type ?? op?.t ?? "").trim();
      if (t !== "LAYER_UPDATE_TRANSFORM") continue;
      if (op?.invT) continue; // already has inverse evidence

      const payload = op?.payload && typeof op.payload === "object" ? op.payload : (op?.p && typeof op.p === "object" ? op.p : null);
      if (!payload) continue;

      const pageId = String(payload.pageId || "").trim();
      const layerId = String(payload.layerId || "").trim();
      if (!pageId || !layerId) continue;

      const page = byPageId.get(pageId);
      if (!page || typeof page !== "object") continue;

      const layers = page.layers && typeof page.layers === "object" ? page.layers : null;
      const byId = layers && layers.byId && typeof layers.byId === "object" ? layers.byId : null;
      const layer = byId ? byId[layerId] : null;
      if (!layer || typeof layer !== "object") continue;

      const tr = layer.transform && typeof layer.transform === "object" ? layer.transform : {};
      const invPatch = {};
      for (const k of ["x","y","w","h","r","sx","sy"]) {
        const v = tr[k];
        if (Number.isFinite(v)) invPatch[k] = v;
      }

      op.invT = "LAYER_UPDATE_TRANSFORM";
      op.invP = { pageId, layerId, patch: invPatch };
      // Inverse for STYLE patch: store previous values for touched keys only
      if (t === "LAYER_SET_STYLE" && !op?.invT) {
        const payload = op?.payload && typeof op.payload === "object" ? op.payload : (op?.p && typeof op.p === "object" ? op.p : null);
        const pageId = String(payload?.pageId || "").trim();
        const layerId = String(payload?.layerId || "").trim();
        const stylePatch = payload?.stylePatch && typeof payload.stylePatch === "object" ? payload.stylePatch : null;
        if (pageId && layerId && stylePatch) {
          const page = byPageId.get(pageId);
          const layer = page?.layers?.byId && typeof page.layers.byId === "object" ? page.layers.byId[layerId] : null;
          const prev = layer?.style && typeof layer.style === "object" ? layer.style : {};
          const invStylePatch = {};
          for (const k of Object.keys(stylePatch)) {
            const v = prev[k];
            if (v === undefined) invStylePatch[k] = null; // explicit "unset" marker
            else invStylePatch[k] = v;
          }
          op.invT = "LAYER_SET_STYLE";
          op.invP = { pageId, layerId, stylePatch: invStylePatch };
        }
      }

      // Inverse for PROPS patch: store previous values for touched keys only
      if (t === "LAYER_SET_PROPS" && !op?.invT) {
        const payload = op?.payload && typeof op.payload === "object" ? op.payload : (op?.p && typeof op.p === "object" ? op.p : null);
        const pageId = String(payload?.pageId || "").trim();
        const layerId = String(payload?.layerId || "").trim();
        const propsPatch = payload?.propsPatch && typeof payload.propsPatch === "object" ? payload.propsPatch : null;
        if (pageId && layerId && propsPatch) {
          const page = byPageId.get(pageId);
          const layer = page?.layers?.byId && typeof page.layers.byId === "object" ? page.layers.byId[layerId] : null;
          const prev = layer?.props && typeof layer.props === "object" ? layer.props : {};
          const invPropsPatch = {};
          for (const k of Object.keys(propsPatch)) {
            const v = prev[k];
            if (v === undefined) invPropsPatch[k] = null; // explicit "unset" marker
            else invPropsPatch[k] = v;
          }
          op.invT = "LAYER_SET_PROPS";
          op.invP = { pageId, layerId, propsPatch: invPropsPatch };
        }
      }
    }
  } catch {}
}

import crypto from "crypto";

// ⬇️ uprav importy podle tvé struktury modelů
import CanvasProject from "../../models/canvas/CanvasProject.js";
import CanvasDocument from "../../models/canvas/CanvasDocument.js";
import CanvasDocumentVersion from "../../models/canvas/CanvasDocumentVersion.js";

import { normalizeOp } from "../../services/canvas/ops.contracts.js";
import { applyOps } from "../../services/canvas/ops.engine.js";
import CanvasOpLog from "../../models/canvas/CanvasOpLog.js";

import { requireAuthWithUser } from "../../middleware/authMiddleware.js";

const router = express.Router();

/* TM_CANVAS_OPS_AUTH_GUARD_V1_DONE */
// Canvas OPS = write endpoint -> must have req.user
router.use(requireAuthWithUser);

function isAdminUser(u) {
  const t = String(u?.accountType || u?.plan || u?.role || "").toUpperCase();
  return t === "ADMIN";
}

function pickOwnerId(project) {
  return project?.ownerUserId || null;
}
/* /TM_CANVAS_OPS_AUTH_GUARD_V1_DONE */

function clampInt(n, a, b) {
  const x = Number(n);
  if (!Number.isFinite(x)) return a;
  const i = Math.trunc(x);
  return Math.max(a, Math.min(b, i));
}

function isPlainObject(x) {
  return x != null && typeof x === "object" && !Array.isArray(x);
}

function pickRequestId(req) {
  const h =
    req.get("x-request-id") ||
    req.get("x-trezzo-request-id") ||
    req.get("x-correlation-id") ||
    null;
  return typeof h === "string" && h.trim() ? h.trim() : crypto.randomUUID();
}

function ok(res, data, meta = {}) {
  return res.json({ ok: true, data, meta });
}

function fail(res, status, code, message, meta = {}) {
  return res.status(status).json({ ok: false, error: { code, message }, meta });
}

function stableJson(obj) {
  // stable stringify (sorted keys) for consistent hashing
  const seen = new WeakSet();

  const sorter = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  const walk = (x) => {
    if (x === null || typeof x !== "object") return x;
    if (seen.has(x)) return "[Circular]";
    seen.add(x);

    if (Array.isArray(x)) return x.map(walk);

    const keys = Object.keys(x).sort(sorter);
    const out = {};
    for (const k of keys) out[k] = walk(x[k]);
    return out;
  };

  return JSON.stringify(walk(obj));
}

function hashAndBytes(doc) {
  const json = stableJson(doc);
  const bytes = Buffer.byteLength(json, "utf8");
  const hash = crypto.createHash("sha256").update(json).digest("hex");
  return { hash, bytes };
}

/**
 * Body:
 * {
 *   baseVersion: number (required)  // optimistic lock
 *   ops: Array                      // required
 *   client: { id?, ts? }            // optional
 *   meta?: { ... }                  // optional
 * }
 */
router.post("/projects/:id/ops", async (req, res) => {
  const requestId = pickRequestId(req);

  try {
    const projectId = req.params.id;

    const body = isPlainObject(req.body) ? req.body : {};
    const baseVersion = Number(body.baseVersion);

    if (!Number.isInteger(baseVersion) || baseVersion < 0) {
      return fail(
        res,
        400,
        "BAD_REQUEST",
        "baseVersion is required (int >= 0).",
        { requestId }
      );
    }

    const rawOps = Array.isArray(body.ops) ? body.ops : null;
    if (!rawOps || rawOps.length === 0) {
      return fail(res, 400, "BAD_REQUEST", "ops must be a non-empty array.", {
        requestId,
      });
    }
    if (rawOps.length > 500) {
      return fail(res, 413, "TOO_MANY_OPS", "Too many ops (max 500).", {
        requestId,
      });
    }

    // Normalize + validate ops
    let ops;
    try {
      ops = rawOps.map((o) => normalizeOp(o));
    } catch (e) {
      return fail(res, 400, "INVALID_OP", e?.message || "Invalid op payload.", {
        requestId,
      });
    }

    // Load project
    const project = await CanvasProject.findById(projectId).lean();

      // TM_CANVAS_OPLOG_PREVSEL_V3
      // capture previous selection for inverse evidence (server-side undo for selection)
      const __prevSelection = (project?.doc?.selection && typeof project.doc.selection === "object")
        ? {
            pageId: String(project.doc.selection.pageId || ""),
            elementIds: Array.isArray(project.doc.selection.elementIds) ? project.doc.selection.elementIds.map(String) : [],
          }
        : { pageId: "", elementIds: [] };
    if (!project) {
      return fail(res, 404, "NOT_FOUND", "CanvasProject not found.", {
        requestId,
      });
    }


      // Ownership / permission check
      // NOTE: adjust pickOwnerId() once you confirm the canonical owner field in CanvasProject
      const user = req.user;
      if (!user) {
        return fail(res, 401, "UNAUTHENTICATED", "Missing user context.", { requestId });
      }
      if (!isAdminUser(user)) {
        const ownerId = pickOwnerId(project);
        const uid = String(user._id || user.id || "");
        if (!ownerId || String(ownerId) !== uid) {
          return fail(res, 403, "FORBIDDEN", "You do not have access to this project.", {
            requestId,
            projectId,
          });
        }
      }
    const documentId = project.documentId || project.document?._id || null;
    if (!documentId) {
      return fail(
        res,
        409,
        "MISSING_DOCUMENT",
        "Project has no documentId (backfill missing).",
        { requestId }
      );
    }

    const currentVersion = Number(project.currentVersion ?? 0);
    if (!Number.isInteger(currentVersion) || currentVersion < 0) {
      return fail(
        res,
        500,
        "CORRUPT_PROJECT",
        "Project currentVersion is invalid.",
        { requestId }
      );
    }

    // Optimistic concurrency check
    if (currentVersion !== baseVersion) {
      return fail(
        res,
        409,
        "VERSION_CONFLICT",
        `Version conflict: project.currentVersion=${currentVersion}, baseVersion=${baseVersion}.`,
        { requestId, currentVersion, baseVersion }
      );
    }

    // Load current snapshot (version doc)
    const curVerDoc = await CanvasDocumentVersion.findOne({
      documentId,
      version: currentVersion,
    })
      .lean()
      .exec();

    if (!curVerDoc || !curVerDoc.snapshot) {
      return fail(
        res,
        409,
        "MISSING_VERSION_SNAPSHOT",
        `Missing snapshot for document version ${currentVersion}.`,
        { requestId, documentId, currentVersion }
      );
    }

    const beforeSnapshot = curVerDoc.snapshot;

    // Apply ops deterministically
    const {
      doc: nextSnapshot,
      changed,
      warnings,
    } = applyOps(beforeSnapshot, ops, {
      clone: true,
    });

    // If no change -> dedupe, no new version
    if (!changed) {
      
      // TM_CANVAS_OPLOG_WRITE_V3__return_ok(res
      // Persist applied ops to append-only CanvasOpLog (for since/undo/redo/collab)
      // v is version AFTER applying each op => baseVersion + idx + 1
      return ok(
        res,
        {
          projectId,
          documentId,
          baseVersion,
          newVersion: currentVersion,
          changed: false,
          saved: false,
          warnings,
        },
        { requestId }
      );
    }

    // Dedupe (hash+bytes) vs current version snapshot
    const curHB = hashAndBytes(beforeSnapshot);
    const nextHB = hashAndBytes(nextSnapshot);

    if (curHB.hash === nextHB.hash && curHB.bytes === nextHB.bytes) {
      // changed=true but result equals (rare; but safe)
      return ok(
        res,
        {
          projectId,
          documentId,
          baseVersion,
          newVersion: currentVersion,
          changed: false,
          saved: false,
          warnings: [
            ...warnings,
            "DEDUPED_BY_HASH: next snapshot equals current snapshot.",
          ],
        },
        { requestId }
      );
    }

    // Write next version atomically:
    // 1) create CanvasDocumentVersion(version=currentVersion+1)
    // 2) bump project.currentVersion only if still equals baseVersion
    // 3) update CanvasDocument pointers (best-effort)
    const newVersion = currentVersion + 1;


      // TM_CANVAS_OPLOG_WRITE_V7B
      // Append-only evidence log for collab/undo/redo. Inserted AFTER newVersion is computed.
      try {
        const __opsForLog = Array.isArray(ops) ? ops : [];
        const __pid = String(projectId || "");
        const __owner = String(req.user?._id || req.user?.id || "");
        const __baseV = Number(baseVersion);

        if (__pid && __owner && Number.isInteger(__baseV) && __baseV >= 0 && __opsForLog.length) {
          // __prevSelection must exist earlier in handler (you already have TM_CANVAS_OPLOG_PREVSEL_V3)
          const __prevSel = (typeof __prevSelection === "object" && __prevSelection)
            ? __prevSelection
            : { pageId: "", elementIds: [] };

          const __docs = __opsForLog.map((op, i) => {
            const opId = String(op?.opId ?? op?.id ?? "").trim();
            const t = String(op?.type ?? op?.t ?? "").trim();
            const tsRaw = op?.ts ?? op?.at ?? Date.now();
            const at = (typeof tsRaw === "number" && tsRaw > 0) ? new Date(tsRaw) : new Date(tsRaw);
            const p = (op?.payload && typeof op.payload === "object") ? op.payload : ((op?.p && typeof op.p === "object") ? op.p : {});
            const isSel = (t === "SELECTION_SET" || t === "SELECTION_CLEAR");

            return {
              projectId: __pid,
              ownerUserId: __owner,
              v: __baseV + i + 1,
              opId,
              t,
              at,
              p,
              ...(op?.invT ? { invT: op.invT, invP: (op.invP ?? null) } : (isSel ? { invT: "SELECTION_RESTORE", invP: __prevSel } : {})),
            };
          }).filter(d => d.opId && d.t);

          if (__docs.length) {
            await CanvasOpLog.insertMany(__docs, { ordered: true });
          }
        }
      } catch (e) {
        const msg = String(e?.message || e);
        // ignore duplicates (idempotency)
        if (!(msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))) throw e;
      }
      // /TM_CANVAS_OPLOG_WRITE_V7B


    // Minimal audit payload (keeps DB lean)
    const audit = {
      requestId,
      baseVersion,
      newVersion,
      opsCount: ops.length,
      clientId: body?.client?.id || null,
      ts: body?.client?.ts || null,
    };

    // Create new version doc first (idempotent-ish check)
    // If someone already wrote that version, we will detect conflict on project update.
    await CanvasDocumentVersion.create({
      projectId: project._id,
      ownerUserId: project.ownerUserId,
      documentId,
      version: newVersion,
      snapshot: nextSnapshot,
      contentHash: nextHB.hash,
      byteSize: nextHB.bytes,
      createdAt: new Date(),
      audit,
    });

    // Update project with compare-and-swap
    const updatedProject = await CanvasProject.findOneAndUpdate(
      { _id: projectId, currentVersion: baseVersion },
      { $set: { currentVersion: newVersion, updatedAt: new Date() } },
      { new: true }
    ).lean();

    if (!updatedProject) {
      // Race: rollback is optional; we keep version for forensic/audit
      return fail(
        res,
        409,
        "VERSION_CONFLICT_AFTER_SAVE",
        "Version saved but project.currentVersion was changed concurrently.",
        { requestId, projectId, documentId, baseVersion, newVersion }
      );
    }

    // Best-effort document pointer update
    try {
      await CanvasDocument.updateOne(
        { _id: documentId },
        {
          $set: {
            currentVersion: newVersion,
            updatedAt: new Date(),
            lastSavedAt: new Date(),
            lastContentHash: nextHB.hash,
            lastByteSize: nextHB.bytes,
          },
        }
      ).exec();
    } catch {
      // do not fail autosave because of pointer update
    }

    return ok(
      res,
      {
        projectId,
        documentId,
        baseVersion,
        newVersion,
        changed: true,
        saved: true,
        warnings,
      },
      { requestId }
    );
  } catch (e) {
    return fail(res, 500, "INTERNAL", e?.message || "Unknown error.", {
      requestId,
    });
  }
});

router.get("/projects/:id/ops/since", listProjectOpsSince);
router.post("/projects/:id/ops/undo", undoProjectOps);
router.post("/projects/:id/ops/redo", redoProjectOps);
export default router;
