export type RectShape = {
  id: string;
  type: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
};

export type RectGeometry = Omit<RectShape, "id" | "type">;

export function createRectGeometry(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number
): RectGeometry {
  return {
    x: Math.min(startX, currentX),
    y: Math.min(startY, currentY),
    width: Math.abs(currentX - startX),
    height: Math.abs(currentY - startY),
  };
}

export function createRectShape(
  startX: number,
  startY: number,
  currentX: number,
  currentY: number
): RectShape {
  const geometry = createRectGeometry(startX, startY, currentX, currentY);

  return {
    id: crypto.randomUUID(),
    type: "rect",
    ...geometry,
  };
}