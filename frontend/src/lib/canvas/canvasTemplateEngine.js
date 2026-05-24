/**
 * TM_CANVAS_TEMPLATE_ENGINE_FULL_V1
 * Canva-like template/preset engine for Canvas Editor.
 * Pure JS module. No Vue dependency. No API dependency.
 */

import {
  createCanvasTextElement,
  createCanvasRectElement,
  createCanvasCircleElement,
  createCanvasImageElement,
  createCanvasLineElement,
  normalizeCanvasId,
} from "./canvasElementFactory.js";

import {
  normalizeCanvasDocument,
} from "./canvasDocumentSerializer.js";

export const CANVAS_TEMPLATE_CATEGORIES = Object.freeze({
  SOCIAL: "social",
  EBOOK: "ebook",
  STORY: "story",
  BANNER: "banner",
  PROMO: "promo",
  BLANK: "blank",
});

export const CANVAS_TEMPLATE_SIZES = Object.freeze({
  POST_SQUARE: { width: 1080, height: 1080, label: "Social post 1:1" },
  STORY: { width: 1080, height: 1920, label: "Story 9:16" },
  EBOOK_PAGE: { width: 1240, height: 1754, label: "E-book A4" },
  COVER: { width: 1600, height: 900, label: "Cover 16:9" },
  BANNER: { width: 1920, height: 640, label: "Banner" },
});

function templateId(prefix = "tpl") {
  return normalizeCanvasId("", prefix);
}

function createTemplateText(payload = {}) {
  return createCanvasTextElement({
    id: templateId("txt"),
    ...payload,
  });
}

function createTemplateRect(payload = {}) {
  return createCanvasRectElement({
    id: templateId("shape"),
    ...payload,
  });
}

function createTemplateCircle(payload = {}) {
  return createCanvasCircleElement({
    id: templateId("circle"),
    ...payload,
  });
}

function createTemplateImage(payload = {}) {
  return createCanvasImageElement({
    id: templateId("img"),
    ...payload,
  });
}

function createTemplateLine(payload = {}) {
  return createCanvasLineElement({
    id: templateId("line"),
    ...payload,
  });
}

