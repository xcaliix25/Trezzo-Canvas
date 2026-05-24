import mongoose from "mongoose";
import crypto from "crypto";
import CanvasProject from "../models/canvas/CanvasProject.js";

import CanvasDocument from "../models/canvas/CanvasDocument.js";
import CanvasDocumentVersion from "../models/canvas/CanvasDocumentVersion.js";
import CanvasOpLog from "../models/canvas/CanvasOpLog.js";
import { applyCanvasOps } from "../services/canvas/applyCanvasOps.js";
import { applyOps } from "../services/canvas/ops.engine.js";

// TM_CANVAS_NEXTVERSION_GLOBAL_V1
// Compute next version number for CanvasDocumentVersion.
// Accepts multiple call styles to avoid signature mismatch:
//  - _nextVersionNumber({ projectId, documentId, ownerUserId })
//  - _nextVersionNumber(documentId)
//  - _nextVersionNumber(projectId, ownerUserId, documentId)
async function _nextVersionNumber(...args) {
  let projectId = null;
  let documentId = null;
  let ownerUserId = null;

  if (args.length === 1 && args[0] && typeof args[0] === "object") {
    const o = args[0];
    projectId = o.projectId ?? o.pid ?? null;
    documentId = o.documentId ?? null;
    ownerUserId = o.ownerUserId ?? o.owner ?? null;
  } else if (args.length === 1) {
    documentId = args[0];
  } else if (args.length >= 2) {
    projectId = args[0] ?? null;
    ownerUserId = args[1] ?? null;
    documentId = args[2] ?? null;
  }

  const q = {};
  if (documentId) q.documentId = documentId;
  if (projectId) q.projectId = projectId;
  if (ownerUserId) q.ownerUserId = ownerUserId;

  if (!q.documentId && !q.projectId) {
    // can't compute next version without an anchor
    return 1;
  }

  // pick highest existing version
  const last = await CanvasDocumentVersion.findOne(q)
    .sort({ version: -1, createdAt: -1, _id: -1 })
    .select({ version: 1 })
    .lean();

  const v = Number(last?.version);
  return Number.isFinite(v) ? (v + 1) :  1;
}



// TM_CANVAS_ENSUREDOCUMENT_DEFINE_V1
// Minimal SSoT helper for v1 createProjectVersion().
// Ensures CanvasDocument exists for (projectId, ownerUserId) and returns a lean row.
async function _ensureDocument(projectId, ownerId, kind = "canvas") {
  const pid = asObjectId(projectId);
  const oid = asObjectId(ownerId);
  if (!pid || !oid) return null;

  // default snapshot (safe minimal doc)
  const now = new Date();
  const defaultSnapshot = {
    schema: "trezzo-canvas-doc@1",
    pages: [{ id: "page_1", name: "Page 1", elements: [] }],
    selection: { pageId: "page_1", elementIds: [] },
  };

  // Upsert: create only if missing, otherwise return existing
  await CanvasDocument.findOneAndUpdate(
    { projectId: pid, ownerUserId: oid },
    {
      $setOnInsert: {
        projectId: pid,
        ownerUserId: oid,
        kind: String(kind || "canvas"),
        snapshot: defaultSnapshot,
        meta: {},
        createdAt: now,
        updatedAt: now,
      },
      $set: { updatedAt: now },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).catch(() => null);

  return await CanvasDocument.findOne({ projectId: pid, ownerUserId: oid }).lean();
}


// TM_CANVAS_OWNERID_GLOBAL_V1
// Global helper so all handlers can resolve owner without scope issues.
// (Fixes: ReferenceError: _canvasOwnerId is not defined)
function _canvasOwnerId(req, project) {
  try {
    const p =
      project && (project.ownerUserId || project.ownerId || project.userId || project.owner)
        ? String(project.ownerUserId || project.ownerId || project.userId || project.owner)
        : "";
    const u =
      req && req.user && (req.user._id || req.user.id)
        ? String(req.user._id || req.user.id)
        : "";
    // prefer project owner; fallback to current user
    return asObjectId(p || u);
  } catch (_e) {
    return asObjectId(null);
  }
}

// TM_CANVAS_GETPROJECTOWNED_GLOBAL_V1
// Global helper to load a project and ensure it belongs to current user.
// Signature MUST match call sites: _getProjectOwned(projectId, ownerId, isAdmin?)
// (Fixes: NOT_FOUND due to wrong args order)
async function _getProjectOwned(projectId, ownerId, isAdmin = false) {
  const pid = asObjectId(projectId);
  if (!pid) return null;

  if (isAdmin) {
    return await CanvasProject.findOne({ _id: pid });
  }

  const owner = asObjectId(ownerId);
  if (!owner) return null;

  return await CanvasProject.findOne({ _id: pid, ownerUserId: owner });
}



function asObjectId(id) {
  if (id instanceof mongoose.Types.ObjectId) return id;
  if (!mongoose.Types.ObjectId.isValid(String(id))) return null;
  return new mongoose.Types.ObjectId(String(id));
}

function pickTitle(x) {
  const t = typeof x === "string" ? x.trim() : "";
  return t ? t.slice(0, 140) : "Untitled";
}

function safeDoc(x) {
/* TM_CANVAS_GETPROJECT_DEBUGSHAPE_V1
 * Debug only: return tiny shape info about stored RAW doc vs projected doc.
 */
function __docShapeTiny(doc) {
  try {
    const p0 = doc?.pages?.[0] || {};
    const els = Array.isArray(p0?.elements) ? p0.elements : null;
    const layers = p0?.layers && typeof p0.layers === "object" ? p0.layers : null;
    const byId = layers?.byId && typeof layers.byId === "object" ? layers.byId : null;
    const order = Array.isArray(layers?.order) ? layers.order : [];
    return {
      hasElements: !!els,
      elementsCount: els ? els.length : 0,
      hasLayers: !!layers,
      byIdCount: byId ? Object.keys(byId).length : 0,
      orderCount: order ? order.length : 0,
    };
  } catch {
    return { hasElements:false, elementsCount:0, hasLayers:false, byIdCount:0, orderCount:0 };
  }
}
/* TM_CANVAS_GETPROJECT_DEBUGSHAPE_V1 end */

/* TM_CANVAS_OPS_UI2CANON_V2
 * Bridge: If doc is in UI shape (pages[].elements), convert to canonical (pages[].layers.byId+order)
 * and REMOVE pages[].elements so ops engine (layers) works deterministically.
 */
function __uiToCanonicalDoc(docIn) {
  const doc = (docIn && typeof docIn === "object") ? docIn : {};
  const pages = Array.isArray(doc.pages) ? doc.pages : [];
  if (!pages.length) return doc;

  for (const p of pages) {
    if (!p || typeof p !== "object") continue;

    const els = Array.isArray(p.elements) ? p.elements : null;

    // already canonical
    if (p.layers && typeof p.layers === "object") {
      if (els && els.length) delete p.elements;
      if (!p.layers.byId || typeof p.layers.byId !== "object") p.layers.byId = {};
      if (!Array.isArray(p.layers.order)) {
        p.layers.order = Array.isArray(p.layers.layerIds) ? p.layers.layerIds : [];
      }
      continue;
    }

    // build canonical from UI elements
    const byId = {};
    const order = [];

    if (els && els.length) {
      for (const el of els) {
        if (!el || typeof el !== "object") continue;
        const id = String(el.id || "").trim();
        if (!id) continue;

        const kind = String(el.kind || el.type || el.layerKind || "shape");
        const transform =
          (el.transform && typeof el.transform === "object")
            ? el.transform
            : ((el.tx && typeof el.tx === "object") ? el.tx : {});
        const style = (el.style && typeof el.style === "object") ? el.style : {};
        const props = (el.props && typeof el.props === "object") ? el.props : {};

        byId[id] = { id, kind, transform, style, props };
        order.push(id);
      }
    }

    p.layers = { byId, order };
    delete p.elements;
  }

  // selection safety
  if (!doc.selection || typeof doc.selection !== "object") {
    doc.selection = { pageId: String(pages[0]?.id || "page_1"), elementIds: [] };
  }
  if (!doc.selection.pageId) doc.selection.pageId = String(pages[0]?.id || "page_1");
  if (!Array.isArray(doc.selection.elementIds)) doc.selection.elementIds = [];

  return doc;
}
/* TM_CANVAS_OPS_UI2CANON_V2 end */
  // Accept object/array; fallback {}
  if (x && typeof x === "object") return x;
  return {};
}

function safeMeta(x) {
  // Accept plain object; fallback {}

function _deepClone(x) {
  try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x ?? {})); }
}

