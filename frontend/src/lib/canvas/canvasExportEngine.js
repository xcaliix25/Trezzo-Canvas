/**
 * TM_CANVAS_EXPORT_ENGINE_FULL_V1
 * Pure export engine for Canva-like Canvas Editor.
 * JSON / HTML / SVG / PNG data export helpers.
 * No Vue dependency. No API dependency.
 */

import {
  editorStateToCanvasDocument,
  normalizeCanvasDocument,
  cloneCanvasJson,
} from "./canvasDocumentSerializer.js";

export const CANVAS_EXPORT_FORMATS = Object.freeze({
  JSON: "json",
  HTML: "html",
  SVG: "svg",
  PNG: "png",
});

export function escapeCanvasExportHtml(value = "") {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function sanitizeCanvasFileName(value = "canvas-export") {
  const raw = String(value || "canvas-export")
    .trim()
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);

  return raw || "canvas-export";
}

export function getCanvasExportDocument(input = {}) {
  if (input?.pages || input?.elements || input?.nodes) {
    return normalizeCanvasDocument(input);
  }

  return editorStateToCanvasDocument({
    title: input.title || "Untitled Canvas",
    meta: input.meta || {},
    pages: input.pages || [],
    activePageId: input.activePageId || "",
    selectedId: input.selectedId || "",
    doc: input.doc || {},
  });
}

export function getCanvasExportPage(document = {}, pageId = "") {
  const doc = normalizeCanvasDocument(document);
  const id = String(pageId || doc.selection?.pageId || "");
  return (
    doc.pages.find((page) => String(page.id) === id) ||
    doc.pages[0] ||
    null
  );
}

export function createCanvasJsonExport(input = {}, options = {}) {
  const doc = getCanvasExportDocument(input);
  const pretty = options.pretty !== false;

  return {
    format: CANVAS_EXPORT_FORMATS.JSON,
    mimeType: "application/json;charset=utf-8",
    fileName: `${sanitizeCanvasFileName(doc.title)}.json`,
    content: JSON.stringify(doc, null, pretty ? 2 : 0),
    document: doc,
  };
}

export function canvasElementToSvg(element = {}) {
  const type = String(element.type || "").toLowerCase();
  const x = Number(element.x || 0);
  const y = Number(element.y || 0);
  const w = Math.max(1, Number(element.w || 1));
  const h = Math.max(1, Number(element.h || 1));
  const opacity = Number.isFinite(Number(element.opacity)) ? Number(element.opacity) : 1;
  const rotation = Number(element.rotation || 0);
  const props = element.props && typeof element.props === "object" ? element.props : {};
  const transform = rotation
    ? ` transform="rotate(${rotation} ${x + w / 2} ${y + h / 2})"`
    : "";
  const common = `opacity="${opacity}"${transform}`;

  if (element.hidden) return "";

  if (type === "text") {
    const fontSize = Number(props.fontSize || 28);
    const fontWeight = Number(props.fontWeight || 800);
    const color = escapeCanvasExportHtml(props.color || "#ffffff");
    const fontFamily = escapeCanvasExportHtml(props.fontFamily || "Inter, Arial, sans-serif");
    const text = escapeCanvasExportHtml(props.text || "Text");
    const lineHeight = Number(props.lineHeight || 1.15);
    const lines = String(props.text || "Text").split(/\n/);

    return `<text x="${x}" y="${y + fontSize}" width="${w}" height="${h}" fill="${color}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" ${common}>${lines
      .map((line, index) => `<tspan x="${x}" dy="${index === 0 ? 0 : fontSize * lineHeight}">${escapeCanvasExportHtml(line)}</tspan>`)
      .join("")}</text>`;
  }

  if (type === "image") {
    const src = escapeCanvasExportHtml(props.src || "");
    const radius = Math.max(0, Number(props.radius || 0));
    if (!src) return "";

    return `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="inset(0 round ${radius}px)" ${common} />`;
  }

  if (type === "circle") {
    const fill = escapeCanvasExportHtml(props.fill || "rgba(255,255,255,0.12)");
    const stroke = escapeCanvasExportHtml(props.stroke || "transparent");
    const strokeWidth = Number(props.strokeWidth || 0);

    return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${common} />`;
  }

  if (type === "line") {
    const stroke = escapeCanvasExportHtml(props.stroke || "#ffffff");
    const strokeWidth = Number(props.strokeWidth || 2);
    const lineCap = escapeCanvasExportHtml(props.lineCap || "round");

    return `<line x1="${x}" y1="${y}" x2="${x + w}" y2="${y + h}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="${lineCap}" ${common} />`;
  }

  const fill = escapeCanvasExportHtml(props.fill || "rgba(255,255,255,0.12)");
  const stroke = escapeCanvasExportHtml(props.stroke || "transparent");
  const strokeWidth = Number(props.strokeWidth || 0);
  const radius = Math.max(0, Number(props.radius || 0));

  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" ry="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${common} />`;
}

export function createCanvasSvgString(input = {}, options = {}) {
  const document = getCanvasExportDocument(input);
  const page = getCanvasExportPage(document, options.pageId);
  const width = Number(page?.width || options.width || 1080);
  const height = Number(page?.height || options.height || 1350);
  const bg = page?.background && typeof page.background === "object"
    ? page.background
    : { type: "color", value: "#0f172a" };
  const bgValue = escapeCanvasExportHtml(bg.value || "#0f172a");
  const elements = Array.isArray(page?.elements) ? page.elements : [];

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeCanvasExportHtml(document.title)}">
  <rect x="0" y="0" width="${width}" height="${height}" fill="${bgValue}" />
  ${elements.map(canvasElementToSvg).join("\n  ")}
</svg>`;
}

