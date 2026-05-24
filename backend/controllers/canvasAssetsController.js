import crypto from "crypto";

function computeSha256(buf) { return crypto.createHash("sha256").update(buf).digest("hex"); }
import mongoose from "mongoose";
import CanvasAsset from "../models/canvas/CanvasAsset.js";
import { ok, badRequest, unauthorized, serverError } from "../utils/httpEnvelope.js";

import CanvasStorageUsage from "../models/canvas/CanvasStorageUsage.js";
function asObjectId(id) {
  if (!id) return null;
  if (!mongoose.isValidObjectId(String(id))) return null;
  return new mongoose.Types.ObjectId(String(id));
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function safeStr(x, max = 200) {
  return String(x ?? "").trim().slice(0, max);
}

/* TM_CANVAS_ASSETS_CURSOR_V1 */
function encodeCursorFromDoc(doc) {
  try {
    const payload = { createdAt: doc?.createdAt ? new Date(doc.createdAt).toISOString() : null, id: String(doc?._id || "") };
    const json = JSON.stringify(payload);
    return Buffer.from(json, "utf8").toString("base64url");
  } catch (_) {
    return null;
  }
}

function decodeCursor(cursorStr) {
  try {
    if (!cursorStr) return null;
    const raw = Buffer.from(String(cursorStr), "base64url").toString("utf8");
    const obj = JSON.parse(raw);
    const createdAt = obj?.createdAt ? new Date(obj.createdAt) : null;
    const id = obj?.id ? asObjectId(obj.id) : null;
    if (!createdAt || Number.isNaN(createdAt.getTime()) || !id) return null;
    return { createdAt, id };
  } catch (_) {
    return null;
  }
}
/* /TM_CANVAS_ASSETS_CURSOR_V1 */

/* TM_CANVAS_ASSET_QUOTA_V1 */
function mb(n) { return Number(n || 0) * 1024 * 1024; }

function quotaBytesForAccountType(accountType) {
  const t = String(accountType || "").toUpperCase();
  // env overrides (optional)
  const envFree = process.env.TM_CANVAS_ASSET_QUOTA_FREE_MB;
  const envPlus = process.env.TM_CANVAS_ASSET_QUOTA_PLUS_MB;
  const envBiz  = process.env.TM_CANVAS_ASSET_QUOTA_BIZ_MB;
  const envAdmin= process.env.TM_CANVAS_ASSET_QUOTA_ADMIN_MB;

  // defaults (tunable)
  const FREE  = mb(Number(envFree || 200));    // 200 MB
  const PLUS  = mb(Number(envPlus || 2048));   // 2 GB
  const BIZ   = mb(Number(envBiz || 20480));  // 20 GB
  const ADMIN = mb(Number(envAdmin || 51200));  // 50 GB (increase if needed)

  if (t === "PLUS") return PLUS;
  if (t === "BIZ") return BIZ;
  if (t === "ADMIN") return ADMIN;
  return FREE;
}

async function usedBytesForOwner(ownerObjectId) {
  const agg = await CanvasAsset.aggregate([
    { $match: { ownerUserId: ownerObjectId, status: { $ne: "deleted" } } },
    { $group: { _id: "$ownerUserId", used: { $sum: { $ifNull: ["$bytes", 0] } } } },
  ]);
  return Number(agg[0]?.used || 0) || 0;
}

async function unlinkQuiet(filePath) {
  try {
    const fs = await import("fs/promises");
    if (filePath) await fs.unlink(filePath);
  } catch (_) {}
}

  /* TM_CANVAS_ASSET_QUOTA_ATOMIC_V1 */
  async function ensureUsageDoc(userId) {
    if (!userId) return null;
    await CanvasStorageUsage.updateOne(
      { userId },
      { $setOnInsert: { userId, usedBytes: 0 } },
      { upsert: true }
    );
    return true;
  }

  // Atomically reserve bytes if quota allows (returns { ok, usedBytes }).
  async function reserveBytesIfAllowed({ userId, limitBytes, incBytes }) {
    if (!userId) return { ok: false, reason: "NO_USER" };
    if (!limitBytes || limitBytes <= 0) return { ok: true, usedBytes: null }; // unlimited

    const incoming = Number(incBytes || 0) || 0;
    if (incoming <= 0) return { ok: true, usedBytes: null };

    await ensureUsageDoc(userId);

    // Condition: usedBytes + incoming <= limitBytes  => usedBytes <= (limitBytes - incoming)
    const maxBefore = Number(limitBytes) - incoming;

    const row = await CanvasStorageUsage.findOneAndUpdate(
      { userId, usedBytes: { $lte: maxBefore } },
      { $inc: { usedBytes: incoming }},
      { new: true }
    ).lean();

    if (!row) return { ok: false, reason: "QUOTA_EXCEEDED", maxBefore, limitBytes, incoming };
    return { ok: true, usedBytes: Number(row.usedBytes || 0) || 0 };
  }

  async function releaseBytes({ userId, decBytes }) {
    if (!userId) return;
    const n = Number(decBytes || 0) || 0;
    if (n <= 0) return;
    await CanvasStorageUsage.updateOne(
      { userId },
      { $inc: { usedBytes: -n }}
    );
  }
  /* /TM_CANVAS_ASSET_QUOTA_ATOMIC_V1 */
/* /TM_CANVAS_ASSET_QUOTA_V1 */



function normalizeTags(input) {
  if (Array.isArray(input)) {
    return input.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 30);
  }
  const s = String(input || "").trim();
  if (!s) return [];
  // allow JSON array in multipart field: tags="[\"a\",\"b\"]"
  if (s.startsWith("[") && s.endsWith("]")) {
    try {
      const arr = JSON.parse(s);
      if (Array.isArray(arr)) {
        return arr.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 30);
      }
    } catch (_) {}
  }
  return s
    .split(",")
    .map((x) => String(x || "").trim())
    .filter(Boolean)
    .slice(0, 30);
}

