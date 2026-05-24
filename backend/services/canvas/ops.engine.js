// backend/services/canvas/ops.engine.js
// Deterministic Canvas Ops Engine v1 (no DB here).
// Applies validated ops (from ops.contracts.js) to a document snapshot.
// Production-minded: strict guards, minimal implicit behavior, returns changed + warnings.

import { OP_TYPES } from "./ops.contracts.js";

function isPlainObject(x) {
  return x != null && typeof x === "object" && !Array.isArray(x);
}

function deepClone(obj) {
  // good enough for our doc shapes (plain JSON)
  return obj == null ? obj : JSON.parse(JSON.stringify(obj));
}

function assert(cond, msg) {
  if (!cond) {
    const err = new Error(msg);
    err.code = "CANVAS_OP_APPLY";
    throw err;
  }
}

function nowIso() {
  return new Date().toISOString();
}

function ensureDocShape(doc) {
  assert(isPlainObject(doc), "document must be an object");
  if (!Array.isArray(doc.pages)) doc.pages = [];
  if (!isPlainObject(doc.meta)) doc.meta = {};
  if (!isPlainObject(doc.meta.updatedAt)) {
    // keep meta fields flat & simple
  }
  return doc;
}

function findPage(doc, pageId) {
  const pages = doc.pages || [];
  return pages.find((p) => p && p.id === pageId) || null;
}

function ensurePageLayers(page) {
    if (!isPlainObject(page.layers)) page.layers = {};
    if (!isPlainObject(page.layers.byId)) page.layers.byId = {};
    if (!Array.isArray(page.layers.order)) page.layers.order = [];
    if (!isPlainObject(page.groups)) page.groups = {}; // groupId -> { id, layerIds:[] }

    // COMPAT bridge: if legacy page.elements[] exists but canonical layers.byId is empty,
    // bootstrap layers from elements deterministically (no deletion of elements).
    const byId = page.layers.byId;
    const order = page.layers.order;
    const hasAnyLayer = byId && typeof byId === "object" && Object.keys(byId).length > 0;
    const hasLegacyEls = Array.isArray(page.elements) && page.elements.length > 0;

    if (!hasAnyLayer && hasLegacyEls) {
      for (const el of page.elements) {
        const id = String(el?.id || "").trim();
        if (!id) continue;

        const kind = String(el?.kind || el?.type || el?.t || "shape").trim() || "shape";

        // Build canonical layer from legacy element shape
        const layer = {
          id,
          kind,
          transform: isPlainObject(el?.transform) ? { ...el.transform } : {},
          style: isPlainObject(el?.style) ? { ...el.style } : {},
          props: isPlainObject(el?.props) ? { ...el.props } : {},
          assets: isPlainObject(el?.assets) ? { ...el.assets } : {},
          name: (typeof el?.name === "string" ? el.name : undefined),
        };

        // Legacy tx -> canonical transform + mirror back
        const tx = isPlainObject(el?.tx) ? el.tx : {};
        if (typeof tx.x === "number" && Number.isFinite(tx.x)) layer.transform.x = tx.x;
        if (typeof tx.y === "number" && Number.isFinite(tx.y)) layer.transform.y = tx.y;
        if (typeof tx.w === "number" && Number.isFinite(tx.w)) layer.transform.w = tx.w;
        if (typeof tx.h === "number" && Number.isFinite(tx.h)) layer.transform.h = tx.h;
        if (typeof tx.r === "number" && Number.isFinite(tx.r)) layer.transform.r = tx.r;

        // Mirror for old UI readers too
        layer.tx = isPlainObject(layer.tx) ? layer.tx : {};
        if ("x" in layer.transform) layer.tx.x = layer.transform.x;
        if ("y" in layer.transform) layer.tx.y = layer.transform.y;
        if ("w" in layer.transform) layer.tx.w = layer.transform.w;
        if ("h" in layer.transform) layer.tx.h = layer.transform.h;
        if ("r" in layer.transform) layer.tx.r = layer.transform.r;

        byId[id] = layer;
        if (!order.includes(id)) order.push(id);
      }
    }

    return page;
  }