export const CANVAS_TEMPLATE_PRESETS = Object.freeze([
  {
    id: "blank-square",
    name: "Prázdný social post",
    category: CANVAS_TEMPLATE_CATEGORIES.BLANK,
    size: CANVAS_TEMPLATE_SIZES.POST_SQUARE,
    description: "Čisté plátno pro rychlou grafiku.",
    build() {
      return [];
    },
  },

  {
    id: "premium-social-post",
    name: "Premium promo post",
    category: CANVAS_TEMPLATE_CATEGORIES.SOCIAL,
    size: CANVAS_TEMPLATE_SIZES.POST_SQUARE,
    description: "Canva-like promo layout s výrazným hero textem.",
    build() {
      return [
        createTemplateRect({
          x: 0,
          y: 0,
          w: 1080,
          h: 1080,
          fill: "linear-gradient(135deg, #0f172a 0%, #1d4ed8 52%, #7c3aed 100%)",
          stroke: "rgba(255,255,255,0)",
          radius: 0,
        }),
        createTemplateCircle({
          x: 720,
          y: 80,
          size: 360,
          fill: "rgba(255,255,255,0.14)",
          stroke: "rgba(255,255,255,0.18)",
          strokeWidth: 2,
        }),
        createTemplateRect({
          x: 90,
          y: 120,
          w: 900,
          h: 760,
          fill: "rgba(15,23,42,0.48)",
          stroke: "rgba(255,255,255,0.22)",
          strokeWidth: 2,
          radius: 48,
        }),
        createTemplateText({
          x: 140,
          y: 180,
          w: 800,
          h: 110,
          text: "Tvoje značka. Tvoje pravidla.",
          fontSize: 62,
          fontWeight: 950,
          color: "#ffffff",
          lineHeight: 1.05,
        }),
        createTemplateText({
          x: 145,
          y: 330,
          w: 720,
          h: 150,
          text: "Vytvoř profesionální grafiku během pár minut. Přidej obrázky, texty, vrstvy a publikuj.",
          fontSize: 34,
          fontWeight: 700,
          color: "rgba(226,232,240,0.92)",
          lineHeight: 1.2,
        }),
        createTemplateRect({
          x: 145,
          y: 560,
          w: 330,
          h: 86,
          fill: "rgba(255,255,255,0.95)",
          stroke: "rgba(255,255,255,0)",
          radius: 999,
        }),
        createTemplateText({
          x: 190,
          y: 580,
          w: 260,
          h: 50,
          text: "Začít tvořit",
          fontSize: 30,
          fontWeight: 950,
          color: "#0f172a",
        }),
      ];
    },
  },

  {
    id: "ebook-cover-pro",
    name: "E-book obálka PRO",
    category: CANVAS_TEMPLATE_CATEGORIES.EBOOK,
    size: CANVAS_TEMPLATE_SIZES.EBOOK_PAGE,
    description: "Profesionální obálka pro digitální produkt nebo e-book.",
    build() {
      return [
        createTemplateRect({
          x: 0,
          y: 0,
          w: 1240,
          h: 1754,
          fill: "#0f172a",
          stroke: "rgba(255,255,255,0)",
          radius: 0,
        }),
        createTemplateRect({
          x: 90,
          y: 110,
          w: 1060,
          h: 1530,
          fill: "rgba(255,255,255,0.06)",
          stroke: "rgba(255,255,255,0.18)",
          strokeWidth: 2,
          radius: 64,
        }),
        createTemplateText({
          x: 150,
          y: 210,
          w: 900,
          h: 170,
          text: "NÁZEV E-BOOKU",
          fontSize: 82,
          fontWeight: 950,
          color: "#ffffff",
          lineHeight: 1,
        }),
        createTemplateLine({
          x: 150,
          y: 430,
          w: 420,
          h: 4,
          stroke: "#60a5fa",
          strokeWidth: 5,
        }),
        createTemplateText({
          x: 150,
          y: 510,
          w: 820,
          h: 210,
          text: "Krátký podnadpis, který vysvětlí hodnotu produktu a přiměje uživatele pokračovat.",
          fontSize: 42,
          fontWeight: 700,
          color: "rgba(226,232,240,0.9)",
          lineHeight: 1.22,
        }),
        createTemplateRect({
          x: 150,
          y: 1180,
          w: 720,
          h: 260,
          fill: "rgba(59,130,246,0.22)",
          stroke: "rgba(255,255,255,0.18)",
          strokeWidth: 2,
          radius: 36,
        }),
        createTemplateText({
          x: 190,
          y: 1265,
          w: 620,
          h: 80,
          text: "Autor / značka",
          fontSize: 44,
          fontWeight: 900,
          color: "#ffffff",
        }),
      ];
    },
  },

  {
    id: "story-announcement",
    name: "Story oznámení",
    category: CANVAS_TEMPLATE_CATEGORIES.STORY,
    size: CANVAS_TEMPLATE_SIZES.STORY,
    description: "Vertikální story layout pro rychlé oznámení.",
    build() {
      return [
        createTemplateRect({
          x: 0,
          y: 0,
          w: 1080,
          h: 1920,
          fill: "linear-gradient(180deg, #111827 0%, #312e81 55%, #7c2d12 100%)",
          stroke: "transparent",
          radius: 0,
        }),
        createTemplateText({
          x: 110,
          y: 240,
          w: 860,
          h: 220,
          text: "NOVINKA",
          fontSize: 116,
          fontWeight: 950,
          color: "#ffffff",
          align: "center",
        }),
        createTemplateText({
          x: 130,
          y: 520,
          w: 820,
          h: 260,
          text: "Přidej krátkou zprávu, výzvu nebo promo text pro sledující.",
          fontSize: 54,
          fontWeight: 800,
          color: "rgba(255,255,255,0.92)",
          align: "center",
          lineHeight: 1.16,
        }),
        createTemplateRect({
          x: 230,
          y: 1340,
          w: 620,
          h: 110,
          fill: "rgba(255,255,255,0.94)",
          stroke: "transparent",
          radius: 999,
        }),
        createTemplateText({
          x: 310,
          y: 1372,
          w: 460,
          h: 58,
          text: "Zjistit více",
          fontSize: 42,
          fontWeight: 950,
          color: "#111827",
          align: "center",
        }),
      ];
    },
  },

  {
    id: "wide-hero-banner",
    name: "Hero banner",
    category: CANVAS_TEMPLATE_CATEGORIES.BANNER,
    size: CANVAS_TEMPLATE_SIZES.BANNER,
    description: "Široký banner pro landing page nebo marketplace promo.",
    build() {
      return [
        createTemplateRect({
          x: 0,
          y: 0,
          w: 1920,
          h: 640,
          fill: "linear-gradient(120deg, #020617 0%, #1d4ed8 48%, #9333ea 100%)",
          stroke: "transparent",
          radius: 0,
        }),
        createTemplateText({
          x: 120,
          y: 120,
          w: 920,
          h: 110,
          text: "Vytvoř design, který prodává",
          fontSize: 72,
          fontWeight: 950,
          color: "#ffffff",
        }),
        createTemplateText({
          x: 124,
          y: 260,
          w: 780,
          h: 120,
          text: "Banner, kampaň, produktová karta nebo vizuál pro sociální síť — vše v jednom editoru.",
          fontSize: 34,
          fontWeight: 700,
          color: "rgba(226,232,240,0.9)",
          lineHeight: 1.25,
        }),
        createTemplateCircle({
          x: 1350,
          y: 80,
          size: 420,
          fill: "rgba(255,255,255,0.12)",
          stroke: "rgba(255,255,255,0.16)",
          strokeWidth: 2,
        }),
      ];
    },
  },
]);

