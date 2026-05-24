/**
 * TM_CANVAS_TRANSFORM_ENGINE_FULL_V1
 * Pure transform engine for Canva-like editor.
 * No Vue dependency. No API dependency.
 */

export const CANVAS_TRANSFORM_LIMITS = Object.freeze({
  minSize: 8,
  maxSize: 99999,
  minZoom: 0.1,
  maxZoom: 8,
  defaultSnap: 8,
});

export function clampCanvasNumber(value, min = -999999, max = 999999, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function snapCanvasValue(value, grid = CANVAS_TRANSFORM_LIMITS.defaultSnap) {
  const g = Number(grid || 0);
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  if (!Number.isFinite(g) || g <= 0) return n;
  return Math.round(n / g) * g;
}

export function normalizeCanvasRect(rect = {}) {
  return {
    x: clampCanvasNumber(rect.x, -999999, 999999, 0),
    y: clampCanvasNumber(rect.y, -999999, 999999, 0),
    w: clampCanvasNumber(rect.w, CANVAS_TRANSFORM_LIMITS.minSize, CANVAS_TRANSFORM_LIMITS.maxSize, 240),
    h: clampCanvasNumber(rect.h, CANVAS_TRANSFORM_LIMITS.minSize, CANVAS_TRANSFORM_LIMITS.maxSize, 120),
    rotation: clampCanvasNumber(rect.rotation, -360, 360, 0),
  };
}

export function moveCanvasElement(element = {}, delta = {}, options = {}) {
  const grid = options.snapToGrid ? Number(options.grid || CANVAS_TRANSFORM_LIMITS.defaultSnap) : 0;
  const dx = clampCanvasNumber(delta.dx, -999999, 999999, 0);
  const dy = clampCanvasNumber(delta.dy, -999999, 999999, 0);

  const next = {
    ...element,
    x: Number(element.x || 0) + dx,
    y: Number(element.y || 0) + dy,
  };

  if (grid > 0) {
    next.x = snapCanvasValue(next.x, grid);
    next.y = snapCanvasValue(next.y, grid);
  }

  return next;
}

export function resizeCanvasElement(element = {}, handle = "se", delta = {}, options = {}) {
  const grid = options.snapToGrid ? Number(options.grid || CANVAS_TRANSFORM_LIMITS.defaultSnap) : 0;
  const minSize = Number(options.minSize || CANVAS_TRANSFORM_LIMITS.minSize);

  let x = Number(element.x || 0);
  let y = Number(element.y || 0);
  let w = Number(element.w || 0);
  let h = Number(element.h || 0);

  const dx = clampCanvasNumber(delta.dx, -999999, 999999, 0);
  const dy = clampCanvasNumber(delta.dy, -999999, 999999, 0);
  const hnd = String(handle || "se").toLowerCase();

  if (hnd.includes("e")) w += dx;
  if (hnd.includes("s")) h += dy;

  if (hnd.includes("w")) {
    x += dx;
    w -= dx;
  }

  if (hnd.includes("n")) {
    y += dy;
    h -= dy;
  }

  w = clampCanvasNumber(w, minSize, CANVAS_TRANSFORM_LIMITS.maxSize, minSize);
  h = clampCanvasNumber(h, minSize, CANVAS_TRANSFORM_LIMITS.maxSize, minSize);

  if (grid > 0) {
    x = snapCanvasValue(x, grid);
    y = snapCanvasValue(y, grid);
    w = snapCanvasValue(w, grid);
    h = snapCanvasValue(h, grid);
  }

  return {
    ...element,
    x,
    y,
    w,
    h,
  };
}

export function rotateCanvasElement(element = {}, degrees = 0, options = {}) {
  const snapDegrees = Number(options.snapDegrees || 0);
  let rotation = Number(element.rotation || 0) + Number(degrees || 0);

  if (snapDegrees > 0) {
    rotation = Math.round(rotation / snapDegrees) * snapDegrees;
  }

  rotation = ((rotation % 360) + 360) % 360;

  return {
    ...element,
    rotation,
  };
}

export function scaleCanvasElement(element = {}, factor = 1, options = {}) {
  const f = clampCanvasNumber(factor, 0.01, 100, 1);
  const minSize = Number(options.minSize || CANVAS_TRANSFORM_LIMITS.minSize);

  return {
    ...element,
    w: clampCanvasNumber(Number(element.w || 0) * f, minSize, CANVAS_TRANSFORM_LIMITS.maxSize, minSize),
    h: clampCanvasNumber(Number(element.h || 0) * f, minSize, CANVAS_TRANSFORM_LIMITS.maxSize, minSize),
  };
}

export function getCanvasElementBounds(element = {}) {
  const r = normalizeCanvasRect(element);
  return {
    left: r.x,
    top: r.y,
    right: r.x + r.w,
    bottom: r.y + r.h,
    width: r.w,
    height: r.h,
    centerX: r.x + r.w / 2,
    centerY: r.y + r.h / 2,
  };
}

export function getCanvasSelectionBounds(elements = []) {
  const list = Array.isArray(elements) ? elements.filter(Boolean) : [];
  if (!list.length) return null;

  const bounds = list.map(getCanvasElementBounds);
  const left = Math.min(...bounds.map((b) => b.left));
  const top = Math.min(...bounds.map((b) => b.top));
  const right = Math.max(...bounds.map((b) => b.right));
  const bottom = Math.max(...bounds.map((b) => b.bottom));

  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
    centerX: left + (right - left) / 2,
    centerY: top + (bottom - top) / 2,
  };
}

export function fitCanvasViewport({
  viewportWidth = 1,
  viewportHeight = 1,
  canvasWidth = 1080,
  canvasHeight = 1350,
  padding = 80,
  minZoom = CANVAS_TRANSFORM_LIMITS.minZoom,
  maxZoom = 2.5,
} = {}) {
  const vw = Math.max(1, Number(viewportWidth || 1));
  const vh = Math.max(1, Number(viewportHeight || 1));
  const cw = Math.max(1, Number(canvasWidth || 1080));
  const ch = Math.max(1, Number(canvasHeight || 1350));
  const pad = Math.max(0, Number(padding || 0));

  const zx = (vw - pad) / cw;
  const zy = (vh - pad) / ch;
  const zoom = clampCanvasNumber(Math.min(zx, zy), minZoom, maxZoom, 1);

  return {
    zoom,
    pan: {
      x: Math.round((vw - cw * zoom) / 2),
      y: Math.round((vh - ch * zoom) / 2),
    },
  };
}

export function screenPointToCanvasPoint(point = {}, viewport = {}) {
  const zoom = clampCanvasNumber(viewport.zoom, CANVAS_TRANSFORM_LIMITS.minZoom, CANVAS_TRANSFORM_LIMITS.maxZoom, 1);
  const panX = Number(viewport.pan?.x || 0);
  const panY = Number(viewport.pan?.y || 0);

  return {
    x: (Number(point.x || 0) - panX) / zoom,
    y: (Number(point.y || 0) - panY) / zoom,
  };
}