function _findPage(doc, pageId) {
  const pages = doc?.pages;
  if (!Array.isArray(pages)) return null;
  return pages.find(p => p && p.id === pageId) || null;
}

function _findLayerCanonical(doc, pageId, layerId) {
  const page = _findPage(doc, pageId);
  if (!page) return null;
  const byId = page?.layers?.byId;
  if (byId && typeof byId === "object") return byId[layerId] || null;
  return null;
}

// Compute inverse op for supported types.
// Returns { invT, invP } or null (not supported).
function _inverseForOp(docBefore, op) {
  const t = String(op?.t || op?.type || "");
  const p = op?.p || op?.payload || {};
  if (!t) return null;

  // Selection: store previous selection so undo is exact.
  if (t === "SELECTION_SET" || t === "SELECTION_CLEAR") {
    const prev = docBefore?.selection && typeof docBefore.selection === "object"
      ? _deepClone(docBefore.selection)
      : { pageId: null, elementIds: [] };
    return { invT: "SELECTION_RESTORE", invP: { selection: prev } };
  }

  // Layer add -> remove
  if (t === "LAYER_ADD") {
    const pageId = p?.pageId;
    const layerId = p?.layer?.id;
    if (typeof pageId === "string" && pageId && typeof layerId === "string" && layerId) {
      return { invT: "LAYER_REMOVE", invP: { pageId, layerId } };
    }
    return null;
  }

  // Transform update -> set previous values for patched keys
  if (t === "LAYER_UPDATE_TRANSFORM") {
    const pageId = p?.pageId;
    const layerId = p?.layerId;
    const patch = p?.patch && typeof p.patch === "object" ? p.patch : null;
    if (!(typeof pageId === "string" && pageId && typeof layerId === "string" && layerId && patch)) return null;

    const layer = _findLayerCanonical(docBefore, pageId, layerId);
    const tr = (layer?.transform && typeof layer.transform === "object") ? layer.transform : {};
    const out = {};
    for (const k of Object.keys(patch)) {
      if (k === "rot" || k === "r") {
        out.rot = Number.isFinite(Number(tr.rot)) ? Number(tr.rot) : (Number.isFinite(Number(tr.r)) ? Number(tr.r) : 0);
      } else if (k === "x" || k === "y" || k === "w" || k === "h" || k === "sx" || k === "sy") {
        out[k] = Number.isFinite(Number(tr[k])) ? Number(tr[k]) : (k === "sx" || k === "sy" ? 1 : 0);
      }
    }
    if (Object.keys(out).length < 1) return null;
    return { invT: "LAYER_UPDATE_TRANSFORM", invP: { pageId, layerId, patch: out } };
  }

  return null;
}

  if (x && typeof x === "object") return x;
  return {};

/* TM_CANVAS_UI_CANONICAL_BRIDGE_V1
 * Bridge between legacy UI tree (pages[].elements) and canonical store (pages[].layers.byId/order)
 * - If doc has elements but no layers, we synthesize layers so ops engine can work.
 * - After applying ops, we refresh elements from layers so FE sees updates even on UI tree.
 */
function __isObj(x){ return !!x && typeof x === "object" && !Array.isArray(x); }

function __ensureLayersFromElements(doc){
  if (!__isObj(doc)) return doc;
  const pages = Array.isArray(doc.pages) ? doc.pages : [];
  for (const p of pages) {
    if (!__isObj(p)) continue;
    const hasLayers = __isObj(p.layers) && __isObj(p.layers.byId) && Array.isArray(p.layers.order);
    if (hasLayers) continue;

    const els = Array.isArray(p.elements) ? p.elements : null;
    if (!els || !els.length) continue;

    const byId = {};
    const order = [];
    for (const el of els) {
      if (!__isObj(el)) continue;
      const id = (typeof el.id === "string" && el.id.trim()) ? el.id.trim() : null;
      if (!id) continue;

      const kind =
        (typeof el.kind === "string" && el.kind.trim()) ? el.kind.trim() :
        (typeof el.type === "string" && el.type.trim()) ? el.type.trim() :
        "shape";

      // Best-effort transform mapping
      const tx = __isObj(el.tx) ? el.tx : (__isObj(el.transform) ? el.transform : null);
      const transform = __isObj(tx) ? {
        x: Number.isFinite(tx.x) ? tx.x : 0,
        y: Number.isFinite(tx.y) ? tx.y : 0,
        w: Number.isFinite(tx.w) ? tx.w : (Number.isFinite(tx.width) ? tx.width : 100),
        h: Number.isFinite(tx.h) ? tx.h : (Number.isFinite(tx.height) ? tx.height : 100),
        rot: Number.isFinite(tx.rot) ? tx.rot : (Number.isFinite(tx.rotation) ? tx.rotation : 0),
      } : { x:0,y:0,w:100,h:100,rot:0 };

      const style = __isObj(el.style) ? el.style : {};
      const props = __isObj(el.props) ? el.props : {};

      byId[id] = { id, kind, transform, style, props };
      order.push(id);
    }

    p.layers = { byId, order };
  }
  return doc;
}

function __ensureElementsFromLayers(doc){
  if (!__isObj(doc)) return doc;
  const pages = Array.isArray(doc.pages) ? doc.pages : [];
  for (const p of pages) {
    if (!__isObj(p)) continue;
    const layers = __isObj(p.layers) ? p.layers : null;
    const byId = layers && __isObj(layers.byId) ? layers.byId : null;
    const order = layers && Array.isArray(layers.order) ? layers.order : null;
    if (!byId || !order) continue;

    const out = [];
    for (const id of order) {
      const layer = byId[id];
      if (!__isObj(layer)) continue;
      const transform = __isObj(layer.transform) ? layer.transform : { x:0,y:0,w:100,h:100,rot:0 };
      out.push({
        id: String(layer.id || id),
        kind: layer.kind || "shape",
        tx: {
          x: Number.isFinite(transform.x) ? transform.x : 0,
          y: Number.isFinite(transform.y) ? transform.y : 0,
          w: Number.isFinite(transform.w) ? transform.w : 100,
          h: Number.isFinite(transform.h) ? transform.h : 100,
          rot: Number.isFinite(transform.rot) ? transform.rot : 0,
        },
        style: __isObj(layer.style) ? layer.style : {},
        props: __isObj(layer.props) ? layer.props : {},
      });
    }
    p.elements = out;
  }
  return doc;
}

}


/**
 * Build UI doc projection from canonical snapshot.
 * - If doc already contains pages[].elements, keep it.
 * - If doc contains pages[].layers.byId + (order|all ids), project to elements[] and tx from transform.
 * This keeps UI stable (Canva-like) while backend stays canonical.
 */
