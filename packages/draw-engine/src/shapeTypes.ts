export type RectShape = {
  id: string;
  type: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
};

export type EllipseShape = {
  id: string;
  type: 'ellipse';
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
};

export type RectGeometry = Omit<RectShape, "id" | "type">;
export type EllipseGeometry = Omit<EllipseShape, "id" | "type">;

export type Shape = RectShape | EllipseShape;

export type ToolType = 'rectangle' | 'ellipse' | 'select';