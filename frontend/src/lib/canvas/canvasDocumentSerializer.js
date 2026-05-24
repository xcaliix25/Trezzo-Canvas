/**
 * TM_CANVAS_DOCUMENT_SERIALIZER_FULL_V1
 * Canonical Canvas document serializer / normalizer.
 * Pure JS module. No Vue dependency. No API dependency.
 */

import {
  normalizeCanvasElement,
} from "./canvasElementFactory.js";

export const CANVAS_DOCUMENT_VERSION = "canvas.document.v1";

export function cloneCanvasJson(value, fallback = null) {
  try {
    return JSON.parse(JSON.stringify(value ?? fallback));
  } catch (_e) {
    return fallback;
  }
}

export function normalizeCanvasPage(page = {}, index = 0) {
  const raw = page && typeof page === "object" ? page : {};
  const id = String(raw.id || `page_${index + 1}`);
  const name = String(raw.name || `Page ${index + 1}`);

  const rawElements = Array.isArray(raw.elements)
    ? raw.elements
    : Array.isArray(raw.nodes)
      ? raw.nodes
      : [];

  const elements = rawElements
    .map((el) => normalizeCanvasElement(el))
    .filter((el) => el && el.id && el.type);

  return {
    id,
    name,
    width: Number(raw.width || 1080),
    height: Number(raw.height || 1350),
    background: raw.background && typeof raw.background === "object"
      ? { ...raw.background }
      : { type: "color", value: "#0f172a" },
    elements,
    meta: raw.meta && typeof raw.meta === "object" ? { ...raw.meta } : {},
  };
}

export function normalizeCanvasSelection(selection = {}, pages = []) {
  const raw = selection && typeof selection === "object" ? selection : {};
  const firstPageId = String(pages?.[0]?.id || "page_1");
  const pageId = String(raw.pageId || firstPageId);
  const elementIds = Array.isArray(raw.elementIds)
    ? raw.elementIds.map((x) => String(x)).filter(Boolean)
    : [];

  return {
    pageId,
    elementIds,
  };
}

export function normalizeCanvasDocument(input = {}) {
  const raw = input && typeof input === "object" ? input : {};

  const rawPages = Array.isArray(raw.pages) && raw.pages.length
    ? raw.pages
    : [
        {
          id: "page_1",
          name: "Page 1",
          elements: Array.isArray(raw.elements)
            ? raw.elements
            : Array.isArray(raw.nodes)
              ? raw.nodes
              : [],
        },
      ];

  const pages = rawPages.map(normalizeCanvasPage);

  return {
    version: String(raw.version || CANVAS_DOCUMENT_VERSION),
    title: String(raw.title || "Untitled Canvas"),
    meta: raw.meta && typeof raw.meta === "object" ? { ...raw.meta } : {},
    pages,
    selection: normalizeCanvasSelection(raw.selection, pages),
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
  };
}

export function canvasDocumentToEditorState(input = {}) {
  const doc = normalizeCanvasDocument(input);
  const activePageId = String(doc.selection?.pageId || doc.pages?.[0]?.id || "page_1");

  const activePage =
    doc.pages.find((page) => String(page.id) === activePageId) ||
    doc.pages[0] ||
    normalizeCanvasPage({}, 0);

  const selectedId = String(doc.selection?.elementIds?.[0] || "");

  return {
    title: doc.title,
    meta: cloneCanvasJson(doc.meta, {}),
    pages: doc.pages.map((page) => ({
      id: String(page.id),
      name: String(page.name),
      nodes: cloneCanvasJson(page.elements, []),
      selectedId: String(page.id) === activePageId ? selectedId : "",
      width: Number(page.width || 1080),
      height: Number(page.height || 1350),
      background: cloneCanvasJson(page.background, { type: "color", value: "#0f172a" }),
      meta: cloneCanvasJson(page.meta, {}),
    })),
    activePageId,
    doc: {
      nodes: cloneCanvasJson(activePage.elements, []),
    },
    selectedId,
  };
}

export function editorStateToCanvasDocument({
  title = "Untitled Canvas",
  meta = {},
  pages = [],
  activePageId = "",
  selectedId = "",
  doc = {},
} = {}) {
  const safePages = Array.isArray(pages) && pages.length
    ? pages
    : [
        {
          id: "page_1",
          name: "Page 1",
          nodes: Array.isArray(doc?.nodes) ? doc.nodes : [],
        },
      ];

  const normalizedPages = safePages.map((page, index) =>
    normalizeCanvasPage(
      {
        ...page,
        elements: Array.isArray(page?.elements)
          ? page.elements
          : Array.isArray(page?.nodes)
            ? page.nodes
            : [],
      },
      index,
    ),
  );

  const safeActivePageId = String(activePageId || normalizedPages?.[0]?.id || "page_1");

  return normalizeCanvasDocument({
    version: CANVAS_DOCUMENT_VERSION,
    title,
    meta,
    pages: normalizedPages,
    selection: {
      pageId: safeActivePageId,
      elementIds: selectedId ? [String(selectedId)] : [],
    },
    updatedAt: new Date().toISOString(),
  });
}

export function createEmptyCanvasDocument({ title = "Untitled Canvas" } = {}) {
  return normalizeCanvasDocument({
    title,
    pages: [
      {
        id: "page_1",
        name: "Page 1",
        elements: [],
      },
    ],
    selection: {
      pageId: "page_1",
      elementIds: [],
    },
  });
}
