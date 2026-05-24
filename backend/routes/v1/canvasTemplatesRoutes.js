/**
 * Canonical PUBLIC templates routes.
 * Mounted at: /api/v1/public/canvas/templates
 *
 * Source of truth: routes/v1/canvasTemplates.v1.js
 */
import wrapper, { publicCanvasTemplatesV1Router } from "./canvasTemplates.v1.js";

// ✅ prefer explicit public router export; fallback to wrapper if ever changed
export default publicCanvasTemplatesV1Router || wrapper;
