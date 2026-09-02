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

export type LineShape = {
	id: string;
	type: 'line';
	x1: number;
	y1: number;
	x2: number;
	y2: number;
};

export type ArrowShape = {
	id: string;
	type: 'arrow';
	x1: number;
	y1: number;
	x2: number;
	y2: number;
};

export type RectGeometry = Omit<RectShape, 'id' | 'type'>;
export type EllipseGeometry = Omit<EllipseShape, 'id' | 'type'>;
export type LineGeometry = Omit<LineShape, 'id' | 'type'>;
export type ArrowGeometry = Omit<ArrowShape, 'id' | 'type'>;

export type Shape = RectShape | EllipseShape | LineShape | ArrowShape;

export type ToolType = 'rectangle' | 'ellipse' | 'line' | 'arrow' | 'select' | 'eraser';
