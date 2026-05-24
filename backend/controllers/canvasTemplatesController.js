import mongoose from "mongoose";
import CanvasProject from "../models/canvas/CanvasProject.js";
import CanvasDocument from "../models/canvas/CanvasDocument.js";
import CanvasDocumentVersion from "../models/canvas/CanvasDocumentVersion.js";
import CanvasTemplate from "../models/canvas/CanvasTemplate.js";
import crypto from "crypto";
import CanvasOpLog from "../models/canvas/CanvasOpLog.js";

/* TM_ADMIN_PROJECT_LOOKUP_V1 */
function isAdminUser(u) {
  const t = String(u?.accountType || u?.plan || u?.role || "").toUpperCase();
  return t === "ADMIN";
}

function asObjectId(id) {
  if (id instanceof mongoose.Types.ObjectId) return id;
  if (!mongoose.Types.ObjectId.isValid(String(id))) return null;
  return new mongoose.Types.ObjectId(String(id));
}

function ok(res, data, requestId) {
  return res
    .status(200)
    .json({ ok: true, data, ...(requestId ? { requestId } : {}) });
}
function fail(res, status, code, message, requestId, details) {
  return res.status(status).json({
    ok: false,
    error: { code, message, ...(details != null ? { details } : {}) },
    ...(requestId ? { requestId } : {}),
  });
}

function pickTitle(x) {
  const t = typeof x === "string" ? x.trim() : "";
  return t ? t.slice(0, 140) : "Untitled template";
}

function uniqTags(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const x of arr) {
    const s = typeof x === "string" ? x.trim() : "";
    if (!s) continue;
    const k = s.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s.slice(0, 40));
    if (out.length >= 30) break;
  }
  return out;
}

