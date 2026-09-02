import type { ScenePoint } from './types';
import type { ArrowShape, EllipseShape, LineShape, RectShape, Shape } from './shapeTypes';

export function pointInRect(point: ScenePoint, rect: RectShape): boolean {
	const forgivenEpsilon = 1;
	const left = rect.x;
	const right = rect.x + rect.width;
	const top = rect.y;
	const bottom = rect.y + rect.height;

	return (
		point.x >= left - forgivenEpsilon &&
		point.x <= right + forgivenEpsilon &&
		point.y >= top - forgivenEpsilon &&
		point.y <= bottom + forgivenEpsilon
	);
}

export function pointInEllipse(point: ScenePoint, ellipse: EllipseShape): boolean {
	if (ellipse.radiusX <= 0 || ellipse.radiusY <= 0) return false;

	const dx = point.x - ellipse.x;
	const dy = point.y - ellipse.y;

	return (
		(dx * dx) / (ellipse.radiusX * ellipse.radiusX) +
			(dy * dy) / (ellipse.radiusY * ellipse.radiusY) <=
		1
	);
}

export function pointOnLine(point: ScenePoint, line: LineShape | ArrowShape): boolean {
	const dx = line.x2 - line.x1;
	const dy = line.y2 - line.y1;
	const lengthSquared = dx * dx + dy * dy;

	if (lengthSquared === 0) {
		return Math.hypot(point.x - line.x1, point.y - line.y1) <= 8;
	}

	const t = ((point.x - line.x1) * dx + (point.y - line.y1) * dy) / lengthSquared;
	const clampedT = Math.max(0, Math.min(1, t));
	const closestX = line.x1 + clampedT * dx;
	const closestY = line.y1 + clampedT * dy;

	return Math.hypot(point.x - closestX, point.y - closestY) <= 8;
}

export function hitTestShape(point: ScenePoint, shape: Shape): boolean {
	switch (shape.type) {
		case 'rect':
			return pointInRect(point, shape);
		case 'ellipse':
			return pointInEllipse(point, shape);
		case 'line':
		case 'arrow':
			return pointOnLine(point, shape);
		default:
			return false;
	}
}
