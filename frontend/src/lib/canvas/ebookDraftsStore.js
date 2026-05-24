/**
 * TM_EBOOK_DRAFTS_STORE_V1
 * Lokální storage helper pro rozpracované knihy a kapitoly.
 * Zatím pouze store/helper vrstva – napojení do editoru přijde v dalším kroku.
 */

export const EBOOK_DRAFTS_STORAGE_KEY = "trezzo:ebook:drafts:v1";

function nowIso() {
  return new Date().toISOString();
}

function safeJsonParse(raw, fallback) {
  try {
    return JSON.parse(raw);
  } catch (_err) {
    return fallback;
  }
}

function hasWindow() {
  return typeof window !== "undefined" && !!window.localStorage;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeTextValue(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function isDefaultDraftTitle(value) {
  const v = normalizeTextValue(value);
  return !v || v === "bez názvu";
}

function isDefaultDraftAuthor(value) {
  const v = normalizeTextValue(value);
  return !v || v === "tvoje jméno" || v === "trezzo creator";
}

function isDefaultDraftSubtitle(value) {
  return !normalizeTextValue(value);
}

function isDefaultChecklistItems(items = []) {
  const joined = (Array.isArray(items) ? items : [])
    .map((x) => normalizeTextValue(x))
    .filter(Boolean)
    .join("|");

  return (
    !joined ||
    joined === "první bod|druhý bod|třetí bod"
  );
}

function isMeaningfulDraftPage(page = {}) {
  const kind = String(page?.kind || "").trim().toLowerCase();
  const title = normalizeTextValue(page?.title || "");
  const text = normalizeTextValue(page?.text || "");
  const lead = normalizeTextValue(page?.lead || "");
  const badge = normalizeTextValue(page?.badge || "");
  const price = normalizeTextValue(page?.price || "");
  const oldPrice = normalizeTextValue(page?.oldPrice || "");
  const ctaText = normalizeTextValue(page?.ctaText || "");
  const ctaSubtext = normalizeTextValue(page?.ctaSubtext || "");
  const role = normalizeTextValue(page?.role || "");
  const note = normalizeTextValue(page?.note || "");
  const leftTitle = normalizeTextValue(page?.leftTitle || "");
  const rightTitle = normalizeTextValue(page?.rightTitle || "");
  const eyebrow = normalizeTextValue(page?.eyebrow || "");

  if (kind === "chapter") {
    if (title && title !== "nová kapitola") return true;
    if (
      text &&
      text !== "sem napiš úvod kapitoly, hlavní myšlenku a shrnutí."
    ) {
      return true;
    }
    return false;
  }

  if (kind === "text") {
    if (title && title !== "textová strana") return true;
    if (
      text &&
      text !==
        "sem napiš obsah stránky. může to být delší odstavec, poznámka nebo konkrétní postup."
    ) {
      return true;
    }
    return false;
  }

  if (kind === "checklist") {
    if (title && title !== "checklist") return true;
    return !isDefaultChecklistItems(page?.items || []);
  }

  if (kind === "cover") {
    return (
      !!normalizeTextValue(page?.title || "") &&
      normalizeTextValue(page?.title || "") !== "obálka"
    );
  }

  return !!(
    title ||
    text ||
    lead ||
    badge ||
    price ||
    oldPrice ||
    ctaText ||
    ctaSubtext ||
    role ||
    note ||
    leftTitle ||
    rightTitle ||
    eyebrow
  );
}

function isMeaningfulDraftRecord(item = {}) {
  const projectId = String(item?.projectId || "").trim();
  if (projectId) return true;

  if (!isDefaultDraftTitle(item?.title || "")) return true;
  if (!isDefaultDraftSubtitle(item?.subtitle || "")) return true;
  if (!isDefaultDraftAuthor(item?.author || "")) return true;

  const pages = Array.isArray(item?.pages) ? item.pages : [];
  if (pages.some((page) => isMeaningfulDraftPage(page))) return true;

  return false;
}

function getRuntimeAppUser() {
  try {
    if (typeof window === "undefined") return null;
    const app = window.__TREZZO_APP__ || null;
    return app?.currentUser || app?.auth?.currentUser || null;
  } catch (_err) {
    return null;
  }
}

function getCurrentDraftOwnerId() {
  const user = getRuntimeAppUser();
  const raw = String(user?._id || user?.id || user?.userId || "").trim();
  return raw || "";
}

export function normalizeEbookDraftRecord(input = {}) {
  const safeProjectId = String(
    input.projectId || input.serverId || input.bookId || input.productId || "",
  ).trim();

  const draftId = String(
    input.draftId ||
      input.id ||
      safeProjectId ||
      `ebook_draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  );

  const book = input.book && typeof input.book === "object" ? clone(input.book) : {};
  const pages = Array.isArray(input.pages) ? clone(input.pages) : [];
  const title = String(input.title || book.title || "Bez názvu");
  const subtitle = String(input.subtitle || book.subtitle || "");
  const author = String(input.author || book.author || "");
  const coverImage = String(input.coverImage || book.coverImage || "");
  const coverBadge = String(input.coverBadge || book.coverBadge || "E-book");
  const coverLayout = String(input.coverLayout || book.coverLayout || "classic");

  const chapterCount = pages.filter((p) => String(p?.kind || "") === "chapter").length;

  const wordCount = pages.reduce((sum, page) => {
    const parts = [
      page?.title,
      page?.text,
      page?.lead,
      page?.badge,
      page?.price,
      page?.oldPrice,
      page?.ctaText,
      page?.ctaSubtext,
      page?.role,
      page?.note,
      page?.leftTitle,
      page?.rightTitle,
      page?.eyebrow,
    ]
      .filter(Boolean)
      .map((x) => String(x));

    const itemText = Array.isArray(page?.items)
      ? page.items.map((x) => String(x || "")).join(" ")
      : "";

    const combined = `${parts.join(" ")} ${itemText}`.trim();
    if (!combined) return sum;

    return sum + combined.split(/\s+/).filter(Boolean).length;
  }, 0);

  return {
    draftId,
    projectId: safeProjectId,
    ownerId: String(input.ownerId || input.userId || input.createdBy || getCurrentDraftOwnerId() || ""),
    status: "draft",
    title,
    subtitle,
    author,
    coverImage,
    coverBadge,
    coverLayout,
    chapterCount,
    wordCount,
    pageCount: pages.length,
    book,
    pages,
    activePageId: String(input.activePageId || ""),
    source: String(input.source || "ebook-editor"),
    createdAt: String(input.createdAt || nowIso()),
    updatedAt: String(input.updatedAt || nowIso()),
    savedAt: String(input.savedAt || nowIso()),
  };
}

export function createEbookDraftRecord(payload = {}) {
  return normalizeEbookDraftRecord(payload);
}

export function readAllEbookDraftRecords() {
  if (!hasWindow()) return [];

  const raw = window.localStorage.getItem(EBOOK_DRAFTS_STORAGE_KEY);
  const parsed = safeJsonParse(raw || "[]", []);

  if (!Array.isArray(parsed)) return [];

  const currentOwnerId = getCurrentDraftOwnerId();

  return parsed
    .map((item) => normalizeEbookDraftRecord(item))
    .filter((item) => {
      const ownerId = String(item?.ownerId || "").trim();
      if (currentOwnerId) return ownerId === currentOwnerId;
      return !ownerId;
    })
    .sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
}

export function writeAllEbookDraftRecords(records = []) {
  if (!hasWindow()) return false;

  const normalized = Array.isArray(records)
    ? records.map((item) => normalizeEbookDraftRecord(item))
    : [];

  window.localStorage.setItem(
    EBOOK_DRAFTS_STORAGE_KEY,
    JSON.stringify(normalized),
  );

  return true;
}

export function saveEbookDraftRecord(payload = {}) {
  const next = normalizeEbookDraftRecord({
    ...payload,
    updatedAt: nowIso(),
    savedAt: nowIso(),
  });

  const current = readAllEbookDraftRecords();
  const filtered = current.filter(
    (item) => String(item?.draftId || "") !== String(next.draftId || ""),
  );

  filtered.unshift(next);
  writeAllEbookDraftRecords(filtered);

  return next;
}

export function loadEbookDraftRecord(draftId) {
  const all = readAllEbookDraftRecords();
  return (
    all.find((item) => String(item?.draftId || "") === String(draftId || "")) || null
  );
}

export function removeEbookDraftRecord(draftId) {
  const all = readAllEbookDraftRecords();
  const next = all.filter(
    (item) => String(item?.draftId || "") !== String(draftId || ""),
  );
  writeAllEbookDraftRecords(next);
  return next.length !== all.length;
}

export function clearAllEbookDraftRecords() {
  if (!hasWindow()) return false;
  window.localStorage.removeItem(EBOOK_DRAFTS_STORAGE_KEY);
  return true;
}

export function readEbookDraftRecordsByProject(projectId = "") {
  const safeProjectId = String(projectId || "").trim();
  const all = readAllEbookDraftRecords();

  if (!safeProjectId) {
    return all.filter((item) => !String(item?.projectId || "").trim());
  }

  return all.filter(
    (item) => String(item?.projectId || "").trim() === safeProjectId,
  );
}

export function getLatestEbookDraftRecord(projectId = "") {
  const safeProjectId = String(projectId || "").trim();

  if (!safeProjectId) {
    const all = readAllEbookDraftRecords();
    return all[0] || null;
  }

  const scoped = readEbookDraftRecordsByProject(safeProjectId);
  return scoped[0] || null;
}

export function buildEbookDraftListItems(projectId = "") {
  const safeProjectId = String(projectId || "").trim();
  const items = safeProjectId
    ? readEbookDraftRecordsByProject(safeProjectId)
    : readAllEbookDraftRecords();

  return items
    .filter((item) => isMeaningfulDraftRecord(item))
    .map((item) => ({
      draftId: item.draftId,
      projectId: String(item.projectId || ""),
      title: item.title,
      subtitle: item.subtitle,
      author: item.author,
      status: item.status,
      coverBadge: item.coverBadge,
      coverLayout: item.coverLayout,
      chapterCount: Number(item.chapterCount || 0),
      pageCount: Number(item.pageCount || 0),
      wordCount: Number(item.wordCount || 0),
      updatedAt: item.updatedAt,
      savedAt: item.savedAt,
    }));
}