function buildUiDocFromSnapshot(input) {
  const doc = safeDoc(input);

  // If legacy UI tree exists, just ensure selection object exists.
  if (Array.isArray(doc.pages) && doc.pages.length && Array.isArray(doc.pages[0]?.elements)) {
    if (!doc.selection || typeof doc.selection !== "object") {
      doc.selection = { pageId: doc.pages[0]?.id || "page_1", elementIds: [] };
    }
    return doc;
  }

  // Canonical projection (layers)
  const pages = Array.isArray(doc.pages) ? doc.pages : [];
  const out = {
    schema: doc.schema || "trezzo-canvas-doc@1",
    pages: [],
    selection: (doc.selection && typeof doc.selection === "object") ? doc.selection : { pageId: pages[0]?.id || "page_1", elementIds: [] },
  };

  for (const p of pages) {
    const page = (p && typeof p === "object") ? p : {};
    const layers = page.layers && typeof page.layers === "object" ? page.layers : null;
    const byId = layers && layers.byId && typeof layers.byId === "object" ? layers.byId : null;

    // choose order: explicit order array > keys(byId) > []
    const orderArr =
      Array.isArray(layers?.order) ? layers.order :
      Array.isArray(layers?.layerIds) ? layers.layerIds :
      (byId ? Object.keys(byId) : []);

    const elements = [];
    if (byId) {
      for (const lid of orderArr) {
        const layer = byId[lid];
        if (!layer || typeof layer !== "object") continue;

        const tr = (layer.transform && typeof layer.transform === "object") ? layer.transform : {};
        const tx = {
          x: Number.isFinite(Number(tr.x)) ? Number(tr.x) : 0,
          y: Number.isFinite(Number(tr.y)) ? Number(tr.y) : 0,
          w: Number.isFinite(Number(tr.w)) ? Number(tr.w) : 100,
          h: Number.isFinite(Number(tr.h)) ? Number(tr.h) : 100,
          r: Number.isFinite(Number(tr.rot)) ? Number(tr.rot) : 0,
        };

        // UI element shape (legacy compatible)
        elements.push({
          id: String(layer.id || lid),
          kind: String(layer.kind || "unknown"),
          tx,
          data: (layer.data && typeof layer.data === "object") ? layer.data : {},
          style: (layer.style && typeof layer.style === "object") ? layer.style : undefined,
          props: (layer.props && typeof layer.props === "object") ? layer.props : undefined,
        });
      }
    }

    out.pages.push({
      id: page.id || "page_1",
      name: page.name || "Page 1",
      width: Number.isFinite(Number(page.width)) ? Number(page.width) : 1200,
      height: Number.isFinite(Number(page.height)) ? Number(page.height) : 675,
      background: (page.background && typeof page.background === "object") ? page.background : { fill: "#0b1020" },
      elements,
      // keep groups if present
      ...(page.groups ? { groups: page.groups } : {}),
    });
  }

  // ensure selection points to valid page
  if (!out.selection || typeof out.selection !== "object") {
    out.selection = { pageId: out.pages[0]?.id || "page_1", elementIds: [] };
  }
  if (!out.selection.pageId) out.selection.pageId = out.pages[0]?.id || "page_1";
  if (!Array.isArray(out.selection.elementIds)) out.selection.elementIds = [];

  return out;
}

function estimateJsonBytes(x) {
  try {
    const str = JSON.stringify(x ?? {});
    return Buffer.byteLength(str, "utf8");
  } catch {
    return 0;
  }
  if (x && typeof x === "object") return x;
  return {};
}

function ok(res, data, requestId) {
  return res
    .status(200)
    .json({ ok: true, data, ...(requestId ? { requestId } : {}) });
}

function _jsonSizeBytes(x) {
  try {
    return Buffer.byteLength(JSON.stringify(x ?? {}), "utf8");
  } catch {
    return 0;
  }
}
function _sha256Hex(x) {
  return crypto.createHash("sha256").update(String(x), "utf8").digest("hex");
}
function _canvasPlanLimits(plan) {
  const p = String(plan || "").toUpperCase();
  if (p === "PLUS") return { maxBytes: 2_000_000 };
  if (p === "BIZ") return { maxBytes: 6_000_000 };
  if (p === "ADMIN") return { maxBytes: 12_000_000 };
  return { maxBytes: 800_000 };
}


function _clampInt(n, min, max) {
  n = Number(n);
  if (!Number.isFinite(n)) return min;
  n = Math.trunc(n);
  return Math.max(min, Math.min(max, n));
}

function _asStringArray(x) {
  if (!Array.isArray(x)) return [];
  return x.map(v => String(v)).filter(Boolean);
}

