/**
 * Canvas Ebook publish/export helpers
 * TM_EBOOK_PUBLISH_EXPORT_V1
 *
 * Zatím standalone helper soubor.
 * Integrace do CanvasEbookEditorView.vue přijde v dalším kroku.
 */

export function slugifyEbook(value = "") {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function escapeHtml(value = "") {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function parseOfferPriceMinor(raw) {
  const normalized = String(raw || "")
    .replace(/\s/g, "")
    .replace(/,/g, ".");

  const match = normalized.match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return 0;

  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) return 0;

  return Math.round(amount * 100);
}

export function pickPublishedProduct(data) {
  if (!data || typeof data !== "object") return null;

  return (
    data.product ||
    data.data?.product ||
    data.data ||
    data.item ||
    data.result ||
    null
  );
}

export function pageHtml(page = {}, index = 0) {
  const title = escapeHtml(page?.title || `Strana ${index + 1}`);
  const text = escapeHtml(
    page?.text ||
      page?.lead ||
      page?.body ||
      page?.content ||
      ""
  ).replace(/\n/g, "<br />");

  return `
    <section class="ebook-page" data-kind="${escapeHtml(page?.kind || "text")}">
      <div class="ebook-page__inner">
        <h2>${title}</h2>
        ${text ? `<div class="ebook-page__text">${text}</div>` : ""}
      </div>
    </section>
  `;
}

export function buildPublishedHtmlDocument({
  book = {},
  pages = [],
} = {}) {
  const title = escapeHtml(book?.title || "Bez názvu");
  const subtitle = escapeHtml(book?.subtitle || "");
  const author = escapeHtml(book?.author || "");
  const badge = escapeHtml(book?.coverBadge || "E-book");

  const pageList = Array.isArray(pages) ? pages : [];
  const pagesHtml = pageList.map((page, index) => pageHtml(page, index)).join("\n");

  return `<!doctype html>
<html lang="cs">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>
      :root {
        color-scheme: light;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        font-family: Inter, Arial, sans-serif;
        background: #f5f7fb;
        color: #111827;
      }
      .ebook-wrap {
        max-width: 960px;
        margin: 0 auto;
        padding: 40px 20px 80px;
      }
      .ebook-cover,
      .ebook-page {
        background: #ffffff;
        border: 1px solid #e5e7eb;
        border-radius: 20px;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      }
      .ebook-cover {
        padding: 40px;
        margin-bottom: 24px;
      }
      .ebook-cover__badge {
        display: inline-block;
        padding: 6px 12px;
        border-radius: 999px;
        background: #111827;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .ebook-cover h1 {
        margin: 18px 0 10px;
        font-size: 42px;
        line-height: 1.08;
      }
      .ebook-cover p {
        margin: 0;
        font-size: 18px;
        line-height: 1.6;
        color: #4b5563;
      }
      .ebook-cover__author {
        margin-top: 18px;
        font-weight: 700;
        color: #111827;
      }
      .ebook-page {
        margin-bottom: 18px;
      }
      .ebook-page__inner {
        padding: 28px;
      }
      .ebook-page h2 {
        margin: 0 0 12px;
        font-size: 28px;
        line-height: 1.2;
      }
      .ebook-page__text {
        font-size: 16px;
        line-height: 1.75;
        color: #374151;
      }
    </style>
  </head>
  <body>
    <main class="ebook-wrap">
      <section class="ebook-cover">
        <div class="ebook-cover__badge">${badge}</div>
        <h1>${title}</h1>
        ${subtitle ? `<p>${subtitle}</p>` : ""}
        ${author ? `<div class="ebook-cover__author">${author}</div>` : ""}
      </section>

      ${pagesHtml}
    </main>
  </body>
</html>`;
}

export async function createPublishHtmlFile({
  book = {},
  pages = [],
  productSlug = "",
} = {}) {
  const safeSlug =
    String(productSlug || "").trim() ||
    slugifyEbook(book?.title || "ebook") ||
    `ebook-${Date.now()}`;

  const html = buildPublishedHtmlDocument({ book, pages });
  const htmlBlob = new Blob([html], { type: "text/html;charset=utf-8" });

  return {
    html,
    productSlug: safeSlug,
    ebookFile: new File([htmlBlob], `${safeSlug}.html`, {
      type: "text/html",
    }),
  };
}
