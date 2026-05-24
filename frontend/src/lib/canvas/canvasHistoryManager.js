/**
 * TM_CANVAS_HISTORY_MANAGER_FULL_V1
 * Pure undo/redo snapshot engine for Canvas Editor.
 * No Vue dependency. No API dependency.
 */

export const CANVAS_HISTORY_DEFAULTS = Object.freeze({
  limit: 80,
});

export function deepCloneCanvasState(value) {
  try {
    return JSON.parse(JSON.stringify(value ?? null));
  } catch (_e) {
    return null;
  }
}

export function createCanvasSnapshot({
  title = "",
  meta = {},
  doc = {},
  pages = [],
  activePageId = "",
  selectedId = "",
  zoom = 1,
  pan = { x: 0, y: 0 },
} = {}) {
  return {
    title: String(title || ""),
    meta: deepCloneCanvasState(meta) || {},
    doc: deepCloneCanvasState(doc) || {},
    pages: Array.isArray(pages) ? deepCloneCanvasState(pages) || [] : [],
    activePageId: String(activePageId || ""),
    selectedId: String(selectedId || ""),
    zoom: Number.isFinite(Number(zoom)) ? Number(zoom) : 1,
    pan: {
      x: Number(pan?.x || 0),
      y: Number(pan?.y || 0),
    },
    capturedAt: new Date().toISOString(),
  };
}

export function createCanvasHistoryManager({ limit = CANVAS_HISTORY_DEFAULTS.limit } = {}) {
  let undoStack = [];
  let redoStack = [];
  let max = Math.max(5, Math.min(Number(limit || CANVAS_HISTORY_DEFAULTS.limit), 500));

  function trim() {
    if (undoStack.length > max) {
      undoStack = undoStack.slice(undoStack.length - max);
    }
    if (redoStack.length > max) {
      redoStack = redoStack.slice(redoStack.length - max);
    }
  }

  return {
    get limit() {
      return max;
    },

    setLimit(nextLimit) {
      max = Math.max(5, Math.min(Number(nextLimit || CANVAS_HISTORY_DEFAULTS.limit), 500));
      trim();
    },

    push(snapshot) {
      const clean = deepCloneCanvasState(snapshot);
      if (!clean) return false;
      undoStack.push(clean);
      redoStack = [];
      trim();
      return true;
    },

    undo(currentSnapshot) {
      if (!undoStack.length) {
        return { snapshot: null, canUndo: false, canRedo: redoStack.length > 0 };
      }

      const current = deepCloneCanvasState(currentSnapshot);
      if (current) redoStack.push(current);

      const previous = undoStack.pop() || null;
      trim();

      return {
        snapshot: previous,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
      };
    },

    redo(currentSnapshot) {
      if (!redoStack.length) {
        return { snapshot: null, canUndo: undoStack.length > 0, canRedo: false };
      }

      const current = deepCloneCanvasState(currentSnapshot);
      if (current) undoStack.push(current);

      const next = redoStack.pop() || null;
      trim();

      return {
        snapshot: next,
        canUndo: undoStack.length > 0,
        canRedo: redoStack.length > 0,
      };
    },

    clear() {
      undoStack = [];
      redoStack = [];
    },

    clearRedo() {
      redoStack = [];
    },

    canUndo() {
      return undoStack.length > 0;
    },

    canRedo() {
      return redoStack.length > 0;
    },

    size() {
      return {
        undo: undoStack.length,
        redo: redoStack.length,
        limit: max,
      };
    },

    exportState() {
      return {
        undoStack: deepCloneCanvasState(undoStack) || [],
        redoStack: deepCloneCanvasState(redoStack) || [],
        limit: max,
      };
    },

    importState(state = {}) {
      undoStack = Array.isArray(state.undoStack)
        ? deepCloneCanvasState(state.undoStack) || []
        : [];
      redoStack = Array.isArray(state.redoStack)
        ? deepCloneCanvasState(state.redoStack) || []
        : [];
      if (state.limit) this.setLimit(state.limit);
      trim();
    },
  };
}