function _uniqStable(arr) {
  const out = [];
  const seen = new Set();
  for (const x of arr) {
    const k = String(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(k);
  }
  out.sort(); // deterministic
  return out;
}

// Build inverse ops for UNDO. V1 supports selection ops fully.
// Hooks exist for transform/style/props (need per-op "before" snapshot in log).
function _buildInverseOpsV1(lastOps, currentUiDoc) {
  const inverses = [];

  // We undo in reverse order (stack semantics)
  for (let i = lastOps.length - 1; i >= 0; i--) {
    const op = lastOps[i] || {};
    const t = String(op.t || "");
    const p = op.p && typeof op.p === "object" ? op.p : {};

    if (t === "SELECTION_SET") {
      // We stored evidence when inserting: op.b.prevSelection { pageId, elementIds }
      const b = op.b && typeof op.b === "object" ? op.b : {};
      const prev = b.prevSelection && typeof b.prevSelection === "object" ? b.prevSelection : null;
      const pageId = String(prev?.pageId || p.pageId || (currentUiDoc?.selection?.pageId || "") || "");
      const elementIds = _uniqStable(_asStringArray(prev?.elementIds || []));
      inverses.push({
        type: "SELECTION_SET",
        payload: { pageId, elementIds, mode: "replace" }
      });
      continue;
    }

    if (t === "SELECTION_CLEAR") {
      const b = op.b && typeof op.b === "object" ? op.b : {};
      const prev = b.prevSelection && typeof b.prevSelection === "object" ? b.prevSelection : null;
      const pageId = String(prev?.pageId || p.pageId || (currentUiDoc?.selection?.pageId || "") || "");
      const elementIds = _uniqStable(_asStringArray(prev?.elementIds || []));
      inverses.push({
        type: "SELECTION_SET",
        payload: { pageId, elementIds, mode: "replace" }
      });
      continue;
    }

    // TODO (next): LAYER_UPDATE_TRANSFORM inverse using b.prevTransform (store in log)
    // TODO (next): LAYER_SET_STYLE inverse using b.prevStyle
    // TODO (next): LAYER_SET_PROPS inverse using b.prevProps
  }

  return inverses;
}
function fail(res, status, code, message, requestId, details) {
  return res.status(status).json({
    ok: false,
    error: { code, message, ...(details != null ? { details } : {}) },
    ...(requestId ? { requestId } : {}),
  });
}

// GET /api/canvas/my
export async function listMyProjects(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const items = await CanvasProject.find({
      ownerUserId: owner,
      status: "active",
    })
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    return ok(res, { items }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_LIST_FAILED",
      "Načtení projektů selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

// GET /api/canvas/:id
export async function getProjectById(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const id = asObjectId(req.params.id);
    if (!id)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const doc = await CanvasProject.findOne({
      _id: id,
      ownerUserId: owner,
    }).lean();
    if (!doc)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    // SaaS: attach current version payload if available
    let currentVersionDoc = null;
    let currentVersionMeta = null;
    if (doc.documentId) {
      const head = await CanvasDocument.findOne({
        _id: doc.documentId,
        ownerUserId: owner,
      }).lean();

      const wantVersion = Number(doc.currentVersion || 0);
      const ver = (head && wantVersion > 0)
        ? await CanvasDocumentVersion.findOne({
            documentId: head._id,
            version: wantVersion,
            ownerUserId: owner,
          })
          .select("version snapshot doc meta")
          .lean()
        : null;

      if (ver) {
        currentVersionDoc =
          (ver.snapshot && Object.keys(ver.snapshot || {}).length)
            ? ver.snapshot
            : (ver.doc ? ver.doc : null);
        currentVersionMeta = ver.meta || null;
      }
    }

    
const __debugShape = String(req.query?.debugShape || "") === "1";
const __wantRaw = String(req.query?.raw || "") === "1" || __debugShape;
const __projDoc = (typeof project !== "undefined" && project) ? (project.doc ?? project?.doc) : undefined;
const __rawShape = __debugShape
  ? (typeof __docShapeTiny === "function"
      ? __docShapeTiny(__projDoc ?? { rawShape: "MISSING_DOC" })
      : { missing: "__docShapeTiny", hasDoc: __projDoc != null })
  : null;

const __payload = { project: doc };
if (__wantRaw) __payload.current = { doc: currentVersionDoc, meta: currentVersionMeta };
return ok(res, __payload, requestId);
} catch (err) {
    return fail(
      res,
      500,
      "CANVAS_GET_FAILED",
      "Načtení projektu selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

// POST /api/canvas
export async function createProject(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) {
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );
    }

    const body = req.body || {};
    const srcProjectId =
      body.srcProjectId || body.sourceProjectId || body.src || null;

    // =====================================================
    // CREATE NEW PROJECT (no duplication)
    // =====================================================
    if (!srcProjectId) {
      const title = pickTitle(body.title);
      const kind =
        typeof body.kind === "string"
          ? body.kind.trim().slice(0, 40)
          : "canvas";

      const created = await CanvasProject.create({
        ownerUserId: owner,
        status: "active",
        title,
        kind,
        doc: {}, // doc is versioned (SaaS)
        meta: safeMeta(body.meta),
        stats: {
          openedCount: 0,
          exportedCount: 0,
          lastOpenedAt: null,
          lastExportedAt: null,
        },
        documentId: null,
        currentVersion: 0,
      });

      const createdLean = await CanvasProject.findById(created._id).lean();
      return ok(
        res,
        { projectId: String(created._id), project: createdLean },
        requestId
      );
    }

    // =====================================================
    // DUPLICATE EXISTING PROJECT
    // =====================================================
    const srcId = asObjectId(srcProjectId);
    if (!srcId)
      return fail(
        res,
        400,
        "BAD_ID",
        "Neplatné id zdrojového projektu.",
        requestId
      );

    const src = await CanvasProject.findOne({
      _id: srcId,
      ownerUserId: owner,
    }).lean();
    if (!src)
      return fail(
        res,
        404,
        "NOT_FOUND",
        "Zdrojový projekt nenalezen.",
        requestId
      );

    const created = await CanvasProject.create({
      ownerUserId: owner,
      status: "active",
      title: pickTitle(`${(src.title || "Untitled").toString()} (copy)`),
      kind: src.kind || "canvas",
      doc: {}, // doc is versioned (SaaS)
      meta: safeMeta(src.meta),
      stats: {
        openedCount: 0,
        exportedCount: 0,
        lastOpenedAt: null,
        lastExportedAt: null,
      },
      documentId: null,
      currentVersion: 0,
    });

    // SaaS: duplicate head + v1 from current version if exists
    let baseDoc = {};
    let baseMeta = safeMeta(src.meta);

    if (src.documentId) {
      const head = await CanvasDocument.findOne({
        _id: src.documentId,
        ownerUserId: owner,
      }).lean();
      if (head?.activeVersion) {
        const wantVersion = Number(project.currentVersion || 0);
    const ver = (wantVersion > 0)
      ? await CanvasDocumentVersion.findOne({ documentId: head._id, version: wantVersion, ownerUserId: owner }).lean()
      : null;
        if (ver) {
          baseDoc = safeDoc((ver && ver.snapshot && Object.keys(ver.snapshot||{}).length) ? ver.snapshot : (ver?.doc || {}));
baseMeta = safeMeta(ver.meta) || baseMeta;
        }
      }
    }

    const newHead = await CanvasDocument.create({
      ownerUserId: owner,
      projectId: created._id,
      kind: created.kind,
      status: "active",
      schemaVersion: 1,
      meta: baseMeta,
      currentVersion: 1,
      currentVersionId: null,
    });

    const v1 = await CanvasDocumentVersion.create({
      ownerUserId: owner,
      projectId: created._id,
      documentId: newHead._id,
      version: 1,
      doc: baseDoc,
      meta: baseMeta,
      sizeBytes: estimateJsonBytes(baseDoc),
      source: "duplicate",
    });

    await CanvasDocument.updateOne(
      { _id: newHead._id },
      { $set: { currentVersionId: v1._id, currentVersion: 1 } }
    );

    await CanvasProject.updateOne(
      { _id: created._id },
      { $set: { documentId: newHead._id, currentVersion: 1, meta: baseMeta } }
    );

    const createdLean = await CanvasProject.findById(created._id).lean();
    return ok(
      res,
      { projectId: String(created._id), project: createdLean },
      requestId
    );
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_CREATE_FAILED",
      "Vytvoření projektu selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}
/* TM_CANVAS_CREATEPROJECT_BRACECOUNT_V2_DONE */

// POST /api/canvas/:id/archive
export async function archiveProject(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const id = asObjectId(req.params.id);
    if (!id)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const updated = await CanvasProject.findOneAndUpdate(
      { _id: id, ownerUserId: owner },
      { $set: { status: "archived" } },
      { new: true }
    ).lean();

    if (!updated)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);
    return ok(
      res,
      { archived: true, projectId: String(updated._id) },
      requestId
    );
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_ARCHIVE_FAILED",
      "Archivace selhala.",
      requestId,
      String(err?.message || err)
    );
  }
}

// --- AUTO-ADDED: missing export duplicateProject (SaaS safety) ---
// POST /api/canvas/:id/duplicate
export async function duplicateProject(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  try {
    // prefer existing helpers if present
    const _ok =
      typeof ok === "function"
        ? ok
        : (r, data) =>
            r
              .status(200)
              .json({ ok: true, data, ...(requestId ? { requestId } : {}) });

    const _fail =
      typeof fail === "function"
        ? fail
        : (r, status, code, message, _rid, details) =>
            r.status(status).json({
              ok: false,
              error: { code, message, ...(details != null ? { details } : {}) },
              ...(requestId ? { requestId } : {}),
            });

    // resolve owner id
    const ownerRaw = req.user?._id || req.user?.id;
    if (!ownerRaw)
      return _fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const ownerStr = String(ownerRaw);
    if (!mongoose?.Types?.ObjectId?.isValid(ownerStr)) {
      return _fail(res, 401, "AUTH_REQUIRED", "Neplatný uživatel.", requestId);
    }
    const owner = new mongoose.Types.ObjectId(ownerStr);

    const idStr = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(idStr)) {
      return _fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);
    }
    const id = new mongoose.Types.ObjectId(idStr);

    const src = await CanvasProject.findOne({
      _id: id,
      ownerUserId: owner,
    }).lean();
    if (!src)
      return _fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const title =
      typeof src.title === "string" && src.title.trim()
        ? src.title.trim()
        : "Untitled";
    const copyTitle = (title + " (copy)").slice(0, 140);

    // copy core fields; reset stats; keep doc/meta as-is
    const created = await CanvasProject.create({
      ownerUserId: owner,
      status: "active",
      title: copyTitle,
      kind: src.kind || "canvas",
      doc: src.doc || {},
      meta: src.meta || {},
      stats: {
        openedCount: 0,
        exportedCount: 0,
        lastOpenedAt: null,
        lastExportedAt: null,
      },

      // If your schema has these fields (safe): keep link to same document/version if present.
      ...(src.documentId ? { documentId: src.documentId } : {}),
      ...(src.currentVersion ? { currentVersion: src.currentVersion } : {}),
    });

    return _ok(
      res,
      {
        projectId: String(created._id),
        project: created.toObject ? created.toObject() : created,
      },
      requestId
    );
  } catch (err) {
    const msg = String(err?.message || err);
    return res.status(500).json({
      ok: false,
      error: {
        code: "CANVAS_DUP_FAILED",
        message: "Duplikace selhala.",
        details: msg,
      },
      ...(requestId ? { requestId } : {}),
    });
  }
}
// --- END AUTO-ADDED ---

// --- AUTO-ADDED: missing export updateProject (legacy routes compatibility) ---
// PATCH /api/canvas/:id  (also used by legacy /routes/canvasRoutes.js)

