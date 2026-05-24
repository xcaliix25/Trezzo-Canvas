// backend/services/canvas/ops.contracts.js
// ESM, no deps. Production-minded: strict validation, stable schema, forward-compatible.
//
// Canvas Ops v1: UI sends small operations, backend validates + applies.
// This is the foundation for undo/redo, collaboration, exports, and deterministic versioning.

/**
 * @typedef {Object} CanvasOp
 * @property {string} opId        - client-generated id (uuid-like or nanoid). Used for idempotency.
 * @property {string} type        - operation type (see OP_TYPES).
 * @property {number} ts          - client timestamp (ms since epoch).
 * @property {Object} payload     - op-specific payload (validated per type).
 * @property {Object} [meta]      - optional metadata { source, userAgent, ... }.
 */

export const OPS_VERSION = 1;

export const OP_TYPES = Object.freeze({
// Smoke-test / keepalive
    NOOP: "NOOP",

    // Layers
  LAYER_ADD: "LAYER_ADD",
  LAYER_REMOVE: "LAYER_REMOVE",
  LAYER_UPDATE_TRANSFORM: "LAYER_UPDATE_TRANSFORM",
  LAYER_SET_STYLE: "LAYER_SET_STYLE",
  LAYER_SET_PROPS: "LAYER_SET_PROPS",
  LAYER_REORDER: "LAYER_REORDER",

  // Grouping
  GROUP_CREATE: "GROUP_CREATE",
  GROUP_BREAK: "GROUP_BREAK",

  // Pages
  PAGE_ADD: "PAGE_ADD",
  PAGE_REMOVE: "PAGE_REMOVE",
  PAGE_REORDER: "PAGE_REORDER",
  PAGE_SET_PROPS: "PAGE_SET_PROPS",

  // Assets
  ASSET_ATTACH: "ASSET_ATTACH",
  ASSET_DETACH: "ASSET_DETACH",

    // Selection (UI state, persisted for collaboration)
    SELECTION_SET: "SELECTION_SET",
    SELECTION_CLEAR: "SELECTION_CLEAR",
    });

