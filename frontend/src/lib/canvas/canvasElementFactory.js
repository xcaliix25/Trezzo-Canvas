/**
 * TM_CANVAS_ELEMENT_FACTORY_FULL_V1
 * Core factories for Canva-like Canvas Editor elements.
 * Pure JS module. No Vue dependency. No API dependency.
 */

export const CANVAS_ELEMENT_TYPES = Object.freeze({
  TEXT: "text",
  RECT: "rect",
  IMAGE: "image",
  CIRCLE: "circle",
  LINE: "line",
  GROUP: "group",
});

export const CANVAS_DEFAULTS = Object.freeze({
  x: 120,
  y: 120,
  textW: 420,
  textH: 90,
  shapeW: 360,
  shapeH: 220,
  imageW: 420,
  imageH: 260,
});

export function normalizeCanvasNumber(value, fallback = 0, min = -999999, max = 999999) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeCanvasId(id, fallbackPrefix = "el") {
  const raw = String(id || "").trim();
  if (raw) return raw;
  return `${fallbackPrefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function createCanvasBaseElement({
  id,
  type,
  x = CANVAS_DEFAULTS.x,
  y = CANVAS_DEFAULTS.y,
  w = 240,
  h = 120,
  rotation = 0,
  opacity = 1,
  locked = false,
  hidden = false,
  name = "",
  props = {},
  meta = {},
} = {}) {
  return {
    id: normalizeCanvasId(id),
    type: String(type || CANVAS_ELEMENT_TYPES.RECT),
    name: String(name || ""),
    x: normalizeCanvasNumber(x, CANVAS_DEFAULTS.x),
    y: normalizeCanvasNumber(y, CANVAS_DEFAULTS.y),
    w: normalizeCanvasNumber(w, 240, 1),
    h: normalizeCanvasNumber(h, 120, 1),
    rotation: normalizeCanvasNumber(rotation, 0, -360, 360),
    opacity: normalizeCanvasNumber(opacity, 1, 0, 1),
    locked: Boolean(locked),
    hidden: Boolean(hidden),
    props: props && typeof props === "object" ? { ...props } : {},
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...((meta && typeof meta === "object") ? meta : {}),
    },
  };
}

export function createCanvasTextElement({
  id,
  x = 120,
  y = 120,
  text = "Nadpis",
  fontSize = 44,
  fontWeight = 900,
  color = "#ffffff",
  align = "left",
  lineHeight = 1.15,
  fontFamily = "Inter, system-ui, sans-serif",
  w = CANVAS_DEFAULTS.textW,
  h = CANVAS_DEFAULTS.textH,
} = {}) {
  return createCanvasBaseElement({
    id,
    type: CANVAS_ELEMENT_TYPES.TEXT,
    name: "Text",
    x,
    y,
    w,
    h,
    props: {
      text: String(text || "Text"),
      fontSize: normalizeCanvasNumber(fontSize, 44, 8, 240),
      fontWeight: normalizeCanvasNumber(fontWeight, 900, 100, 1000),
      color: String(color || "#ffffff"),
      align: String(align || "left"),
      lineHeight: normalizeCanvasNumber(lineHeight, 1.15, 0.7, 3),
      fontFamily: String(fontFamily || "Inter, system-ui, sans-serif"),
    },
  });
}

export function createCanvasRectElement({
  id,
  x = 140,
  y = 160,
  w = CANVAS_DEFAULTS.shapeW,
  h = CANVAS_DEFAULTS.shapeH,
  fill = "rgba(59, 130, 246, 0.25)",
  stroke = "rgba(255, 255, 255, 0.35)",
  strokeWidth = 1,
  radius = 22,
} = {}) {
  return createCanvasBaseElement({
    id,
    type: CANVAS_ELEMENT_TYPES.RECT,
    name: "Tvar",
    x,
    y,
    w,
    h,
    props: {
      fill: String(fill || "rgba(59, 130, 246, 0.25)"),
      stroke: String(stroke || "rgba(255, 255, 255, 0.35)"),
      strokeWidth: normalizeCanvasNumber(strokeWidth, 1, 0, 80),
      radius: normalizeCanvasNumber(radius, 22, 0, 500),
    },
  });
}

export function createCanvasCircleElement({
  id,
  x = 160,
  y = 160,
  size = 220,
  fill = "rgba(168, 85, 247, 0.24)",
  stroke = "rgba(255, 255, 255, 0.35)",
  strokeWidth = 1,
} = {}) {
  const s = normalizeCanvasNumber(size, 220, 10, 99999);
  return createCanvasBaseElement({
    id,
    type: CANVAS_ELEMENT_TYPES.CIRCLE,
    name: "Kruh",
    x,
    y,
    w: s,
    h: s,
    props: {
      fill: String(fill || "rgba(168, 85, 247, 0.24)"),
      stroke: String(stroke || "rgba(255, 255, 255, 0.35)"),
      strokeWidth: normalizeCanvasNumber(strokeWidth, 1, 0, 80),
    },
  });
}

export function createCanvasImageElement({
  id,
  x = 160,
  y = 160,
  w = CANVAS_DEFAULTS.imageW,
  h = CANVAS_DEFAULTS.imageH,
  src = "",
  alt = "Image",
  fit = "cover",
  radius = 18,
  assetId = "",
  fileName = "",
} = {}) {
  return createCanvasBaseElement({
    id,
    type: CANVAS_ELEMENT_TYPES.IMAGE,
    name: fileName || "Obrázek",
    x,
    y,
    w,
    h,
    props: {
      src: String(src || ""),
      alt: String(alt || "Image"),
      fit: ["cover", "contain", "fill"].includes(String(fit)) ? String(fit) : "cover",
      radius: normalizeCanvasNumber(radius, 18, 0, 500),
      assetId: String(assetId || ""),
      fileName: String(fileName || ""),
    },
  });
}

export function createCanvasLineElement({
  id,
  x = 120,
  y = 120,
  w = 320,
  h = 2,
  stroke = "#ffffff",
  strokeWidth = 3,
  lineCap = "round",
} = {}) {
  return createCanvasBaseElement({
    id,
    type: CANVAS_ELEMENT_TYPES.LINE,
    name: "Čára",
    x,
    y,
    w,
    h,
    props: {
      stroke: String(stroke || "#ffffff"),
      strokeWidth: normalizeCanvasNumber(strokeWidth, 3, 1, 80),
      lineCap: String(lineCap || "round"),
    },
  });
}

export function cloneCanvasElement(element, { id, offset = 24 } = {}) {
  const source = element && typeof element === "object" ? element : {};
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = normalizeCanvasId(id, "copy");
  copy.x = normalizeCanvasNumber(copy.x, 0) + offset;
  copy.y = normalizeCanvasNumber(copy.y, 0) + offset;
  copy.meta = {
    ...(copy.meta || {}),
    clonedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return copy;
}

export function normalizeCanvasElement(element) {
  const el = element && typeof element === "object" ? element : {};
  return createCanvasBaseElement({
    ...el,
    props: el.props || {},
    meta: el.meta || {},
  });
}

export function createCanvasElementByType(type, payload = {}) {
  const t = String(type || "").toLowerCase();

  if (t === CANVAS_ELEMENT_TYPES.TEXT) return createCanvasTextElement(payload);
  if (t === CANVAS_ELEMENT_TYPES.IMAGE) return createCanvasImageElement(payload);
  if (t === CANVAS_ELEMENT_TYPES.CIRCLE) return createCanvasCircleElement(payload);
  if (t === CANVAS_ELEMENT_TYPES.LINE) return createCanvasLineElement(payload);

  return createCanvasRectElement(payload);
}
