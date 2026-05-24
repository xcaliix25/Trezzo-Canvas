/**
 * Canonical ADMIN templates routes.
 * Mounted at: /api/v1/admin/canvas/templates
 *
 * Source of truth: routes/v1/canvasTemplates.v1.js
 */
import wrapper, { adminCanvasTemplatesV1Router } from "./canvasTemplates.v1.js";

// ✅ prefer explicit admin router export; fallback to wrapper if ever changed
export default adminCanvasTemplatesV1Router || wrapper;