function setUpdatedAt(doc) {
  doc.meta = isPlainObject(doc.meta) ? doc.meta : {};
  doc.meta.updatedAt = nowIso();
}

function normalizeIndex(n, maxLen) {
  if (!Number.isInteger(n)) return maxLen;
  if (n < 0) return 0;
  if (n > maxLen) return maxLen;
  return n;
}

function applyTransformPatch(layer, patch) {
  // canonical target
  layer.transform = isPlainObject(layer.transform) ? layer.transform : {};

  // whitelist keys (Canva-level transform)
  const allowed = ["x","y","w","h","r","sx","sy","skx","sky","opacity"];
  let touched = 0;

  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(patch || {}, k)) {
      const v = patch[k];
      if (typeof v === "number" && Number.isFinite(v)) {
        layer.transform[k] = v;
        touched++;
      }
    }
  }

  if (touched === 0) {
    throw Object.assign(new Error("transform patch must not be empty"), { code: "INVALID_OP" });
  }

  // COMPAT mirror for legacy UI that reads tx.*
  // (dokud frontend nepřejde na canonical transform)
    // COMPAT mirror for legacy UI that reads tx.*
  // (dokud frontend nepřejde na canonical transform)
  layer.tx = isPlainObject(layer.tx) ? layer.tx : {};
  if ("x" in layer.transform) layer.tx.x = layer.transform.x;
  if ("y" in layer.transform) layer.tx.y = layer.transform.y;
  if ("w" in layer.transform) layer.tx.w = layer.transform.w;
  if ("h" in layer.transform) layer.tx.h = layer.transform.h;
  if ("r" in layer.transform) layer.tx.r = layer.transform.r;
}

function removeFromOrder(order, id) {
  const idx = order.indexOf(id);
  if (idx >= 0) order.splice(idx, 1);
}

function insertIntoOrder(order, id, atIndex) {
  removeFromOrder(order, id);
  const i = normalizeIndex(atIndex, order.length);
  order.splice(i, 0, id);
}