export function listCanvasTemplates(category = "") {
  const cat = String(category || "").trim();
  return CANVAS_TEMPLATE_PRESETS
    .filter((tpl) => !cat || tpl.category === cat)
    .map((tpl) => ({
      id: tpl.id,
      name: tpl.name,
      category: tpl.category,
      size: { ...tpl.size },
      description: tpl.description,
    }));
}

export function findCanvasTemplate(templateId = "") {
  const id = String(templateId || "").trim();
  return CANVAS_TEMPLATE_PRESETS.find((tpl) => tpl.id === id) || null;
}

export function buildCanvasTemplate(templateId = "", options = {}) {
  const template = findCanvasTemplate(templateId);
  if (!template) return null;

  const elements = typeof template.build === "function"
    ? template.build(options)
    : [];

  const size = template.size || CANVAS_TEMPLATE_SIZES.POST_SQUARE;

  return normalizeCanvasDocument({
    title: String(options.title || template.name || "Canvas template"),
    pages: [
      {
        id: "page_1",
        name: "Page 1",
        width: Number(size.width || 1080),
        height: Number(size.height || 1080),
        background: {
          type: "color",
          value: "#0f172a",
        },
        elements,
        meta: {
          templateId: template.id,
          templateCategory: template.category,
          templateName: template.name,
        },
      },
    ],
    selection: {
      pageId: "page_1",
      elementIds: [],
    },
    meta: {
      templateId: template.id,
      templateCategory: template.category,
      templateName: template.name,
    },
  });
}

export function createBlankCanvasBySize(sizeKey = "POST_SQUARE", options = {}) {
  const key = String(sizeKey || "POST_SQUARE").toUpperCase();
  const size = CANVAS_TEMPLATE_SIZES[key] || CANVAS_TEMPLATE_SIZES.POST_SQUARE;

  return normalizeCanvasDocument({
    title: String(options.title || size.label || "Untitled Canvas"),
    pages: [
      {
        id: "page_1",
        name: "Page 1",
        width: Number(size.width || 1080),
        height: Number(size.height || 1080),
        background: {
          type: "color",
          value: String(options.background || "#0f172a"),
        },
        elements: [],
      },
    ],
    selection: {
      pageId: "page_1",
      elementIds: [],
    },
    meta: {
      sizeKey: key,
      sizeLabel: size.label,
    },
  });
}
