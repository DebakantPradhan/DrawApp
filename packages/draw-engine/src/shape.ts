import {
	ArrowGeometry,
	ArrowShape,
	EllipseGeometry,
	EllipseShape,
	LineGeometry,
	LineShape,
	RectGeometry,
	RectShape,
} from './shapeTypes';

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
		type: 'rect',
		...geometry,
	};
}

export function createEllipseGeometry(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): EllipseGeometry {
	const x = Math.min(startX, currentX);
	const y = Math.min(startY, currentY);
	const width = Math.abs(currentX - startX);
	const height = Math.abs(currentY - startY);

	return {
		x: x + width / 2,
		y: y + height / 2,
		radiusX: width / 2,
		radiusY: height / 2,
	};
}

export function createEllipseShape(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): EllipseShape {
	const geometry = createEllipseGeometry(startX, startY, currentX, currentY);

	return {
		id: crypto.randomUUID(),
		type: 'ellipse',
		...geometry,
	};
}

export function createLineGeometry(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): LineGeometry {
	return {
		x1: startX,
		y1: startY,
		x2: currentX,
		y2: currentY,
	};
}

export function createLineShape(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): LineShape {
	const geometry = createLineGeometry(startX, startY, currentX, currentY);
	return {
		id: crypto.randomUUID(),
		type: 'line',
		...geometry,
	};
}

export function createArrowGeometry(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): ArrowGeometry {
	return {
		x1: startX,
		y1: startY,
		x2: currentX,
		y2: currentY,
	};
}

export function createArrowShape(
	startX: number,
	startY: number,
	currentX: number,
	currentY: number
): ArrowShape {
	const geometry = createArrowGeometry(startX, startY, currentX, currentY);
	return {
		id: crypto.randomUUID(),
		type: 'arrow',
		...geometry,
	};
}