/** Small helper: safe number clamp */
function clamp(n, min, max) {
  n = Number(n);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function isPlainObject(x) {
  return x != null && typeof x === "object" && !Array.isArray(x);
}

function isNonEmptyString(x) {
  return typeof x === "string" && x.trim().length > 0;
}

function assert(cond, msg) {
  if (!cond) {
    const err = new Error(msg);
    err.code = "CANVAS_OP_VALIDATION";
    throw err;
  }
}

function normalizeId(x, name) {
  assert(isNonEmptyString(x), `${name} must be a non-empty string`);
  // keep it as-is; do not mutate format (uuid/nanoid etc.)
  return String(x);
}

function normalizeTs(x) {
  const ts = Number(x);
  assert(Number.isFinite(ts) && ts > 0, "ts must be a positive number");
  return ts;
}

function normalizeType(x) {
  assert(isNonEmptyString(x), "type must be a non-empty string");
  const t = String(x);
  assert(Object.values(OP_TYPES).includes(t), `Unsupported op type: ${t}`);
  return t;
}

function normalizeMeta(x) {
  if (!isPlainObject(x)) return undefined;
  // allow arbitrary keys but keep it small
  const out = {};
  for (const [k, v] of Object.entries(x)) {
    if (!isNonEmptyString(k)) continue;
    if (
      typeof v === "string" ||
      typeof v === "number" ||
      typeof v === "boolean" ||
      v == null
    ) {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Normalize + validate one op.
 * Returns a sanitized op that is safe to store/apply.
 * @param {any} raw
 * @returns {CanvasOp}
 */
export function normalizeOp(raw) {
  // Compat: allow legacy { op: "noop" } used in early smoke tests
  // This keeps strict schema for real ops, but lets /ops endpoint be pinged safely.
  if (isPlainObject(raw) && !(raw.type ?? raw.t) && typeof raw.op === "string") {
    const op = String(raw.op || "").trim().toLowerCase();
    if (op === "noop") {
      raw = {
        opId: raw.opId || ("noop-" + Math.random().toString(16).slice(2)),
        type: OP_TYPES.NOOP,
        ts: raw.ts || Date.now(),
        payload: {},
        meta: raw.meta,
      };
    }
  }

  assert(isPlainObject(raw), "op must be an object");

  const opId = normalizeId(raw.opId ?? raw.id, "opId");
  const type = normalizeType(raw.type ?? raw.t);
  const ts = normalizeTs(raw.ts);

  const payload = raw.payload;
  assert(isPlainObject(payload), "payload must be an object");

  // Per-type payload validation (v1 strict)
  switch (type) {
      case OP_TYPES.NOOP: {
          break;
        }

      case OP_TYPES.SELECTION_SET: {
        assert(isNonEmptyString(payload.pageId), "SELECTION_SET.pageId required");
        assert(Array.isArray(payload.elementIds), "SELECTION_SET.elementIds must be array");
        assert(payload.elementIds.every(isNonEmptyString), "SELECTION_SET.elementIds must be strings");
        // limit selection size (DoS guard)
        assert(payload.elementIds.length <= 200, "SELECTION_SET.elementIds too large (max 200)");
        break;
      }

      case OP_TYPES.SELECTION_CLEAR: {
        assert(isNonEmptyString(payload.pageId), "SELECTION_CLEAR.pageId required");
        break;
      }

    case OP_TYPES.LAYER_ADD: {
      // payload: { pageId, layer }
      assert(isNonEmptyString(payload.pageId), "LAYER_ADD.pageId required");
      assert(isPlainObject(payload.layer), "LAYER_ADD.layer must be object");
      assert(isNonEmptyString(payload.layer.id), "LAYER_ADD.layer.id required");
      assert(
        isNonEmptyString(payload.layer.kind),
        "LAYER_ADD.layer.kind required"
      ); // text|image|shape...
      // minimal transform defaults
      payload.layer.transform = normalizeTransform(payload.layer.transform);
      break;
    }

    case OP_TYPES.LAYER_REMOVE: {
      // payload: { pageId, layerId }
      assert(isNonEmptyString(payload.pageId), "LAYER_REMOVE.pageId required");
      assert(
        isNonEmptyString(payload.layerId),
        "LAYER_REMOVE.layerId required"
      );
      break;
    }

    case OP_TYPES.LAYER_UPDATE_TRANSFORM: {
      // payload: { pageId, layerId, patch: { x,y,w,h,rot } }
      assert(
        isNonEmptyString(payload.pageId),
        "LAYER_UPDATE_TRANSFORM.pageId required"
      );
      assert(
        isNonEmptyString(payload.layerId),
        "LAYER_UPDATE_TRANSFORM.layerId required"
      );
      assert(
        isPlainObject(payload.patch),
        "LAYER_UPDATE_TRANSFORM.patch must be object"
      );
      payload.patch = normalizeTransformPatch(payload.patch);
      break;
    }

    case OP_TYPES.LAYER_SET_STYLE: {
      // payload: { pageId, layerId, stylePatch }
      assert(
        isNonEmptyString(payload.pageId),
        "LAYER_SET_STYLE.pageId required"
      );
      assert(
        isNonEmptyString(payload.layerId),
        "LAYER_SET_STYLE.layerId required"
      );
      assert(
        isPlainObject(payload.stylePatch),
        "LAYER_SET_STYLE.stylePatch must be object"
      );
      // stylePatch is intentionally flexible; we only ensure it's an object
      break;
    }

    case OP_TYPES.LAYER_SET_PROPS: {
      // payload: { pageId, layerId, propsPatch }
      assert(
        isNonEmptyString(payload.pageId),
        "LAYER_SET_PROPS.pageId required"
      );
      assert(
        isNonEmptyString(payload.layerId),
        "LAYER_SET_PROPS.layerId required"
      );
      assert(
        isPlainObject(payload.propsPatch),
        "LAYER_SET_PROPS.propsPatch must be object"
      );
      break;
    }

    case OP_TYPES.LAYER_REORDER: {
      // payload: { pageId, order: [layerId,...] } OR { pageId, layerId, toIndex }
      assert(isNonEmptyString(payload.pageId), "LAYER_REORDER.pageId required");
      if (Array.isArray(payload.order)) {
        assert(
          payload.order.every(isNonEmptyString),
          "LAYER_REORDER.order must be array of strings"
        );
      } else {
        assert(
          isNonEmptyString(payload.layerId),
          "LAYER_REORDER.layerId required (if no order array)"
        );
        assert(
          Number.isInteger(payload.toIndex),
          "LAYER_REORDER.toIndex must be integer"
        );
      }
      break;
    }

    case OP_TYPES.GROUP_CREATE: {
      // payload: { pageId, groupId, layerIds:[...] }
      assert(isNonEmptyString(payload.pageId), "GROUP_CREATE.pageId required");
      assert(
        isNonEmptyString(payload.groupId),
        "GROUP_CREATE.groupId required"
      );
      assert(
        Array.isArray(payload.layerIds) && payload.layerIds.length >= 2,
        "GROUP_CREATE.layerIds must have >=2"
      );
      assert(
        payload.layerIds.every(isNonEmptyString),
        "GROUP_CREATE.layerIds must be strings"
      );
      break;
    }

    case OP_TYPES.GROUP_BREAK: {
      // payload: { pageId, groupId }
      assert(isNonEmptyString(payload.pageId), "GROUP_BREAK.pageId required");
      assert(isNonEmptyString(payload.groupId), "GROUP_BREAK.groupId required");
      break;
    }

    case OP_TYPES.PAGE_ADD: {
      // payload: { page: {id, ...} , atIndex? }
      assert(isPlainObject(payload.page), "PAGE_ADD.page must be object");
      assert(isNonEmptyString(payload.page.id), "PAGE_ADD.page.id required");
      if (payload.atIndex != null)
        assert(
          Number.isInteger(payload.atIndex),
          "PAGE_ADD.atIndex must be integer"
        );
      break;
    }

    case OP_TYPES.PAGE_REMOVE: {
      // payload: { pageId }
      assert(isNonEmptyString(payload.pageId), "PAGE_REMOVE.pageId required");
      break;
    }

    case OP_TYPES.PAGE_REORDER: {
      // payload: { order:[pageId,...] }
      assert(
        Array.isArray(payload.order) && payload.order.length >= 1,
        "PAGE_REORDER.order must be non-empty array"
      );
      assert(
        payload.order.every(isNonEmptyString),
        "PAGE_REORDER.order must be strings"
      );
      break;
    }

    case OP_TYPES.PAGE_SET_PROPS: {
      // payload: { pageId, propsPatch }
      assert(
        isNonEmptyString(payload.pageId),
        "PAGE_SET_PROPS.pageId required"
      );
      assert(
        isPlainObject(payload.propsPatch),
        "PAGE_SET_PROPS.propsPatch must be object"
      );
      break;
    }

    case OP_TYPES.ASSET_ATTACH: {
      // payload: { pageId, layerId, assetId, role? }
      assert(isNonEmptyString(payload.pageId), "ASSET_ATTACH.pageId required");
      assert(
        isNonEmptyString(payload.layerId),
        "ASSET_ATTACH.layerId required"
      );
      assert(
        isNonEmptyString(payload.assetId),
        "ASSET_ATTACH.assetId required"
      );
      if (payload.role != null)
        assert(
          isNonEmptyString(payload.role),
          "ASSET_ATTACH.role must be string"
        );
      break;
    }

    case OP_TYPES.ASSET_DETACH: {
      // payload: { pageId, layerId, assetId }
      assert(isNonEmptyString(payload.pageId), "ASSET_DETACH.pageId required");
      assert(
        isNonEmptyString(payload.layerId),
        "ASSET_DETACH.layerId required"
      );
      assert(
        isNonEmptyString(payload.assetId),
        "ASSET_DETACH.assetId required"
      );
      break;
    }

    default:
      // normalizeType already checked; unreachable
      break;
  }

  return {
    opId,
    type,
    ts,
    payload,
    meta: normalizeMeta(raw.meta),
  };
}

function normalizeTransform(t) {
  // canonical transform for layers
  const base = isPlainObject(t) ? t : {};
  return {
    x: Number.isFinite(Number(base.x)) ? Number(base.x) : 0,
    y: Number.isFinite(Number(base.y)) ? Number(base.y) : 0,
    w: Number.isFinite(Number(base.w)) ? Math.max(0, Number(base.w)) : 100,
    h: Number.isFinite(Number(base.h)) ? Math.max(0, Number(base.h)) : 100,
    rot: Number.isFinite(Number(base.rot)) ? Number(base.rot) : 0,
    sx: Number.isFinite(Number(base.sx)) ? clamp(base.sx, 0.01, 100) : 1,
    sy: Number.isFinite(Number(base.sy)) ? clamp(base.sy, 0.01, 100) : 1,
  };
}

function normalizeTransformPatch(patch) {
  const out = {};
  for (const k of ["x", "y", "w", "h", "rot", "sx", "sy"]) {
    if (patch[k] == null) continue;
    const v = Number(patch[k]);
    assert(Number.isFinite(v), `transform patch ${k} must be number`);
    out[k] = v;
  }
  // do not allow empty patch (it’s usually a client bug)
  assert(Object.keys(out).length > 0, "transform patch must not be empty");
  return out;
}

/**
 * Validate a request body for ops push endpoint.
 * @param {any} body
 * @returns {{
 *   opsVersion: number,
 *   baseVersion: number,
 *   ops: CanvasOp[],
 *   clientId?: string,
 * }}
 */
export function validateOpsPayload(body) {
  assert(isPlainObject(body), "body must be object");

  const opsVersion = Number(body.opsVersion ?? OPS_VERSION);
  assert(opsVersion === OPS_VERSION, `Unsupported opsVersion: ${opsVersion}`);

  const baseVersion = Number(body.baseVersion);
  assert(
    Number.isInteger(baseVersion) && baseVersion >= 0,
    "baseVersion must be integer >= 0"
  );

  assert(
    Array.isArray(body.ops) && body.ops.length >= 1,
    "ops must be non-empty array"
  );
  assert(body.ops.length <= 200, "ops too large (max 200 per request)");

  const ops = body.ops.map(normalizeOp);

  // Idempotency safety: no duplicate opIds within one request
  const seen = new Set();
  for (const op of ops) {
    assert(!seen.has(op.opId), `Duplicate opId in request: ${op.opId}`);
    seen.add(op.opId);
  }

  const clientId = body.clientId;
  if (clientId != null)
    assert(isNonEmptyString(clientId), "clientId must be string");

  return {
    opsVersion,
    baseVersion,
    ops,
    clientId: clientId ? String(clientId) : undefined,
  };
}

/* TM_OPS_CONTRACTS_NOOP_COMPAT_V1_DONE */