export async function updateProject(req, res) {
  const requestId = req.requestId || req.headers["x-request-id"] || null;

  function fail(status, code, message, detail) {
    return res.status(status).json({
      ok: false,
      error: { code, message, ...(detail ? { detail: String(detail) } : {}) },
      ...(requestId ? { requestId } : {}),
    });
  }

  try {
    const pid = String(req.params.id || "");
    if (!pid) return fail(400, "BAD_REQUEST", "Chybí projectId.");

    const userId = String(req.user?._id || req.user?.id || "");
    if (!userId) return fail(401, "UNAUTHORIZED", "Nepřihlášen.");

    // 1) Load project (owner-only)
    const project = await CanvasProject.findOne({ _id: pid, ownerUserId: userId });
    if (!project) return fail(404, "NOT_FOUND", "Projekt nenalezen.");

    const body = (req.body && typeof req.body === "object") ? req.body : {};
    const docIn = ("doc" in body && body.doc && typeof body.doc === "object") ? body.doc : null;
    const metaIn = ("meta" in body && body.meta && typeof body.meta === "object") ? body.meta : null;

    // 2) Ensure CanvasDocument exists (IMPORTANT: uniq index is by projectId)
    let head = await CanvasDocument.findOne({ projectId: project._id }).lean();
    if (!head) {
      // create once
      const created = await CanvasDocument.create({
        projectId: project._id,
        ownerUserId: userId,
      });
      head = created.toObject ? created.toObject() : created;
    }

    // attach to project
    project.documentId = head._id;

    // 3) Build snapshot for version
    // prefer incoming doc/meta; fallback to existing project.doc/meta (legacy)
    const snapshotDoc = (docIn ? docIn : (project.doc && typeof project.doc === "object" ? project.doc : {}));
    const snapshotMeta = (metaIn ? metaIn : (project.meta && typeof project.meta === "object" ? project.meta : {}));

    // keep legacy fields updated too (so export / legacy code has data)
    project.doc = snapshotDoc;
    project.meta = snapshotMeta;

    // 4) Create new version (MUST include projectId due to schema)
    const nextVersion = Number(project.currentVersion || 0) + 1;

    await CanvasDocumentVersion.create({
      documentId: head._id,
      projectId: project._id,
      ownerUserId: userId,
      version: nextVersion,
      snapshot: snapshotDoc,
      meta: snapshotMeta,
    });

    project.currentVersion = nextVersion;
    await project.save();

    return res.json({ ok: true, data: { project } });
  } catch (e) {
    console.error("[canvas][updateProject] failed:", String(e?.message || e));
    return res.status(500).json({
      ok: false,
      error: { code: "UPDATE_PROJECT_FAILED", message: "Update projektu selhal.", detail: String(e?.message || e) },
      ...(requestId ? { requestId } : {}),
    });
  }
}