// ADMIN: GET /api/v1/admin/canvas/templates
export async function adminListTemplates(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId,
      );

    const limit = Math.max(1, Math.min(100, Number(req.query.limit || 50)));
    const status =
      typeof req.query.status === "string" ? req.query.status : null;

    const q = { ownerUserId: owner };
    if (status && ["draft", "published", "archived"].includes(status))
      q.status = status;

    const items = await CanvasTemplate.find(q)
      .select({ doc: 0 })
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();
    return ok(res, { items }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATES_LIST_FAILED",
      "Načtení templates selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

// PUBLIC: GET /api/v1/public/canvas/templates
export async function publicListTemplates(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const limit = Math.max(1, Math.min(60, Number(req.query.limit || 30)));

    const kind =
      typeof req.query.kind === "string"
        ? req.query.kind.trim().slice(0, 40)
        : null;

    const tag =
      typeof req.query.tag === "string"
        ? req.query.tag.trim().slice(0, 40)
        : null;

    const cursorRaw =
      typeof req.query.cursor === "string" ? req.query.cursor.trim() : null;

    // Cursor = base64(JSON({ updatedAt, _id }))
    let cursor = null;
    if (cursorRaw) {
      try {
        const jsonStr = Buffer.from(cursorRaw, "base64").toString("utf8");
        const obj = JSON.parse(jsonStr);
        const updatedAt = obj?.updatedAt ? new Date(obj.updatedAt) : null;
        const _id = obj?._id ? String(obj._id) : null;
        if (updatedAt && !Number.isNaN(updatedAt.getTime()) && _id) {
          cursor = { updatedAt, _id };
        }
      } catch (_) {
        // ignore bad cursor (treat as first page)
        cursor = null;
      }
    }

    const q = { status: "published" };
    if (kind) q.kind = kind;
    if (tag) q.tags = tag;

    if (cursor) {
      q.$or = [
        { updatedAt: { $lt: cursor.updatedAt } },
        { updatedAt: cursor.updatedAt, _id: { $lt: cursor._id } },
      ];
    }

    const items = await CanvasTemplate.find(q)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit + 1)
      .select({ doc: 0 }) // keep list light
      .lean();

    let nextCursor = null;
    let out = items;

    if (items.length > limit) {
      out = items.slice(0, limit);
      const last = out[out.length - 1];
      if (last?.updatedAt && last?._id) {
        const payload = JSON.stringify({
          updatedAt: new Date(last.updatedAt).toISOString(),
          _id: String(last._id),
        });
        nextCursor = Buffer.from(payload, "utf8").toString("base64");
      }
    }

    return ok(res, { items: out, meta: { nextCursor } }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATES_PUBLIC_LIST_FAILED",
      "Načtení templates selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

// ADMIN: POST /api/v1/admin/canvas/templates
// body: { projectId, version, title?, tags?, priceMinor?, currency? }
export async function adminCreateTemplateFromProject(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId,
      );

    const body = req.body || {};
    const projectId = asObjectId(body.projectId);
    if (!projectId)
      return fail(res, 400, "BAD_PROJECT_ID", "Neplatné projectId.", requestId);

    // version je volitelná: když není poslaná, vezmeme latest verzi projektu (SaaS default)
    let versionRaw = body?.version;
    // TM_ADMIN_TEMPLATE_REQUIRE_VERSION_V1
    // Admin může vytvářet template z cizího projektu – vyžadujeme explicitní version.
    if (isAdminUser(req.user) && (versionRaw == null || versionRaw === "")) {
      return fail(
        res,
        400,
        "BAD_VERSION",
        "Admin create-template vyžaduje explicitní version.",
        requestId,
      );
    }

    if (
      versionRaw == null ||
      versionRaw === "" ||
      Number.isNaN(Number(versionRaw))
    ) {
      const latest = await CanvasDocumentVersion.findOne({
        projectId,
        ownerUserId: owner,
      })
        .sort({ version: -1 })
        .select({ version: 1 })
        .lean();
      versionRaw = latest?.version ?? null;
    }

    const version = Number.parseInt(String(versionRaw ?? ""), 10);
    if (!Number.isFinite(version) || version < 1) {
      return fail(res, 400, "BAD_VERSION", "Neplatná verze.", requestId);
    }

    const project = await CanvasProject.findOne(
      isAdminUser(req.user)
        ? { _id: projectId }
        : { _id: projectId, ownerUserId: req.user?.id || req.user?._id },
    ).lean();

    // TM_ADMIN_TEMPLATE_DOC_OWNER_V1
    const docOwnerId = asObjectId(
      (project &&
        (project.ownerUserId ||
          project.ownerId ||
          project.userId ||
          project.owner)) ||
        owner,
    );
    if (!project)
      return fail(
        res,
        404,
        "PROJECT_NOT_FOUND",
        "Projekt nenalezen.",
        requestId,
      );

    const documentId = asObjectId(project.documentId);
    if (!documentId)
      return fail(
        res,
        409,
        "DOC_POINTER_MISSING",
        "Projekt nemá documentId (backfill).",
        requestId,
      );

    const doc = await CanvasDocument.findOne({
      _id: documentId,
      projectId,
      ownerUserId: docOwnerId,
    }).lean();
    if (!doc)
      return fail(
        res,
        404,
        "DOC_NOT_FOUND",
        "CanvasDocument nenalezen.",
        requestId,
      );

    const ver = await CanvasDocumentVersion.findOne({
      documentId,
      projectId,
      version,
      ownerUserId: docOwnerId,
    }).lean();
    if (!ver)
      return fail(
        res,
        404,
        "VERSION_NOT_FOUND",
        "Verze nenalezena.",
        requestId,
      );

    /* TM_TEMPLATES_USE_SNAPSHOT_V1 */
    const templateDoc =
      ver &&
      ver.snapshot &&
      typeof ver.snapshot === "object" &&
      Object.keys(ver.snapshot || {}).length
        ? ver.snapshot
        : ver?.doc || {};
    const templateMeta = ver?.meta || {};
    const payloadStr = JSON.stringify({ doc: templateDoc, meta: templateMeta });
    const sizeBytes = Buffer.byteLength(payloadStr, "utf8");

    const created = await CanvasTemplate.create({
      ownerUserId: owner,
      status: typeof body.status === "string" ? body.status : "draft",
      title: pickTitle(body.title || project.title || "Untitled template"),
      kind: body.kind || project.kind || "canvas",
      tags: uniqTags(body.tags),

      sourceProjectId: projectId,
      sourceDocumentId: documentId,
      sourceVersion: version,

      doc: templateDoc,
      meta: templateMeta,
      sizeBytes,

      priceMinor: Number(body.priceMinor || 0) || 0,
      currency:
        typeof body.currency === "string"
          ? body.currency.trim().slice(0, 8)
          : "CZK",
    });

    return ok(
      res,
      { item: created.toObject(), templateId: String(created._id) },
      requestId,
    );
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATE_CREATE_FAILED",
      "Vytvoření template selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

/* TM_TEMPLATES_SAAS_ENDPOINTS_V1 */

// ADMIN: GET /api/v1/admin/canvas/templates/:id
export async function adminGetTemplate(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId,
      );

    const id = asObjectId(req.params.id);
    if (!id) return fail(res, 400, "BAD_ID", "Neplatné id.", requestId);

    const item = await CanvasTemplate.findOne({
      _id: id,
      ownerUserId: owner,
    }).lean();
    if (!item)
      return fail(res, 404, "NOT_FOUND", "Template nenalezen.", requestId);

    return ok(res, { item }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATE_ADMIN_GET_FAILED",
      "Načtení template selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

// ADMIN: PATCH /api/v1/admin/canvas/templates/:id
// body: { status?, title?, tags?, priceMinor?, currency?, kind? }
export async function adminUpdateTemplate(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId,
      );

    const id = asObjectId(req.params.id);
    if (!id) return fail(res, 400, "BAD_ID", "Neplatné id.", requestId);

    const body = req.body || {};
    const set = {};
    if (typeof body.status === "string") {
      const st = body.status.trim();
      if (!["draft", "published", "archived"].includes(st)) {
        return fail(res, 400, "BAD_STATUS", "Neplatný status.", requestId);
      }
      set.status = st;
    }
    if (typeof body.title === "string" && body.title.trim())
      set.title = pickTitle(body.title);
    if ("tags" in body) set.tags = uniqTags(body.tags);
    if (typeof body.kind === "string" && body.kind.trim())
      set.kind = body.kind.trim().slice(0, 40);
    if ("priceMinor" in body)
      set.priceMinor = Number(body.priceMinor || 0) || 0;
    if (typeof body.currency === "string" && body.currency.trim())
      set.currency = body.currency.trim().slice(0, 8);

    const updated = await CanvasTemplate.findOneAndUpdate(
      { _id: id, ownerUserId: owner },
      { $set: set },
      { new: true },
    ).lean();

    if (!updated)
      return fail(res, 404, "NOT_FOUND", "Template nenalezen.", requestId);
    return ok(res, { item: updated }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATE_ADMIN_UPDATE_FAILED",
      "Update template selhal.",
      requestId,
      String(err?.message || err),
    );
  }
}

// PUBLIC: GET /api/v1/public/canvas/templates/:id
// query: includeDoc=1 -> include doc, else doc omitted
export async function publicGetTemplate(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const includeDoc =
      String(req.query?.includeDoc || "") === "1" ||
      String(req.query?.includeDoc || "").toLowerCase() === "true";
    const id = asObjectId(req.params.id);
    if (!id) return fail(res, 400, "BAD_ID", "Neplatné id.", requestId);

    // PUBLIC detail: no auth required, only published templates
    const item = await CanvasTemplate.findOne({ _id: id, status: "published" })

      .select(
        includeDoc
          ? {
              doc: 1,
              meta: 1,
              title: 1,
              kind: 1,
              tags: 1,
              priceMinor: 1,
              currency: 1,
              status: 1,
              createdAt: 1,
              updatedAt: 1,
            }
          : {
              doc: 0,
              meta: 1,
              title: 1,
              kind: 1,
              tags: 1,
              priceMinor: 1,
              currency: 1,
              status: 1,
              createdAt: 1,
              updatedAt: 1,
            },
      )
      .lean();

    if (!item)
      return fail(res, 404, "NOT_FOUND", "Template nenalezen.", requestId);

    return ok(res, { item }, requestId);
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATE_PUBLIC_GET_FAILED",
      "Načtení template selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

export async function useTemplate(req, res) {
  const requestId = req.headers["x-request-id"] || null;
  try {
    const owner = asObjectId(req.user?._id || req.user?.id);
    if (!owner)
      return fail(
        res,
        401,
        "AUTH_REQUIRED",
        "Nepřihlášený uživatel.",
        requestId,
      );

    const id = asObjectId(req.params.id);
    if (!id) return fail(res, 400, "BAD_ID", "Neplatné id.", requestId);

    const tpl = await CanvasTemplate.findOne({
      _id: id,
      status: "published",
    }).lean();
    if (!tpl)
      return fail(res, 404, "NOT_FOUND", "Template nenalezen.", requestId);

    const tplDoc = tpl.doc && typeof tpl.doc === "object" ? tpl.doc : {};
    const tplMeta = tpl.meta && typeof tpl.meta === "object" ? tpl.meta : {};

    const fromTemplateId = String(tpl._id);
    const fromTemplateOwner = String(tpl.ownerUserId || "");
    const fromTemplateVersion = Number(tpl.sourceVersion || 0);
    const newTitle = String(tpl.title || "Untitled") + " (copy)";

    const proj = await CanvasProject.create({
      ownerUserId: owner,
      status: "active",
      title: pickTitle(newTitle),
      kind: String(tpl.kind || "canvas").slice(0, 40),
      doc: {}, // legacy - canonical is in versions
      meta: { fromTemplateId, fromTemplateOwner, fromTemplateVersion },
      schemaVersion: 1,
    });

    const docRow = await CanvasDocument.create({
      ownerUserId: owner,
      projectId: proj._id,
      status: "active",
      kind: String(tpl.kind || "canvas").slice(0, 40),
      schemaVersion: 1,
      activeVersion: null,
      activeVersionNumber: 0,
      meta: { fromTemplateId, fromTemplateOwner, fromTemplateVersion },
    });

    const snapStr = JSON.stringify(tplDoc || {});
    const sizeBytes = Buffer.byteLength(
      JSON.stringify({ doc: tplDoc, meta: tplMeta }),
      "utf8",
    );
    const contentHash = crypto
      .createHash("sha256")
      .update(snapStr)
      .digest("hex");

    const v1 = await CanvasDocumentVersion.create({
      ownerUserId: owner,
      documentId: docRow._id,
      projectId: proj._id,
      version: 1,
      schemaVersion: 1,
      snapshot: tplDoc,
      doc: tplDoc, // compat
      meta: tplMeta,
      sizeBytes,
      contentHash,
    });

    await CanvasDocument.updateOne(
      { _id: docRow._id },
      { $set: { activeVersion: v1._id, activeVersionNumber: 1 } },
    );
    await CanvasProject.updateOne(
      { _id: proj._id },
      { $set: { documentId: docRow._id, currentVersion: 1 } },
    );

    // AUDIT: TEMPLATE_USED (best-effort)
    try {
      // CanvasOpLogSchema expects:
      // - t (op type), p (payload), v (version AFTER op), opId (uuid)
      // We keep it best-effort and never block template usage.
      const opId = crypto.randomUUID();
      await CanvasOpLog.create({
        projectId: proj._id,
        ownerUserId: owner,
        v: 1,
        opId,
        t: "TEMPLATE_USED",
        at: new Date(),
        p: { fromTemplateId, fromTemplateOwner, fromTemplateVersion },
      });
    } catch (_) {}

    return ok(
      res,
      {
        projectId: String(proj._id),
        documentId: String(docRow._id),
        version: 1,
        fromTemplateId,
        fromTemplateOwner,
        fromTemplateVersion,
        title: newTitle,
      },
      requestId,
    );
  } catch (err) {
    return fail(
      res,
      500,
      "TEMPLATE_USE_FAILED",
      "Použití template selhalo.",
      requestId,
      String(err?.message || err),
    );
  }
}

/* /TM_TEMPLATES_SAAS_ENDPOINTS_V1 */
