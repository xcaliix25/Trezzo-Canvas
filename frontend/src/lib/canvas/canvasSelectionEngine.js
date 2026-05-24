/**
 * TM_CANVAS_SELECTION_ENGINE_FULL_V1
 * Pure selection engine for Canva-like Canvas Editor.
 * No Vue dependency. No API dependency.
 */

export const CANVAS_SELECTION_MODES = Object.freeze({
  SINGLE: "single",
  MULTI: "multi",
  RANGE: "range",
});

export function normalizeCanvasSelectionId(id = "") {
  return String(id || "").trim();
}

export function normalizeCanvasSelection(selection = {}, pageId = "page_1") {
  const raw = selection && typeof selection === "object" ? selection : {};
  const ids = Array.isArray(raw.elementIds)
    ? raw.elementIds.map(normalizeCanvasSelectionId).filter(Boolean)
    : [];

  return {
    pageId: String(raw.pageId || pageId || "page_1"),
    elementIds: Array.from(new Set(ids)),
    primaryId: normalizeCanvasSelectionId(raw.primaryId || ids[ids.length - 1] || ""),
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptyCanvasSelection(pageId = "page_1") {
  return normalizeCanvasSelection({ pageId, elementIds: [], primaryId: "" }, pageId);
}

export function isCanvasElementSelected(selection = {}, elementId = "") {
  const id = normalizeCanvasSelectionId(elementId);
  if (!id) return false;
  return normalizeCanvasSelection(selection).elementIds.includes(id);
}

export function selectSingleCanvasElement(selection = {}, elementId = "", pageId = "") {
  const id = normalizeCanvasSelectionId(elementId);
  const current = normalizeCanvasSelection(selection, pageId);

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: id ? [id] : [],
      primaryId: id,
    },
    pageId || current.pageId,
  );
}

export function toggleCanvasElementSelection(selection = {}, elementId = "", pageId = "") {
  const id = normalizeCanvasSelectionId(elementId);
  const current = normalizeCanvasSelection(selection, pageId);
  if (!id) return current;

  const exists = current.elementIds.includes(id);
  const nextIds = exists
    ? current.elementIds.filter((x) => x !== id)
    : current.elementIds.concat(id);

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: nextIds,
      primaryId: exists ? nextIds[nextIds.length - 1] || "" : id,
    },
    pageId || current.pageId,
  );
}

export function addCanvasElementsToSelection(selection = {}, elementIds = [], pageId = "") {
  const current = normalizeCanvasSelection(selection, pageId);
  const ids = (Array.isArray(elementIds) ? elementIds : [elementIds])
    .map(normalizeCanvasSelectionId)
    .filter(Boolean);

  const nextIds = Array.from(new Set(current.elementIds.concat(ids)));

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: nextIds,
      primaryId: ids[ids.length - 1] || current.primaryId || "",
    },
    pageId || current.pageId,
  );
}

export function removeCanvasElementsFromSelection(selection = {}, elementIds = [], pageId = "") {
  const current = normalizeCanvasSelection(selection, pageId);
  const ids = new Set(
    (Array.isArray(elementIds) ? elementIds : [elementIds])
      .map(normalizeCanvasSelectionId)
      .filter(Boolean),
  );

  const nextIds = current.elementIds.filter((id) => !ids.has(id));

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: nextIds,
      primaryId: nextIds.includes(current.primaryId) ? current.primaryId : nextIds[nextIds.length - 1] || "",
    },
    pageId || current.pageId,
  );
}

export function clearCanvasSelection(selection = {}, pageId = "") {
  const current = normalizeCanvasSelection(selection, pageId);

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: [],
      primaryId: "",
    },
    pageId || current.pageId,
  );
}

export function getPrimarySelectedCanvasElement(elements = [], selection = {}) {
  const current = normalizeCanvasSelection(selection);
  const list = Array.isArray(elements) ? elements : [];
  const primaryId = current.primaryId || current.elementIds[current.elementIds.length - 1] || "";

  if (!primaryId) return null;
  return list.find((el) => String(el?.id || "") === String(primaryId)) || null;
}

export function getSelectedCanvasElements(elements = [], selection = {}) {
  const current = normalizeCanvasSelection(selection);
  const ids = new Set(current.elementIds);
  if (!ids.size) return [];

  return (Array.isArray(elements) ? elements : []).filter((el) =>
    ids.has(String(el?.id || "")),
  );
}

export function pruneCanvasSelection(selection = {}, elements = [], pageId = "") {
  const current = normalizeCanvasSelection(selection, pageId);
  const available = new Set(
    (Array.isArray(elements) ? elements : [])
      .map((el) => String(el?.id || ""))
      .filter(Boolean),
  );

  const nextIds = current.elementIds.filter((id) => available.has(id));

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: nextIds,
      primaryId: nextIds.includes(current.primaryId) ? current.primaryId : nextIds[nextIds.length - 1] || "",
    },
    pageId || current.pageId,
  );
}

export function selectCanvasRange(elements = [], selection = {}, targetId = "", pageId = "") {
  const list = Array.isArray(elements) ? elements : [];
  const current = normalizeCanvasSelection(selection, pageId);
  const target = normalizeCanvasSelectionId(targetId);
  if (!target) return current;

  const anchor = current.primaryId || current.elementIds[0] || target;
  const a = list.findIndex((el) => String(el?.id || "") === String(anchor));
  const b = list.findIndex((el) => String(el?.id || "") === String(target));

  if (a < 0 || b < 0) {
    return selectSingleCanvasElement(current, target, pageId || current.pageId);
  }

  const from = Math.min(a, b);
  const to = Math.max(a, b);
  const ids = list.slice(from, to + 1).map((el) => String(el?.id || "")).filter(Boolean);

  return normalizeCanvasSelection(
    {
      pageId: pageId || current.pageId,
      elementIds: ids,
      primaryId: target,
    },
    pageId || current.pageId,
  );
}

export function reduceCanvasSelectionClick({
  elements = [],
  selection = {},
  elementId = "",
  pageId = "page_1",
  shiftKey = false,
  metaKey = false,
  ctrlKey = false,
  multiSelect = false,
} = {}) {
  const current = normalizeCanvasSelection(selection, pageId);
  const id = normalizeCanvasSelectionId(elementId);

  if (!id) return clearCanvasSelection(current, pageId);

  if (shiftKey) {
    return selectCanvasRange(elements, current, id, pageId);
  }

  if (metaKey || ctrlKey || multiSelect) {
    return toggleCanvasElementSelection(current, id, pageId);
  }

  return selectSingleCanvasElement(current, id, pageId);
}