export function createCanvasSvgExport(input = {}, options = {}) {
  const doc = getCanvasExportDocument(input);
  const content = createCanvasSvgString(doc, options);

  return {
    format: CANVAS_EXPORT_FORMATS.SVG,
    mimeType: "image/svg+xml;charset=utf-8",
    fileName: `${sanitizeCanvasFileName(doc.title)}.svg`,
    content,
    document: doc,
  };
}

export function createCanvasHtmlExport(input = {}, options = {}) {
  const doc = getCanvasExportDocument(input);
  const svg = createCanvasSvgString(doc, options);
  const title = escapeCanvasExportHtml(doc.title || "Canvas export");

  const content = `<!doctype html>
<html lang="cs">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
  <style>
    html,body{margin:0;min-height:100%;background:#020617;color:#fff;font-family:Inter,system-ui,sans-serif}
    main{min-height:100vh;display:grid;place-items:center;padding:32px;box-sizing:border-box}
    .canvas-export{max-width:100%;border-radius:24px;overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,.45)}
    svg{display:block;max-width:100%;height:auto}
  </style>
</head>
<body>
  <main>
    <section class="canvas-export">
      ${svg}
    </section>
  </main>
</body>
</html>`;

  return {
    format: CANVAS_EXPORT_FORMATS.HTML,
    mimeType: "text/html;charset=utf-8",
    fileName: `${sanitizeCanvasFileName(doc.title)}.html`,
    content,
    document: doc,
  };
}

export function createCanvasBlob(exportResult = {}) {
  if (typeof Blob === "undefined") return null;
  return new Blob([String(exportResult.content || "")], {
    type: exportResult.mimeType || "text/plain;charset=utf-8",
  });
}

export function downloadCanvasExport(exportResult = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return false;

  const blob = createCanvasBlob(exportResult);
  if (!blob) return false;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = exportResult.fileName || "canvas-export.txt";
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.setTimeout(() => window.URL.revokeObjectURL(url), 800);
  return true;
}

export function createCanvasSvgDataUrl(input = {}, options = {}) {
  const svg = createCanvasSvgString(input, options);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function createCanvasPngBlob(input = {}, options = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return null;

  const documentModel = getCanvasExportDocument(input);
  const page = getCanvasExportPage(documentModel, options.pageId);
  const width = Number(page?.width || options.width || 1080);
  const height = Number(page?.height || options.height || 1350);
  const scale = Math.max(1, Math.min(Number(options.scale || 1), 4));
  const dataUrl = createCanvasSvgDataUrl(documentModel, options);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => resolve(blob || null), "image/png", 1);
      } catch (_e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function downloadCanvasPngExport(input = {}, options = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return false;

  const doc = getCanvasExportDocument(input);
  const blob = await createCanvasPngBlob(doc, options);
  if (!blob) return false;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sanitizeCanvasFileName(doc.title)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.setTimeout(() => window.URL.revokeObjectURL(url), 800);
  return true;
}

export function createCanvasExportByFormat(input = {}, format = CANVAS_EXPORT_FORMATS.JSON, options = {}) {
  const fmt = String(format || CANVAS_EXPORT_FORMATS.JSON).toLowerCase();

  if (fmt === CANVAS_EXPORT_FORMATS.HTML) return createCanvasHtmlExport(input, options);
  if (fmt === CANVAS_EXPORT_FORMATS.SVG) return createCanvasSvgExport(input, options);

  return createCanvasJsonExport(input, options);
}

export function createCanvasExportSnapshot(input = {}) {
  const document = getCanvasExportDocument(input);

  return {
    document: cloneCanvasJson(document, {}),
    json: createCanvasJsonExport(document),
    html: createCanvasHtmlExport(document),
    svg: createCanvasSvgExport(document),
    createdAt: new Date().toISOString(),
  };
}