function pickUploadedFile(req) {
  // multer can set req.file OR req.files
  if (req.file) return req.file;
  const arr = Array.isArray(req.files) ? req.files : [];
  return arr[0] || null;
}

function localCanvasPathFromKey(key) {
  const k = String(key || "");
  if (!k) return null;
  // storage.key is filename generated by multer (no subdirs)
  return process.cwd() + "/uploads/canvas/" + k;
}

// POST /api/v1/canvas/assets  (multipart)
// fields: file, title?, folderId?, tags?, projectId?, documentId?
export async function createAsset(req, res) {
  const requestId = req.headers["x-request-id"] || null;
    let owner = null;
    let __reservedBytes = 0;
  try {
      owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return unauthorized(res, "Nepřihlášený uživatel.");

    const f = pickUploadedFile(req);
    if (!f) return badRequest(res, "Chybí soubor (multipart field: file).", "FILE_REQUIRED");

    // TM_CANVAS_ASSET_QUOTA_CREATE_ATOMIC_V1
    // Atomic quota reserve (race-safe). Multer already saved the file to disk at this point.
    const accountType = req.user?.accountType || req.user?.type || "FREE";
    const limitBytes = quotaBytesForAccountType(accountType);
    const incoming = Number(f.size || 0) || 0;



    __reservedBytes = incoming;
    const rsv = await reserveBytesIfAllowed({
      userId: owner,
      limitBytes,
      incBytes: incoming,
    });

    if (!rsv.ok) {
      await unlinkQuiet(f.path);
      return res.status(403).json({
        ok: false,
        error: {
          code: "QUOTA_EXCEEDED",
          message: "Překročen limit úložiště pro tvůj účet.",
          details: {
            accountType: String(accountType),
            incomingBytes: incoming,
            limitBytes,
          },
        },
        meta: { requestId },
      });
    }


  // TM_CANVAS_ASSET_DEDUPE_SHA256_V1
  let sha256 = null;
  try {
    const fs = await import("fs/promises");
    const buf = await fs.readFile(f.path);
    sha256 = computeSha256(buf);
  } catch (_) {}

  if (sha256) {
    const existing = await CanvasAsset.findOne({
      ownerUserId: owner,
      sha256,
      bytes: incoming,
      status: "active",
    }).lean();

    
if (existing) {
      // We already reserved quota for this upload -> return it, and delete the newly uploaded duplicate file.
      await unlinkQuiet(f.path);
      await releaseBytes({ userId: owner, decBytes: (__reservedBytes || incoming || 0) });
      __reservedBytes = 0;
      return ok(res, { asset: existing, deduped: true }, requestId);
    }

  }
  // /TM_CANVAS_ASSET_DEDUPE_SHA256_V1

const title = safeStr(req.body?.title || f.originalname || "asset", 200);
    const folderId = safeStr(req.body?.folderId || "root", 80) || "root";
    const tags = normalizeTags(req.body?.tags);

    // optional binding (roadmap step)
    const projectId = asObjectId(req.body?.projectId || null);
    const documentId = asObjectId(req.body?.documentId || null);

    // kind (for now keep image-centric; can extend later)
    const mime = String(f.mimetype || "");
    const kind = mime.startsWith("image/") ? "image" : "other";

    const asset = await CanvasAsset.create({
      ownerUserId: owner,

      
        sha256,
title,
      tags,
      folderId,

      projectId: projectId || null,
      documentId: documentId || null,

      kind,
      filename: String(f.originalname || ""),
      mime,
      bytes: Number(f.size || 0) || 0,

      storage: {
        provider: "local",
        key: String(f.filename || ""),
        url: "/uploads/canvas/" + encodeURIComponent(String(f.filename || "")),
      },

      status: "active",
    });

    return ok(res, { asset }, requestId);
  } catch (err) {
    /* TM_CANVAS_ASSET_QUOTA_RELEASE_ON_FAIL_V1 */
      try {
        // If anything failed after reserve, release reserved bytes (best-effort).
        if (typeof __reservedBytes !== "undefined") {
          await releaseBytes({ userId: owner, decBytes: __reservedBytes });
        }
      } catch (_) {}
      /* /TM_CANVAS_ASSET_QUOTA_RELEASE_ON_FAIL_V1 */
      return serverError(res, err, "Upload assetu selhal.");
    }
}

