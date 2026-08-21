import type { RectShape } from "./shape.js";

export function renderRectShapes(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  shapes: RectShape[]
) {
  context.clearRect(0, 0, canvas.width, canvas.height);

  for (const shape of shapes) {
    context.strokeRect(
      shape.x,
      shape.y,
      shape.width,
      shape.height
    );
  }
}