export async function getCurrentProject(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const id = asObjectId(req.params.id || req.params.projectId);
    if (!id)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const project = await CanvasProject.findOne({
      _id: id,
      ownerUserId: owner,
    }).lean();
    if (!project)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    // Prefer latest saved version (expert SaaS). Fallback to legacy project.doc/meta.
    let current = {
      version: null,
      doc: buildUiDocFromSnapshot(project.doc || {}),
      meta: project.meta || {},
    };

    try {
      const { default: CanvasDocumentVersion } = await import(
        "../models/canvas/CanvasDocumentVersion.js"
      );
      const latest = await CanvasDocumentVersion.findOne({
        projectId: id,
        ownerUserId: owner,
      })
        .sort({ version: -1 })
        .lean();

      if (latest) {
        const raw = (latest && latest.snapshot && Object.keys(latest.snapshot||{}).length)
          ? latest.snapshot
          : (latest?.doc || {});
        current = {
          version: latest.version ?? null,
          doc: buildUiDocFromSnapshot(raw),
          meta: latest.meta || {},
        };
      }
    } catch (_e) {
      // ignore if model missing; keep fallback
    }

    return ok(res, { project, current }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_CURRENT_FAILED",
      "Načtení current verze selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

// GET /api/v1/canvas/projects/:id/versions?limit=20
export async function listProjectVersions(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  // TM_FIX_CANVAS_VERSIONS_OWNERID_V1
  // Fix: _canvasOwnerId is used as a function below; keep it callable.
  function _canvasOwnerId() {
    return req.user?._id || req.user?.id || null;
  }
  // TM_FIX_CANVAS_VERSIONS_GETPROJECTOWNED_V3
  // Minimal helper used by /projects/:id/versions listing.
  // - owner mode: enforce ownerUserId match
  // - admin mode: allow any project
  async function _getProjectOwned(projectId, ownerId, isAdmin = false) {
    const q = isAdmin ? { _id: projectId } : { _id: projectId, ownerUserId: ownerId };
    return await CanvasProject.findOne(q).lean();
  }





  try {
    const owner = asObjectId(_canvasOwnerId(req));
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId
      );

    const pid = asObjectId(req.params.id);
    if (!pid)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const project = await _getProjectOwned(pid, owner);
    if (!project)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const limit = Math.max(1, Math.min(50, Number(req.query.limit || 20)));

    const items = await CanvasDocumentVersion.find({
      projectId: pid,
      ownerUserId: owner,
    })
      .sort({ version: -1 })
      .limit(limit)
      .select({ _id: 1, version: 1, sizeBytes: 1, createdAt: 1 })
      .lean();

    return ok(res, { projectId: String(pid), items }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_VERSIONS_LIST_FAILED",
      "Načtení verzí selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

// POST /api/v1/canvas/projects/:id/versions  (autosave -> create new version)
export async function createProjectVersion(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  try {
    const owner = asObjectId(_canvasOwnerId(req));
    if (!owner) {
      return fail(res, 401, "AUTH_REQUIRED", "Nepřihlášený uživatel.", requestId);
    }

    const pid = asObjectId(req.params.id);
    if (!pid) return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const project = await _getProjectOwned(pid, owner);
    if (!project) return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const body = req.body || {};

    // plan limits (payload guard for doc+meta)
    const plan = req.user?.plan || req.user?.accountType || "FREE";
    const lim = _canvasPlanLimits(plan);

    const docIn = ("doc" in body && body.doc && typeof body.doc === "object") ? body.doc : {};
    const metaIn = ("meta" in body && body.meta && typeof body.meta === "object") ? body.meta : {};

    const docSizeBytes = _jsonSizeBytes({ doc: docIn, meta: metaIn });
    if (docSizeBytes > lim.maxBytes) {
      return fail(
        res,
        413,
        "PAYLOAD_TOO_LARGE",
        "Projekt je příliš velký pro váš tarif.",
        requestId,
        { sizeBytes: docSizeBytes, maxBytes: lim.maxBytes, plan }
      );
    }

    // Ensure CanvasDocument FIRST (SSoT) => we need documentId for dedupe
    const documentIdExisting = asObjectId(project.documentId);
    const docRow = documentIdExisting
      ? await CanvasDocument.findOne({ _id: documentIdExisting, projectId: pid, ownerUserId: owner }).lean()
      : await _ensureDocument(pid, owner, project.kind || "canvas");

    const documentId = asObjectId(docRow?._id);
    if (!documentId) return fail(res, 500, "DOC_MISSING", "Chybí CanvasDocument.", requestId);

    // Snapshot is the canonical state for dedupe + engine (prefer snapshot, fallback doc)
    const snapshot = (body.snapshot && typeof body.snapshot === "object")
      ? body.snapshot
      : (docIn && typeof docIn === "object" ? docIn : {});

    const snapStr = JSON.stringify(snapshot || {});
    const sizeBytes = Buffer.byteLength(snapStr, "utf8");
    const contentHash = crypto.createHash("sha256").update(snapStr).digest("hex");

    // ✅ DEDUPE (must NOT increment version)
    const latest = await CanvasDocumentVersion.findOne({ documentId }).sort({ version: -1 }).lean();

    if (latest) {
      const latestSnap = (latest.snapshot && typeof latest.snapshot === "object")
        ? latest.snapshot
        : ((latest.doc && typeof latest.doc === "object") ? latest.doc : null);

      const latestHash =
        (latest.contentHash && typeof latest.contentHash === "string" && latest.contentHash)
          ? latest.contentHash
          : (latestSnap ? crypto.createHash("sha256").update(JSON.stringify(latestSnap)).digest("hex") : null);

      const latestBytes = Number.isFinite(Number(latest.sizeBytes))
        ? Number(latest.sizeBytes)
        : (latestSnap ? Buffer.byteLength(JSON.stringify(latestSnap), "utf8") : null);

      if (latestHash && latestBytes != null && latestHash === contentHash && Number(latestBytes) === Number(sizeBytes)) {
        // best-effort pointers (no throw)
        try {
          await CanvasDocument.updateOne(
            { _id: documentId },
            {
              $set: {
                activeVersion: latest._id,
                activeVersionNumber: Number(latest.version || 0),
                "meta.pagesCount": Number(body?.meta?.pagesCount || body?.pagesCount || 1),
              },
            }
          );
        } catch (_) {}

        return ok(
          res,
          {
            projectId: String(pid),
            documentId: String(documentId),
            currentVersion: Number(project.currentVersion || latest.version || 0),
            version: Number(latest.version || 0),
            unchanged: true,
            sizeBytes: Number(sizeBytes || 0),
            contentHash,
          },
          requestId
        );
      }
    }

    // Create a new version
    const doc = safeDoc(docIn);
    const meta = safeMeta(metaIn);

    const versionNo = await _nextVersionNumber(documentId);

    const created = await CanvasDocumentVersion.create({
      ownerUserId: owner,
      projectId: pid,
      documentId,
      version: versionNo,
      doc,
      meta,
      snapshot,
      sizeBytes,
      contentHash,
      schemaVersion: 1,
    });

    // pointers
    await CanvasDocument.updateOne(
      { _id: documentId },
      { $set: { activeVersion: created._id, activeVersionNumber: created.version } }
    );

    await CanvasProject.updateOne(
      { _id: pid },
      { $set: { documentId, currentVersion: created.version } }
    );

    return ok(
      res,
      {
        projectId: String(pid),
        documentId: String(documentId),
        currentVersion: created.version,
        version: created.version,
        sizeBytes: Number(sizeBytes || 0),
        contentHash,
      },
      requestId
    );
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_VERSION_CREATE_FAILED",
      "Uložení verze selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}





/**
 * POST /api/v1/canvas/projects/:id/ops
 * body: { baseVersion:number, ops:[{id,t,at,p}] }
 *
 * - deterministic: baseVersion must match project.currentVersion
 * - append-only ops log (CanvasOpLog)
 * - update snapshot: CanvasProject.doc + currentVersion
 */
export async function appendProjectOps(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  function fail(status, code, message, details) {
    return res.status(status).json({
      ok: false,
      error: { code, message, ...(details != null ? { details } : {}) },
      ...(requestId ? { requestId } : {}),
    });
  }

  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return fail(401, "AUTH_REQUIRED", "Nepřihlášený uživatel.");

    const projectId = asObjectId(req.params.id);
    if (!projectId) return fail(400, "BAD_ID", "Neplatné id projektu.");

    const body = req.body || {};
    const baseVersion = Number(body.baseVersion);
    const ops = Array.isArray(body.ops) ? body.ops : [];

    if (!Number.isFinite(baseVersion) || baseVersion < 0) {
      return fail(400, "BAD_BASE_VERSION", "baseVersion musí být číslo >= 0.");
    }
    if (!Array.isArray(ops) || ops.length < 1 || ops.length > 200) {
      return fail(400, "BAD_OPS", "ops musí být pole 1..200.");
    }

    // basic op validation (compat: accepts {opId,type,ts,payload} and legacy {id,t,at,p})
      const normalized = ops.map((o) => {
        const id = String(o?.opId ?? o?.id ?? "").trim();

    // TM_CANVAS_OPLOG_EVIDENCE_SELECTION_V1
    // capture previous selection before applying ops (for server-side undo)
    const __prevSelection = (project.doc && project.doc.selection && typeof project.doc.selection === "object")
      ? { pageId: String(project.doc.selection.pageId || ""), elementIds: Array.isArray(project.doc.selection.elementIds) ? project.doc.selection.elementIds.map(String) : [] }
      : { pageId: "", elementIds: [] };

        const t = String(o?.type ?? o?.t ?? "").trim();
        const atRaw = o?.ts ?? o?.at ?? null;
        const at = (typeof atRaw === "number" && atRaw > 0) ? new Date(atRaw) : (atRaw ? new Date(atRaw) : new Date());
        const p = (o?.payload && typeof o.payload === "object") ? o.payload : ((o?.p && typeof o.p === "object") ? o.p : {});
        if (!id || id.length > 80) throw Object.assign(new Error("Bad op.id"), { code: "BAD_OP" });
        if (!t || t.length > 60) throw Object.assign(new Error("Bad op.t"), { code: "BAD_OP" });
        return { id, t, at, p };
      });

    const project = await CanvasProject.findOne({ _id: projectId, ownerUserId: owner });
    if (!project) return fail(404, "NOT_FOUND", "Projekt nenalezen.");

    const cur = Number(project.currentVersion || 0);
    if (cur !== baseVersion) {
        // Retry-safe idempotency: if client retries with same idempotencyKey, return the original result if already applied
        if (idemHash) {
          const prefix = "redo_idem_" + idemHash + "_" + String(baseVersion) + "_";
          const rx = new RegExp("^" + prefix);
          const last = await CanvasOpLog.find({ projectId, ownerUserId: owner, opId: rx }).sort({ v: -1 }).limit(1).lean();
          if (last && last.length) {
            const newV = Number(last[0].v || 0);
            const cnt = await CanvasOpLog.countDocuments({ projectId, ownerUserId: owner, opId: rx });
            return ok(
              res,
              {
                projectId: String(projectId),
                baseVersion,
                newVersion: newV,
                redone: Number(cnt || 0),
              },
              requestId
            );
          }
        }


        // Retry-safe idempotency: if client retries with same idempotencyKey, return the original result if already applied
        if (idemHash) {
          const prefix = "undo_idem_" + idemHash + "_" + String(baseVersion) + "_";
          const rx = new RegExp("^" + prefix);
          const last = await CanvasOpLog.find({ projectId, ownerUserId: owner, opId: rx }).sort({ v: -1 }).limit(1).lean();
          if (last && last.length) {
            const newV = Number(last[0].v || 0);
            const cnt = await CanvasOpLog.countDocuments({ projectId, ownerUserId: owner, opId: rx });
            return ok(
              res,
              {
                projectId: String(projectId),
                baseVersion,
                newVersion: newV,
                undone: Number(cnt || 0),
              },
              requestId
            );

          }        }


      return fail(409, "VERSION_MISMATCH", "baseVersion neodpovídá aktuální verzi.", { baseVersion, serverVersion: cur });

    }    // apply ops deterministically to snapshot doc (with inverse evidence)
    let workDoc = _deepClone(project.doc || {});
      workDoc = __uiToCanonicalDoc(workDoc);
// TM_CANVAS_UI_CANONICAL_BRIDGE_APPLY_V1
      // If project.doc is legacy UI tree (elements), synthesize canonical layers so ops engine can work.
      workDoc = __ensureLayersFromElements(workDoc);
      // Keep UI tree in sync after each apply

    const docs = [];
    for (let i = 0; i < normalized.length; i++) {
      const n = normalized[i];

      // compute inverse from doc BEFORE applying this op
      const inv = _inverseForOp(workDoc, n);

      // apply ONE op
      workDoc = applyCanvasOps(workDoc, [{ t: n.t, p: n.p }]);
        // Sync UI elements from canonical layers (so FE & /projects show the change)
        workDoc = __ensureElementsFromLayers(workDoc);


      docs.push({
        projectId: project._id,
        ownerUserId: owner,
        v: baseVersion + i + 1,
        opId: n.id,
        t: n.t,
        at: n.at,
        p: n.p,
        invT: inv?.invT ?? null,
        invP: inv?.invP ?? null,
      });
    }

    // insert log first (so we never claim success without evidence)
    try {
      await CanvasOpLog.insertMany(docs, { ordered: true });
    } catch (e) {
      const msg = String(e?.message || e);
      if (msg.includes("E11000") || msg.toLowerCase().includes("duplicate")) {
        return fail(409, "OP_DUPLICATE", "Duplicitní opId pro tento projekt.", msg);
      }
      throw e;
    }

    workDoc = __uiToCanonicalDoc(workDoc);
      project.doc = workDoc;
    project.currentVersion = baseVersion + normalized.length;
    await project.save();

    
    /* TM_OPLOG_EVIDENCE_V1 */
    // Evidence: persist applied ops to append-only CanvasOpLog (for since/undo/redo/collab)
    // v is version AFTER applying each op => baseVersion + i + 1
    try {
      const _owner = asObjectId(req.user?._id || req.user?.id);
      const _pid = asObjectId(req.params.id || req.params.projectId);
      if (_owner && _pid && Array.isArray(normalized) && normalized.length) {
        const docs = normalized.map((n, idx) => ({
          projectId: _pid,
          ownerUserId: _owner,
          v: Number(baseVersion) + idx + 1,
          opId: String(n.opId || n.id),
          t: String(n.type || n.t),
          at: new Date(Number(n.ts || Date.now())),
          p: (n.payload && typeof n.payload === "object") ? n.payload : {},
        }));
        await CanvasOpLog.insertMany(docs, { ordered: true });
      }
    } catch (e) {
      // idempotency: duplicate (projectId, opId) or (projectId, v) => ignore
      const msg = String(e?.message || e);
      if (!(msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))) {
        throw e;
      }
    }


    /* TM_OPLOG_WRITEFORCE_V2 */
    // Always write ops evidence to CanvasOpLog (for since/undo/redo/collab)
    try {
      const _owner = asObjectId(req.user?._id || req.user?.id);
      const _pid = asObjectId(req.params.id || req.params.projectId);
      const _base = Number(baseVersion);
      const _rawOps = Array.isArray(req.body?.ops) ? req.body.ops : [];
      if (_owner && _pid && Number.isFinite(_base) && _rawOps.length) {
        const docs = _rawOps.map((o, idx) => {
          const opId = String(o?.opId ?? o?.id ?? "").trim();
          const t = String(o?.type ?? o?.t ?? "").trim();
          const ts = Number(o?.ts ?? o?.at ?? Date.now());
          const payload = (o?.payload && typeof o.payload === "object") ? o.payload : ((o?.p && typeof o.p === "object") ? o.p : {});
          return {
            projectId: _pid,
            ownerUserId: _owner,
            v: _base + idx + 1,
            opId,
            t,
            at: new Date(Number.isFinite(ts) ? ts : Date.now()),
            p: payload,
          };
        }).filter(d => d.opId && d.t);
        if (docs.length) {
          await CanvasOpLog.insertMany(docs, { ordered: true });
        }
      }
    } catch (e) {
      const msg = String(e?.message || e);
      // ignore dupes (idempotency), but throw real failures
      if (!(msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))) {
        throw e;
      }
    }

return res.status(200).json({
      ok: true,
      data: {
        projectId: String(project._id),
        baseVersion,
        version: project.currentVersion,
        applied: normalized.length,
      },
      ...(requestId ? { requestId } : {}),
    });
  } catch (err) {
    const code = err?.code || "CANVAS_OPS_FAILED";
    return res.status(500).json({
      ok: false,
      error: { code, message: "Uložení operací selhalo.", details: String(err?.message || err) },
      ...(requestId ? { requestId } : {}),
    });
  }
}

// GET /api/v1/canvas/projects/:id/ops/since?fromVersion=0&limit=200
export async function listProjectOpsSince(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return fail(res, 401, "AUTH_REQUIRED", "Nepřihlášený uživatel.", requestId);

    const projectId = asObjectId(req.params.id || req.params.projectId);
    if (!projectId) return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    // security: ensure project owned
    const project = await CanvasProject.findOne({ _id: projectId, ownerUserId: owner }).lean();
    if (!project) return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const fromVersion = _clampInt(req.query.fromVersion ?? req.query.v ?? 0, 0, 1_000_000_000);
    const limit = _clampInt(req.query.limit ?? 200, 1, 500);

    const items = await CanvasOpLog.find({
      projectId,
      ownerUserId: owner,
      v: { $gt: fromVersion },
    })
      .sort({ v: 1 })
      .limit(limit)
      .select({ _id: 0, v: 1, opId: 1, t: 1, at: 1, p: 1 })
      .lean();

    const toVersion = items.length ? Number(items[items.length - 1].v) : fromVersion;

    return ok(res, { projectId: String(projectId), fromVersion, toVersion, ops: items }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "CANVAS_OPS_SINCE_FAILED",
      "Načtení ops selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

// POST /api/v1/canvas/projects/:id/ops/undo
// body: { baseVersion:number, count?:number }
export async function undoProjectOps(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(res, 401, "AUTH_REQUIRED", "Nepřihlášený uživatel.", requestId);

    const projectId = asObjectId(req.params.id);
    if (!projectId)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const body = req.body || {};
    const baseVersion = Number(body.baseVersion);
    const count = Math.max(1, Math.min(50, Number(body.count || 1)));


      // Idempotency (retry-safe): accept x-idempotency-key header or body.idempotencyKey
      const idemKeyRaw = String(req.get("x-idempotency-key") || body.idempotencyKey || "").trim();
      const idemHash = idemKeyRaw
        ? crypto.createHash("sha256").update(idemKeyRaw).digest("hex").slice(0, 16)
        : null;
    if (!Number.isInteger(baseVersion) || baseVersion < 0) {
      return fail(
        res,
        400,
        "BAD_BASE_VERSION",
        "baseVersion musí být integer >= 0.",
        requestId
      );
    }

    const project = await CanvasProject.findOne({ _id: projectId, ownerUserId: owner });
    if (!project)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const cur = Number(project.currentVersion || 0);
    if (cur !== baseVersion) {
      
        // Retry-safe idempotency: pokud klient opakuje stejny idemKey + baseVersion,
        // vrat puvodni vysledek i kdyz serverVersion uz je jinde.
        if (idemHash) {
          const prefix = "undo_idem_" + idemHash + "_" + String(baseVersion) + "_";
          const rx = new RegExp("^" + prefix);
          const last = await CanvasOpLog.find({ projectId, ownerUserId: owner, opId: rx })
            .sort({ v: -1 })
            .limit(1)
            .lean();
          if (last && last.length) {
            const newV = Number(last[0].v || 0);
            const cnt = await CanvasOpLog.countDocuments({ projectId, ownerUserId: owner, opId: rx });
            return ok(
              res,
              {
                projectId: String(projectId),
                baseVersion,
                newVersion: newV,
                undone: Number(cnt || 0),
              },
              requestId
            );
          }
        }

return fail(
        res,
        409,
        "VERSION_MISMATCH",
        "baseVersion neodpovídá aktuální verzi.",
        requestId,
        { baseVersion, serverVersion: cur }
      );
    }

    const last = await CanvasOpLog.find({
      projectId,
      ownerUserId: owner,
      v: { $lte: baseVersion },
    })
      .sort({ v: -1 })
      .limit(count)
      .lean();

    if (!last || last.length < 1) {
      return fail(res, 400, "NOTHING_TO_UNDO", "Není co vracet.", requestId);
    }

    const missing = last.filter((x) => !(x.invT && x.invP));
    if (missing.length) {
      return fail(
        res,
        400,
        "UNDO_NOT_SUPPORTED",
        "Undo není dostupné pro poslední operace (chybí inverse evidence).",
        requestId,
        { lastTypes: last.map((x) => x.t).slice(0, 10) }
      );
    }

    // Apply inverses from oldest->newest (deterministic)
    const inverses = last
        .slice()
        .reverse()
        .map((x, idx) => ({
          opId: `undo_apply_${x.v}_${Date.now()}_${idx}`,
          // compat: some codepaths expect t/p, others expect type/payload
          type: x.invT,
          t: x.invT,
          ts: Date.now(),
          payload: x.invP || {},
          p: x.invP || {},
        }));

    const { doc: nextDoc } = applyOps(project.doc || {}, inverses, { clone: true });
// Append undo entries (append-only evidence)
    const now = Date.now();
    const undoDocs = last.slice().reverse().map((orig, i) => ({
      projectId,
      ownerUserId: owner,
      v: baseVersion + i + 1,
      opId: (idemHash ? `undo_idem_${idemHash}_${baseVersion}_${i}` : `undo_${orig.v}_${now}_${i}`),
      t: orig.invT,
      at: new Date(now),
      p: orig.invP,
      invT: orig.t || null,
      invP: orig.p || null,
      isUndo: true,
      undoOfV: orig.v,
    }));

    await CanvasOpLog.insertMany(undoDocs, { ordered: true });

    project.doc = nextDoc;
    project.currentVersion = baseVersion + undoDocs.length;
    await project.save();

      // Ensure CanvasDocumentVersion snapshot exists for the NEW currentVersion (SSoT invariant for /ops)
      try {
        const __documentId = project.documentId || project._id;
        const __version = Number(project.currentVersion || 0);
        const __snap = project.doc || {};
        const __raw = JSON.stringify(__snap);
        const __contentHash = crypto.createHash("sha256").update(__raw).digest("hex");
        const __byteSize = Buffer.byteLength(__raw, "utf8");

        await CanvasDocumentVersion.create({
          projectId: project._id,
          ownerUserId: project.ownerUserId,
          documentId: __documentId,
          version: __version,
          snapshot: __snap,
          contentHash: __contentHash,
          byteSize: __byteSize,
          createdAt: new Date(),
        });
      } catch (e) {
        const msg = String(e?.message || e);
        // ignore duplicates (idempotency)
        if (!(msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))) throw e;
      }


    return ok(
      res,
      {
        projectId: String(projectId),
        baseVersion,
        newVersion: project.currentVersion,
        undone: last.length,
      },
      requestId
    );
  } catch (err) {
    return fail(
      res,
      500,
      "OPS_UNDO_FAILED",
      "Undo operací selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}


// POST /api/v1/canvas/projects/:id/ops/redo
// body: { baseVersion:number }
// NOTE: placeholder - redo needs explicit redo stack; we will implement after we store per-op evidence for transform/style/props.
// For now we return 400 with a clear code (no silent fake).
export async function redoProjectOps(req, res) {
  const requestId = req.headers["x-request-id"] || null;

  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(res, 401, "AUTH_REQUIRED", "Nepřihlášený uživatel.", requestId);

    const projectId = asObjectId(req.params.id);
    if (!projectId)
      return fail(res, 400, "BAD_ID", "Neplatné id projektu.", requestId);

    const body = req.body || {};
    const baseVersion = Number(body.baseVersion);
    const count = Math.max(1, Math.min(50, Number(body.count || 1)));


      // Idempotency (retry-safe): accept x-idempotency-key header or body.idempotencyKey
      const idemKeyRaw = String(req.get("x-idempotency-key") || body.idempotencyKey || "").trim();
      const idemHash = idemKeyRaw
        ? crypto.createHash("sha256").update(idemKeyRaw).digest("hex").slice(0, 16)
        : null;
    if (!Number.isInteger(baseVersion) || baseVersion < 0) {
      return fail(
        res,
        400,
        "BAD_BASE_VERSION",
        "baseVersion musí být integer >= 0.",
        requestId
      );
    }

    const project = await CanvasProject.findOne({ _id: projectId, ownerUserId: owner });
    if (!project)
      return fail(res, 404, "NOT_FOUND", "Projekt nenalezen.", requestId);

    const cur = Number(project.currentVersion || 0);
    if (cur !== baseVersion) {
      
        // Retry-safe idempotency: pokud klient opakuje stejny idemKey + baseVersion,
        // vrat puvodni vysledek i kdyz serverVersion uz je jinde.
        if (idemHash) {
          const prefix = "redo_idem_" + idemHash + "_" + String(baseVersion) + "_";
          const rx = new RegExp("^" + prefix);
          const last = await CanvasOpLog.find({ projectId, ownerUserId: owner, opId: rx })
            .sort({ v: -1 })
            .limit(1)
            .lean();
          if (last && last.length) {
            const newV = Number(last[0].v || 0);
            const cnt = await CanvasOpLog.countDocuments({ projectId, ownerUserId: owner, opId: rx });
            return ok(
              res,
              {
                projectId: String(projectId),
                baseVersion,
                newVersion: newV,
                redone: Number(cnt || 0),
              },
              requestId
            );
          }
        }

return fail(
        res,
        409,
        "VERSION_MISMATCH",
        "baseVersion neodpovídá aktuální verzi.",
        requestId,
        { baseVersion, serverVersion: cur }
      );
    }

    // Redo only if last ops are undo-ops (contiguous tail)
    const tail = await CanvasOpLog.find({
      projectId,
      ownerUserId: owner,
      v: { $lte: baseVersion },
    })
      .sort({ v: -1 })
      .limit(count)
      .lean();

    if (!tail || tail.length < 1) {
      return fail(res, 400, "NOTHING_TO_REDO", "Není co znovu provést.", requestId);
    }

    const notUndo = tail.filter((x) => !x.isUndo || !x.undoOfV);
    if (notUndo.length) {
      return fail(
        res,
        400,
        "REDO_NOT_SUPPORTED",
        "Redo je dostupné pouze bezprostředně po undo.",
        requestId
      );
    }

    const missing = tail.filter((x) => !(x.invT && x.invP));
    if (missing.length) {
      return fail(
        res,
        400,
        "REDO_NOT_SUPPORTED",
        "Redo není dostupné (chybí inverse evidence na undo záznamu).",
        requestId
      );
    }

    // Redo = apply inverse-of-undo (we stored original op into invT/invP on undo rows)
    const redoOps = tail
        .slice()
        .reverse()
        .map((u, idx) => ({
          opId: `redo_apply_${u.v}_${Date.now()}_${idx}`,
          // compat: some codepaths expect t/p, others expect type/payload
          type: u.invT,
          t: u.invT,
          ts: Date.now(),
          payload: u.invP || {},
          p: u.invP || {},
        }));

    const { doc: nextDoc } = applyOps(project.doc || {}, redoOps, { clone: true });
const now = Date.now();
    const redoDocs = tail.slice().reverse().map((u, i) => ({
      projectId,
      ownerUserId: owner,
      v: baseVersion + i + 1,
      opId: (idemHash ? `redo_idem_${idemHash}_${baseVersion}_${i}` : `redo_${u.v}_${now}_${i}`),
      t: u.invT,
      at: new Date(now),
      p: u.invP,
      invT: u.t || null,
      invP: u.p || null,
      isRedo: true,
      redoOfV: u.v,
    }));

    await CanvasOpLog.insertMany(redoDocs, { ordered: true });

    project.doc = nextDoc;
    project.currentVersion = baseVersion + redoDocs.length;
    await project.save();

      // Ensure CanvasDocumentVersion snapshot exists for the NEW currentVersion (SSoT invariant for /ops)
      try {
        const __documentId = project.documentId || project._id;
        const __version = Number(project.currentVersion || 0);
        const __snap = project.doc || {};
        const __raw = JSON.stringify(__snap);
        const __contentHash = crypto.createHash("sha256").update(__raw).digest("hex");
        const __byteSize = Buffer.byteLength(__raw, "utf8");

        await CanvasDocumentVersion.create({
          projectId: project._id,
          ownerUserId: project.ownerUserId,
          documentId: __documentId,
          version: __version,
          snapshot: __snap,
          contentHash: __contentHash,
          byteSize: __byteSize,
          createdAt: new Date(),
        });
      } catch (e) {
        const msg = String(e?.message || e);
        // ignore duplicates (idempotency)
        if (!(msg.includes("E11000") || msg.toLowerCase().includes("duplicate"))) throw e;
      }


    return ok(
      res,
      {
        projectId: String(projectId),
        baseVersion,
        newVersion: project.currentVersion,
        redone: tail.length,
      },
      requestId
    );
  } catch (err) {
    return fail(
      res,
      500,
      "OPS_REDO_FAILED",
      "Redo operací selhalo.",
      requestId,
      String(err?.message || err)
    );
  }
}