// GET /api/v1/canvas/assets?query=&tag=&folderId=&limit=&projectId=&documentId=
export async function listAssets(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return unauthorized(res, "Nepřihlášený uživatel.");

    const limit = clamp(Number(req.query?.limit || 30), 1, 100);
    const q = safeStr(req.query?.query || "", 120);
    const tag = safeStr(req.query?.tag || "", 48);
    const folderId = safeStr(req.query?.folderId || "", 80);

    const qProjectId = asObjectId(req.query?.projectId || null);
    const qDocumentId = asObjectId(req.query?.documentId || null);

    const cursorRaw = safeStr(req.query?.cursor || "", 600);
    const cursor = decodeCursor(cursorRaw);

    const find = { ownerUserId: owner, status: { $ne: "deleted" } };
    if (folderId) find.folderId = folderId;
    if (qProjectId) find.projectId = qProjectId;
    if (qDocumentId) find.documentId = qDocumentId;

    // Search
    if (q) {
      // escape regex special chars safely
      const esc = q.replace(/[.*+?^()|[\]\\]/g, "\\$&");
      find.$or = [
        { title: { $regex: esc, $options: "i" } },
        { tags: { $in: [q] } },
      ];
    }
    if (tag) find.tags = { $in: [tag] };

    // Cursor pagination (createdAt desc, _id desc)
    if (cursor) {
      const cursorCond = {
        $or: [
          { createdAt: { $lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
        ],
      };

      if (find.$and) {
        find.$and.push(cursorCond);
      } else {
        if (find.$or) {
          const prevOr = find.$or;
          delete find.$or;
          find.$and = [{ $or: prevOr }, cursorCond];
        } else {
          find.$and = [cursorCond];
        }
      }
    }

    const docs = await CanvasAsset.find(find)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const nextCursor = hasMore && items.length ? encodeCursorFromDoc(items[items.length - 1]) : null;

    return ok(res, { items, meta: { limit, nextCursor } }, requestId);
  } catch (err) {
    return serverError(res, err, "Načtení assetů selhalo.");
  }
}

// PATCH /api/v1/canvas/assets/:id  (allowlist: title/tags/folderId/projectId/documentId)
export async function updateAsset(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
      owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return unauthorized(res, "Nepřihlášený uživatel.");

    const id = asObjectId(req.params?.id || "");
    if (!id) return badRequest(res, "Neplatné id assetu.", "BAD_ID");

    const body = req.body || {};
    const patch = {};

    if (body.title !== undefined) patch.title = safeStr(body.title || "", 200);
    if (body.tags !== undefined) patch.tags = normalizeTags(body.tags);
    if (body.folderId !== undefined) patch.folderId = safeStr(body.folderId || "root", 80) || "root";

    // optional binding updates
    if (body.projectId !== undefined) patch.projectId = asObjectId(body.projectId) || null;
    if (body.documentId !== undefined) patch.documentId = asObjectId(body.documentId) || null;

    if (Object.keys(patch).length === 0) {
      return badRequest(res, "Žádná podporovaná pole k úpravě.", "NO_PATCH");
    }

    const updated = await CanvasAsset.findOneAndUpdate(
      { _id: id, ownerUserId: owner, status: { $ne: "deleted" } },
      { $set: patch },
      { new: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Asset nenalezen." } });
    }

    return ok(res, { asset: updated }, requestId);
  } catch (err) {
    return serverError(res, err, "Update assetu selhal.");
  }
}

// DELETE /api/v1/canvas/assets/:id  (soft delete)
export async function deleteAsset(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return unauthorized(res, "Nepřihlášený uživatel.");

    const id = safeStr(req.params?.id || "", 80);
    if (!id) return badRequest(res, "Chybí id.");

    // fetch asset first so we can unlink + decrement usage even after soft-delete
    const asset = await CanvasAsset.findOne({
      _id: id,
      ownerUserId: owner,
      status: { $ne: "deleted" },
    }).lean();

    if (!asset)
      return res.status(404).json({ ok:false, error:{ code:"NOT_FOUND", message:"Asset nenalezen." }, meta:{ requestId } });

    await CanvasAsset.updateOne(
      { _id: asset._id, ownerUserId: owner, status: { $ne: "deleted" } },
      { $set: { status: "deleted" } }
    );

    // best-effort: remove file from local storage
    try {
      if (asset?.storage?.provider === "local") {
        const key = String(asset?.storage?.key || "");
        if (key) {
          const p = process.cwd() + "/uploads/canvas/" + key;
          await unlinkQuiet(p);
        }
      }
    } catch (_) {}

    // best-effort: decrement usage counter
    try {
      const n = Number(asset?.bytes || 0) || 0;
      if (n > 0) await releaseBytes({ userId: owner, decBytes: n });
    } catch (_) {}

    return ok(res, { deleted: true }, requestId);
  } catch (err) {
    return serverError(res, err, "Smazání assetu selhalo.");
  }
}

// GET /api/v1/canvas/assets/:id
export async function getAssetById(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
      owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner) return unauthorized(res, "Nepřihlášený uživatel.");

    const id = asObjectId(req.params?.id || "");
    if (!id) return badRequest(res, "Neplatné id assetu.", "BAD_ID");

    const asset = await CanvasAsset.findOne({
      _id: id,
      ownerUserId: owner,
      status: { $ne: "deleted" },
    }).lean();

    if (!asset) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "Asset nenalezen." },
        meta: { requestId },
      });
    }

    return ok(res, { asset }, requestId);
  } catch (err) {
    return serverError(res, err, "Načtení assetu selhalo.");
  }
}