function reorderByExplicitOrder(order, nextOrder) {
  // keep only items that exist in current order OR are new; dedupe
  const seen = new Set();
  const out = [];
  for (const id of nextOrder) {
    if (typeof id !== "string" || !id) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  // append remaining current order items not mentioned
  for (const id of order) {
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function detachAsset(layer, assetId) {
  if (!layer) return false;
  if (!isPlainObject(layer.assets)) layer.assets = {};
  const before = JSON.stringify(layer.assets);
  for (const [role, v] of Object.entries(layer.assets)) {
    if (v === assetId) delete layer.assets[role];
  }
  const after = JSON.stringify(layer.assets);
  return before !== after;
}

/**
 * Apply validated ops to a document snapshot.
 *
 * Expected doc shape (v1 minimal):
 * {
 *   pages: [
 *     {
 *       id: "page_1",
 *       props?: {...},
 *       layers: { byId: { [layerId]: layer }, order: [layerId,...] },
 *       groups?: { [groupId]: { id, layerIds:[...] } }
 *     }
 *   ],
 *   meta?: { updatedAt?: ISO, ... }
 * }
 *
 * @param {Object} inputDoc
 * @param {Array} ops - normalized ops from normalizeOp()
 * @param {Object} [opts]
 * @param {boolean} [opts.clone=true] - if true, returns a cloned doc; else mutates inputDoc
 * @returns {{ doc: Object, changed: boolean, warnings: string[] }}
 */
export function applyOps(inputDoc, ops, opts = {}) {
  const clone = opts.clone !== false;
  const doc = ensureDocShape(clone ? deepClone(inputDoc) : inputDoc);

  assert(Array.isArray(ops), "ops must be an array");
  const warnings = [];
  let changed = false;

  for (const op of ops) {
    const t = op.type;
    const p = op.payload || {};

    switch (t) {
      // ----------------------
      // PAGES
      // ----------------------
      case OP_TYPES.PAGE_ADD: {
        const page = p.page;
        const atIndex = p.atIndex;
        assert(
          isPlainObject(page) && typeof page.id === "string",
          "PAGE_ADD.page.id required"
        );

        const existing = findPage(doc, page.id);
        if (existing) {
          warnings.push(`PAGE_ADD ignored (page exists): ${page.id}`);
          break;
        }

        const newPage = {
          id: page.id,
          props: isPlainObject(page.props) ? page.props : {},
          layers: { byId: {}, order: [] },
          groups: {},
        };

        const idx = normalizeIndex(atIndex, doc.pages.length);
        doc.pages.splice(idx, 0, newPage);
        changed = true;
        break;
      }

      case OP_TYPES.PAGE_REMOVE: {
        const pageId = p.pageId;
        assert(
          typeof pageId === "string" && pageId,
          "PAGE_REMOVE.pageId required"
        );
        const idx = doc.pages.findIndex((x) => x && x.id === pageId);
        if (idx < 0) {
          warnings.push(`PAGE_REMOVE ignored (missing page): ${pageId}`);
          break;
        }
        doc.pages.splice(idx, 1);
        changed = true;
        break;
      }

      case OP_TYPES.PAGE_REORDER: {
        const order = p.order;
        assert(Array.isArray(order), "PAGE_REORDER.order must be array");
        const map = new Map(doc.pages.map((pg) => [pg.id, pg]));
        const next = [];
        const seen = new Set();

        for (const id of order) {
          if (typeof id !== "string" || !id) continue;
          if (seen.has(id)) continue;
          const pg = map.get(id);
          if (pg) {
            next.push(pg);
            seen.add(id);
          }
        }
        // append remaining
        for (const pg of doc.pages) {
          if (!pg || seen.has(pg.id)) continue;
          next.push(pg);
          seen.add(pg.id);
        }

        // detect change
        if (next.length === doc.pages.length) {
          for (let i = 0; i < next.length; i++) {
            if (next[i].id !== doc.pages[i].id) {
              doc.pages = next;
              changed = true;
              break;
            }
          }
        }
        break;
      }

      case OP_TYPES.PAGE_SET_PROPS: {
        const pageId = p.pageId;
        assert(
          typeof pageId === "string" && pageId,
          "PAGE_SET_PROPS.pageId required"
        );
        assert(
          isPlainObject(p.propsPatch),
          "PAGE_SET_PROPS.propsPatch must be object"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`PAGE_SET_PROPS ignored (missing page): ${pageId}`);
          break;
        }
        page.props = isPlainObject(page.props) ? page.props : {};
        const before = JSON.stringify(page.props);
        page.props = { ...page.props, ...p.propsPatch };
        const after = JSON.stringify(page.props);
        if (before !== after) changed = true;
        break;
      }

      // ----------------------
      // LAYERS
      // ----------------------
      case OP_TYPES.LAYER_ADD: {
        const pageId = p.pageId;
        const layer = p.layer;
        assert(
          typeof pageId === "string" && pageId,
          "LAYER_ADD.pageId required"
        );
        assert(
          isPlainObject(layer) && typeof layer.id === "string",
          "LAYER_ADD.layer.id required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`LAYER_ADD ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);

        if (page.layers.byId[layer.id]) {
          warnings.push(`LAYER_ADD ignored (layer exists): ${layer.id}`);
          break;
        }

        page.layers.byId[layer.id] = {
          ...layer,
          transform: isPlainObject(layer.transform)
            ? layer.transform
            : { x: 0, y: 0, w: 100, h: 100, rot: 0, sx: 1, sy: 1 },
          style: isPlainObject(layer.style) ? layer.style : {},
          props: isPlainObject(layer.props) ? layer.props : {},
          assets: isPlainObject(layer.assets) ? layer.assets : {},
        };
        page.layers.order.push(layer.id);
        changed = true;
        break;
      }

      case OP_TYPES.LAYER_REMOVE: {
        const pageId = p.pageId;
        const layerId = p.layerId;
        assert(
          typeof pageId === "string" && pageId,
          "LAYER_REMOVE.pageId required"
        );
        assert(
          typeof layerId === "string" && layerId,
          "LAYER_REMOVE.layerId required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`LAYER_REMOVE ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);

        if (!page.layers.byId[layerId]) {
          warnings.push(`LAYER_REMOVE ignored (missing layer): ${layerId}`);
          break;
        }

        delete page.layers.byId[layerId];
        removeFromOrder(page.layers.order, layerId);

        // remove from any groups
        if (isPlainObject(page.groups)) {
          for (const g of Object.values(page.groups)) {
            if (g && Array.isArray(g.layerIds)) {
              const i = g.layerIds.indexOf(layerId);
              if (i >= 0) g.layerIds.splice(i, 1);
            }
          }
        }

        changed = true;
        break;
      }

      case OP_TYPES.LAYER_UPDATE_TRANSFORM: {
        const pageId = p.pageId;
        const layerId = p.layerId;
        const patch = p.patch;
        assert(
          typeof pageId === "string" && pageId,
          "LAYER_UPDATE_TRANSFORM.pageId required"
        );
        assert(
          typeof layerId === "string" && layerId,
          "LAYER_UPDATE_TRANSFORM.layerId required"
        );
        assert(
          isPlainObject(patch),
          "LAYER_UPDATE_TRANSFORM.patch must be object"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(
            `LAYER_UPDATE_TRANSFORM ignored (missing page): ${pageId}`
          );
          break;
        }
        ensurePageLayers(page);

        const layer = page.layers.byId[layerId];
        if (!layer) {
          warnings.push(
            `LAYER_UPDATE_TRANSFORM ignored (missing layer): ${layerId}`
          );
          break;
        }

        const before = JSON.stringify(layer.transform || {});

          // Inverse evidence (for undo/redo): capture previous transform
          const __beforeTr = (layer && typeof layer.transform === "object" && layer.transform) ? { ...layer.transform } : {};

          applyTransformPatch(layer, patch);

          // Attach inverse evidence to the op object (routes will persist invT/invP into CanvasOpLog)
          try {
            const invPatch = {};
            for (const k of ["x","y","w","h","r","sx","sy"]) {
              const v = __beforeTr[k];
              if (Number.isFinite(v)) invPatch[k] = v;
            }
            op.invT = OP_TYPES.LAYER_UPDATE_TRANSFORM;
            op.invP = { pageId, layerId, patch: invPatch };
          } catch {}


          // COMPAT: sync legacy page.elements[].tx for clients reading elements (old schema)
          if (Array.isArray(page.elements)) {
            const el = page.elements.find((e) => e && e.id === layerId);
            if (el) {
              el.tx = isPlainObject(el.tx) ? el.tx : {};
              const beforeEl = JSON.stringify(el.tx);
              const tr = isPlainObject(layer.transform) ? layer.transform : {};
              if ("x" in tr) el.tx.x = tr.x;
              if ("y" in tr) el.tx.y = tr.y;
              if ("w" in tr) el.tx.w = tr.w;
              if ("h" in tr) el.tx.h = tr.h;
              if ("r" in tr) el.tx.r = tr.r;
              const afterEl = JSON.stringify(el.tx);
              if (beforeEl !== afterEl) changed = true;
            }
          }

        const after = JSON.stringify(layer.transform || {});
        if (before !== after) changed = true;
        break;
      }

      case OP_TYPES.LAYER_SET_STYLE: {
          const pageId = p.pageId;
          const layerId = p.layerId;
          assert(
            typeof pageId === "string" && pageId,
            "LAYER_SET_STYLE.pageId required"
          );
          assert(
            typeof layerId === "string" && layerId,
            "LAYER_SET_STYLE.layerId required"
          );
          assert(
            isPlainObject(p.stylePatch),
            "LAYER_SET_STYLE.stylePatch must be object"
          );

          const page = findPage(doc, pageId);
          if (!page) {
            warnings.push(`LAYER_SET_STYLE ignored (missing page): ${pageId}`);
            break;
          }
          ensurePageLayers(page);

          const layer = page.layers.byId[layerId];
          if (!layer) {
            warnings.push(`LAYER_SET_STYLE ignored (missing layer): ${layerId}`);
            break;
          }

          layer.style = isPlainObject(layer.style) ? layer.style : {};
          const beforeStr = JSON.stringify(layer.style);

          // Inverse evidence: store previous values for touched keys only
          // (null in inverse patch means "key did not exist" -> will delete on apply)
          if (op && !op.invT) {
            const inv = {};
            for (const k of Object.keys(p.stylePatch || {})) {
              inv[k] = Object.prototype.hasOwnProperty.call(layer.style, k) ? layer.style[k] : null;
            }
            op.invT = OP_TYPES.LAYER_SET_STYLE;
            op.invP = { pageId, layerId, stylePatch: inv };
          }

          // Apply patch; null => delete key (SSoT deterministic "unset")
          for (const [k, v] of Object.entries(p.stylePatch || {})) {
            if (v === null) delete layer.style[k];
            else layer.style[k] = v;
          }

          const afterStr = JSON.stringify(layer.style);
          if (beforeStr !== afterStr) changed = true;
          break;
        }

      case OP_TYPES.LAYER_SET_PROPS: {
          const pageId = p.pageId;
          const layerId = p.layerId;
          assert(
            typeof pageId === "string" && pageId,
            "LAYER_SET_PROPS.pageId required"
          );
          assert(
            typeof layerId === "string" && layerId,
            "LAYER_SET_PROPS.layerId required"
          );
          assert(
            isPlainObject(p.propsPatch),
            "LAYER_SET_PROPS.propsPatch must be object"
          );

          const page = findPage(doc, pageId);
          if (!page) {
            warnings.push(`LAYER_SET_PROPS ignored (missing page): ${pageId}`);
            break;
          }
          ensurePageLayers(page);

          const layer = page.layers.byId[layerId];
          if (!layer) {
            warnings.push(`LAYER_SET_PROPS ignored (missing layer): ${layerId}`);
            break;
          }

          layer.props = isPlainObject(layer.props) ? layer.props : {};
          const beforeStr = JSON.stringify(layer.props);

          // Inverse evidence: store previous values for touched keys only
          // (null in inverse patch means "key did not exist" -> will delete on apply)
          if (op && !op.invT) {
            const inv = {};
            for (const k of Object.keys(p.propsPatch || {})) {
              inv[k] = Object.prototype.hasOwnProperty.call(layer.props, k) ? layer.props[k] : null;
            }
            op.invT = OP_TYPES.LAYER_SET_PROPS;
            op.invP = { pageId, layerId, propsPatch: inv };
          }

          // Apply patch; null => delete key
          for (const [k, v] of Object.entries(p.propsPatch || {})) {
            if (v === null) delete layer.props[k];
            else layer.props[k] = v;
          }

          const afterStr = JSON.stringify(layer.props);
          if (beforeStr !== afterStr) changed = true;
          break;
        }

      case OP_TYPES.LAYER_REORDER: {
        const pageId = p.pageId;
        assert(
          typeof pageId === "string" && pageId,
          "LAYER_REORDER.pageId required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`LAYER_REORDER ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);

        const before = page.layers.order.join("|");

        if (Array.isArray(p.order)) {
          page.layers.order = reorderByExplicitOrder(
            page.layers.order,
            p.order
          );
        } else {
          const layerId = p.layerId;
          const toIndex = p.toIndex;
          assert(
            typeof layerId === "string" && layerId,
            "LAYER_REORDER.layerId required"
          );
          assert(
            Number.isInteger(toIndex),
            "LAYER_REORDER.toIndex must be int"
          );
          insertIntoOrder(page.layers.order, layerId, toIndex);
        }

        const after = page.layers.order.join("|");
        if (before !== after) changed = true;
        break;
      }

      // ----------------------
      // GROUPS
      // ----------------------
      case OP_TYPES.GROUP_CREATE: {
        const pageId = p.pageId;
        const groupId = p.groupId;
        const layerIds = p.layerIds;

        assert(
          typeof pageId === "string" && pageId,
          "GROUP_CREATE.pageId required"
        );
        assert(
          typeof groupId === "string" && groupId,
          "GROUP_CREATE.groupId required"
        );
        assert(
          Array.isArray(layerIds) && layerIds.length >= 2,
          "GROUP_CREATE.layerIds must be >=2"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`GROUP_CREATE ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);

        if (page.groups[groupId]) {
          warnings.push(`GROUP_CREATE ignored (group exists): ${groupId}`);
          break;
        }

        // keep only layers that exist
        const existing = layerIds.filter((id) => page.layers.byId[id]);
        if (existing.length < 2) {
          warnings.push(
            `GROUP_CREATE ignored (not enough existing layers): ${groupId}`
          );
          break;
        }

        page.groups[groupId] = {
          id: groupId,
          layerIds: Array.from(new Set(existing)),
        };
        changed = true;
        break;
      }

      case OP_TYPES.GROUP_BREAK: {
        const pageId = p.pageId;
        const groupId = p.groupId;
        assert(
          typeof pageId === "string" && pageId,
          "GROUP_BREAK.pageId required"
        );
        assert(
          typeof groupId === "string" && groupId,
          "GROUP_BREAK.groupId required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`GROUP_BREAK ignored (missing page): ${pageId}`);
          break;
        }
        if (!page.groups || !page.groups[groupId]) {
          warnings.push(`GROUP_BREAK ignored (missing group): ${groupId}`);
          break;
        }
        delete page.groups[groupId];
        changed = true;
        break;
      }

      // ----------------------
      // ASSETS
      // ----------------------
      case OP_TYPES.ASSET_ATTACH: {
        const pageId = p.pageId;
        const layerId = p.layerId;
        const assetId = p.assetId;
        const role = p.role || "primary";

        assert(
          typeof pageId === "string" && pageId,
          "ASSET_ATTACH.pageId required"
        );
        assert(
          typeof layerId === "string" && layerId,
          "ASSET_ATTACH.layerId required"
        );
        assert(
          typeof assetId === "string" && assetId,
          "ASSET_ATTACH.assetId required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`ASSET_ATTACH ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);
        const layer = page.layers.byId[layerId];
        if (!layer) {
          warnings.push(`ASSET_ATTACH ignored (missing layer): ${layerId}`);
          break;
        }

        layer.assets = isPlainObject(layer.assets) ? layer.assets : {};
        const before = JSON.stringify(layer.assets);
        layer.assets[String(role)] = assetId;
        const after = JSON.stringify(layer.assets);
        if (before !== after) changed = true;
        break;
      }

      case OP_TYPES.ASSET_DETACH: {
        const pageId = p.pageId;
        const layerId = p.layerId;
        const assetId = p.assetId;

        assert(
          typeof pageId === "string" && pageId,
          "ASSET_DETACH.pageId required"
        );
        assert(
          typeof layerId === "string" && layerId,
          "ASSET_DETACH.layerId required"
        );
        assert(
          typeof assetId === "string" && assetId,
          "ASSET_DETACH.assetId required"
        );

        const page = findPage(doc, pageId);
        if (!page) {
          warnings.push(`ASSET_DETACH ignored (missing page): ${pageId}`);
          break;
        }
        ensurePageLayers(page);
        const layer = page.layers.byId[layerId];
        if (!layer) {
          warnings.push(`ASSET_DETACH ignored (missing layer): ${layerId}`);
          break;
        }

        const did = detachAsset(layer, assetId);
        if (did) changed = true;
        else
          warnings.push(`ASSET_DETACH no-op (asset not attached): ${assetId}`);
        break;
      }


        
        case OP_TYPES.SELECTION_SET: {
          const pageId = p.pageId;
          const elementIdsIn = Array.isArray(p.elementIds) ? p.elementIds : [];
          const modeRaw = (typeof p.mode === "string" ? p.mode : "replace");
          const mode = ["replace", "add", "toggle"].includes(modeRaw) ? modeRaw : "replace";

          assert(typeof pageId === "string" && pageId, "SELECTION_SET.pageId required");

          // ensure selection object
          doc.selection = (doc.selection && typeof doc.selection === "object")
            ? doc.selection
            : { pageId, elementIds: [] };

          const prev = (Array.isArray(doc.selection.elementIds) ? doc.selection.elementIds : [])
            .filter((x) => typeof x === "string" && x);

          // sanitize incoming
          let next = elementIdsIn
            .filter((x) => typeof x === "string" && x)
            .slice(0, 200);

          // guard: drop ids that do not exist on this page (prevents ghost selection)
          const page = findPage(doc, pageId);
          if (page) {
            // support both canonical layers map and legacy elements[]
            const known = new Set();
            if (page.layers && page.layers.byId && typeof page.layers.byId === "object") {
              for (const k of Object.keys(page.layers.byId)) known.add(k);
            }
            if (Array.isArray(page.elements)) {
              for (const el of page.elements) if (el && typeof el.id === "string") known.add(el.id);
            }
            next = next.filter((id) => known.has(id));
          }

          let out;
          if (mode === "replace") {
            out = next;
          } else if (mode === "add") {
            const set = new Set(prev);
            for (const id of next) set.add(id);
            out = Array.from(set);
          } else {
            // toggle
            const set = new Set(prev);
            for (const id of next) {
              if (set.has(id)) set.delete(id);
              else set.add(id);
            }
            out = Array.from(set);
          }

          // stable order: keep previous order first, then new ones (deterministic)
          const prevSet = new Set(prev);
          const outSet = new Set(out);
          const ordered = [];
          for (const id of prev) if (outSet.has(id)) ordered.push(id);
          for (const id of out) if (!prevSet.has(id)) ordered.push(id);

          doc.selection.pageId = pageId;
          doc.selection.elementIds = ordered.slice(0, 200);

          changed = true;
          break;
        }

case OP_TYPES.SELECTION_CLEAR: {
          const pageId = p.pageId;
          assert(typeof pageId === "string" && pageId, "SELECTION_CLEAR.pageId required");

          doc.selection = (doc.selection && typeof doc.selection === "object")
            ? doc.selection
            : { pageId, elementIds: [] };

          doc.selection.pageId = pageId;
          doc.selection.elementIds = [];

          changed = true;
          break;
        }

      
        case "SELECTION_RESTORE": {
          // payload: { selection:{ pageId, elementIds } }
          const sel = p?.selection;
          if (sel && typeof sel === "object") {
            doc.selection = {
              pageId: typeof sel.pageId === "string" ? sel.pageId : null,
              elementIds: Array.isArray(sel.elementIds) ? sel.elementIds.slice() : [],
            };
            // deterministic order
            doc.selection.elementIds = Array.from(new Set(doc.selection.elementIds.map(String))).sort();
            changed = true;
          }
          break;
        }

default:
        // normalizeOp already ensures supported type, but keep hardening
        warnings.push(`Unknown op type ignored: ${t}`);
        break;
    }
  }

  if (changed) setUpdatedAt(doc);

  return { doc, changed, warnings };
}
