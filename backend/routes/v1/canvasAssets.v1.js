import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { requireAuth } from "../../middleware/authMiddleware.js"; // adjust if path differs

import {
  createAsset,
  listAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
} from "../../controllers/canvasAssetsController.js";

const router = express.Router();

const uploadDir = path.resolve(process.cwd(), "uploads", "canvas");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: function (_req, _file, cb) { cb(null, uploadDir); },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname || "").slice(0, 10) || "";
    const base = Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
    cb(null, base + ext);
  },
});

function fileFilter(_req, file, cb) {
  // TM_CANVAS_ASSETS_ALLOWED_TYPES_V2
  const mime = String(file?.mimetype || "").toLowerCase();
  const name = String(file?.originalname || "").toLowerCase();

  const ok =
    mime.startsWith("image/") ||
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    mime === "application/pdf" ||
    mime === "application/zip" ||
    mime === "application/x-zip-compressed" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
    name.endsWith(".pdf") ||
    name.endsWith(".zip") ||
    name.endsWith(".docx") ||
    name.endsWith(".xlsx") ||
    name.endsWith(".pptx");

  if (!ok) return cb(new Error("UNSUPPORTED_FILE_TYPE"), false);
  cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});
/* TM_CANVAS_ASSETS_MULTER_ERRORS_V1 */
function multerErrorHandler(err, req, res, next) {
  try {
    // Multer file size exceeded
    if (err && err.name === "MulterError") {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          ok: false,
          error: {
            code: "PAYLOAD_TOO_LARGE",
            message: "Soubor je příliš velký.",
            details: { limit: "50MB", multerCode: err.code },
          },
          meta: { requestId: req.headers["x-request-id"] || null },
        });
      }
      return res.status(400).json({
        ok: false,
        error: {
          code: "UPLOAD_FAILED",
          message: "Upload selhal.",
          details: { multerCode: err.code },
        },
        meta: { requestId: req.headers["x-request-id"] || null },
      });
    }

    // fileFilter throws plain Error("UNSUPPORTED_FILE_TYPE")
    if (err && (err.message === "UNSUPPORTED_FILE_TYPE" || err.code === "UNSUPPORTED_FILE_TYPE")) {
      return res.status(415).json({
        ok: false,
        error: {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Nepodporovaný typ souboru.",
        },
        meta: { requestId: req.headers["x-request-id"] || null },
      });
    }
  } catch (_) {}
  return next(err);
}
/* /TM_CANVAS_ASSETS_MULTER_ERRORS_V1 */


router.get("/", requireAuth, listAssets);
router.get("/:id", requireAuth, getAssetById);
router.post("/", requireAuth, (req,res,next)=>upload.single("file")(req,res,(err)=>err?multerErrorHandler(err,req,res,next):next()), createAsset);
router.patch("/:id", requireAuth, express.json({ limit: "512kb" }), updateAsset);
router.delete("/:id", requireAuth, deleteAsset);

export default router;
