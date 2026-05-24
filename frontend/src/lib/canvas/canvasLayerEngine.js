/**
 * TM_CANVAS_LAYER_ENGINE_FULL_V1
 * Pure layer/order/visibility/selection engine for Canvas Editor.
 * No Vue dependency. No API dependency.
 */

export function cloneCanvasLayers(value, fallback = []) {
  try {
    return JSON.parse(JSON.stringify(value ?? fallback));
  } catch (_e) {
    return fallback;
  }
}

export function normalizeLayerId(id) {
  return String(id || "").trim();
}

export function getCanvasLayerLabel(element = {}, index = 0) {
  const name = String(element.name || "").trim();
  if (name) return name;

  const type = String(element.type || "").toLowerCase();
  const props = element.props && typeof element.props === "object" ? element.props : {};

  if (type === "text") {
    const text = String(props.text || "").trim();
    return text ? text.slice(0, 42) : `Text ${index + 1}`;
  }

  if (type === "image") return String(props.fileName || props.alt || "").trim() || `Obrázek ${index + 1}`;
  if (type === "rect") return `Tvar ${index + 1}`;
  if (type === "circle") return `Kruh ${index + 1}`;
  if (type === "line") return `Čára ${index + 1}`;

  return `Vrstva ${index + 1}`;
}

export function createCanvasLayerList(elements = []) {
  const list = Array.isArray(elements) ? elements : [];

  return list
    .map((element, index) => ({
      id: normalizeLayerId(element?.id),
      type: String(element?.type || "element"),
      label: getCanvasLayerLabel(element, index),
      orderIndex: index,
      locked: Boolean(element?.locked),
      hidden: Boolean(element?.hidden),
      opacity: Number.isFinite(Number(element?.opacity)) ? Number(element.opacity) : 1,
    }))
    .filter((layer) => layer.id)
    .reverse();
}

export function selectCanvasLayer(currentSelection = {}, layerId = "", pageId = "") {
  const id = normalizeLayerId(layerId);
  return {
    pageId: String(pageId || currentSelection?.pageId || "page_1"),
    elementIds: id ? [id] : [],
  };
}

export function clearCanvasSelection(currentSelection = {}, pageId = "") {
  return {
    pageId: String(pageId || currentSelection?.pageId || "page_1"),
    elementIds: [],
  };
}

export function getSelectedCanvasElements(elements = [], selection = {}) {
  const ids = new Set(
    Array.isArray(selection?.elementIds)
      ? selection.elementIds.map((x) => String(x)).filter(Boolean)
      : [],
  );

  if (!ids.size) return [];
  return (Array.isArray(elements) ? elements : []).filter((el) => ids.has(String(el?.id || "")));
}

export function findCanvasElementIndex(elements = [], elementId = "") {
  const id = normalizeLayerId(elementId);
  if (!id) return -1;
  return (Array.isArray(elements) ? elements : []).findIndex((el) => String(el?.id || "") === id);
}

export function moveCanvasLayerUp(elements = [], elementId = "") {
  const next = cloneCanvasLayers(elements, []);
  const index = findCanvasElementIndex(next, elementId);

  if (index < 0 || index >= next.length - 1) return next;

  const tmp = next[index];
  next[index] = next[index + 1];
  next[index + 1] = tmp;

  return next;
}

export function moveCanvasLayerDown(elements = [], elementId = "") {
  const next = cloneCanvasLayers(elements, []);
  const index = findCanvasElementIndex(next, elementId);

  if (index <= 0) return next;

  const tmp = next[index];
  next[index] = next[index - 1];
  next[index - 1] = tmp;

  return next;
}

export function bringCanvasLayerToFront(elements = [], elementId = "") {
  const id = normalizeLayerId(elementId);
  const next = cloneCanvasLayers(elements, []);
  const index = findCanvasElementIndex(next, id);

  if (index < 0 || index === next.length - 1) return next;

  const [item] = next.splice(index, 1);
  next.push(item);

  return next;
}

export function sendCanvasLayerToBack(elements = [], elementId = "") {
  const id = normalizeLayerId(elementId);
  const next = cloneCanvasLayers(elements, []);
  const index = findCanvasElementIndex(next, id);

  if (index <= 0) return next;

  const [item] = next.splice(index, 1);
  next.unshift(item);

  return next;
}

export function removeCanvasLayers(elements = [], elementIds = []) {
  const ids = new Set((Array.isArray(elementIds) ? elementIds : [elementIds]).map(String).filter(Boolean));
  if (!ids.size) return cloneCanvasLayers(elements, []);
  return (Array.isArray(elements) ? elements : []).filter((el) => !ids.has(String(el?.id || "")));
}

export function patchCanvasLayer(elements = [], elementId = "", patch = {}) {
  const id = normalizeLayerId(elementId);
  const safePatch = patch && typeof patch === "object" ? patch : {};

  return (Array.isArray(elements) ? elements : []).map((el) => {
    if (String(el?.id || "") !== id) return el;

    return {
      ...el,
      ...safePatch,
      props:
        safePatch.props && typeof safePatch.props === "object"
          ? { ...(el.props || {}), ...safePatch.props }
          : el.props,
      meta: {
        ...(el.meta || {}),
        updatedAt: new Date().toISOString(),
        ...((safePatch.meta && typeof safePatch.meta === "object") ? safePatch.meta : {}),
      },
    };
  });
}

export function renameCanvasLayer(elements = [], elementId = "", name = "") {
  return patchCanvasLayer(elements, elementId, {
    name: String(name || "").trim(),
  });
}

export function setCanvasLayerLocked(elements = [], elementId = "", locked = true) {
  return patchCanvasLayer(elements, elementId, {
    locked: Boolean(locked),
  });
}

export function setCanvasLayerHidden(elements = [], elementId = "", hidden = true) {
  return patchCanvasLayer(elements, elementId, {
    hidden: Boolean(hidden),
  });
}

export function toggleCanvasLayerLocked(elements = [], elementId = "") {
  const list = Array.isArray(elements) ? elements : [];
  const item = list.find((el) => String(el?.id || "") === normalizeLayerId(elementId));
  return setCanvasLayerLocked(list, elementId, !Boolean(item?.locked));
}

export function toggleCanvasLayerHidden(elements = [], elementId = "") {
  const list = Array.isArray(elements) ? elements : [];
  const item = list.find((el) => String(el?.id || "") === normalizeLayerId(elementId));
  return setCanvasLayerHidden(list, elementId, !Boolean(item?.hidden));
}

export function duplicateCanvasLayer(elements = [], elementId = "", cloneFn = null) {
  const next = cloneCanvasLayers(elements, []);
  const index = findCanvasElementIndex(next, elementId);
  if (index < 0) return { elements: next, duplicatedId: "" };

  const source = next[index];
  const copy = typeof cloneFn === "function"
    ? cloneFn(source)
    : {
        ...cloneCanvasLayers(source, {}),
        id: `${String(source.id || "layer")}_copy_${Date.now()}`,
        x: Number(source.x || 0) + 24,
        y: Number(source.y || 0) + 24,
      };

  next.splice(index + 1, 0, copy);

  return {
    elements: next,
    duplicatedId: String(copy?.id || ""),
  };
}
