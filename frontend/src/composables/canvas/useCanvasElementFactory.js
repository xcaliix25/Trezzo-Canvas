/**
 * TM_CANVAS_ELEMENT_FACTORY_V1
 * Pure Canvas element factories.
 * No Vue dependency. No API dependency.
 */

export function createCanvasTextElement({ id, x = 120, y = 120 } = {}) {
  return {
    id,
    type: "text",
    x,
    y,
    w: 420,
    h: 80,
    props: {
      text: "Nadpis",
      fontSize: 44,
      fontWeight: 900,
    },
  };
}

export function createCanvasRectElement({ id, x = 140, y = 160 } = {}) {
  return {
    id,
    type: "rect",
    x,
    y,
    w: 360,
    h: 220,
    props: {
      fill: "rgba(59, 130, 246, 0.25)",
      stroke: "rgba(255, 255, 255, 0.35)",
      strokeWidth: 1,
      radius: 22,
    },
  };
}
