import type { ScenePoint } from './types';
import type { EllipseShape, RectShape, Shape } from './shapeTypes';

export function pointInRect(point: ScenePoint, rect: RectShape): boolean {
    const forgivenEpsilon = 1; // To account for floating-point inaccuracies
	const left = rect.x;
	const right = rect.x + rect.width;
	const top = rect.y;
	const bottom = rect.y + rect.height;

	return point.x >= left - forgivenEpsilon && point.x <= right + forgivenEpsilon && point.y >= top - forgivenEpsilon && point.y <= bottom + forgivenEpsilon;
}

export function pointInEllipse(point: ScenePoint, ellipse: EllipseShape): boolean {
    const forgivenEpsilon = 1; // To account for floating-point inaccuracies
    

	if (ellipse.radiusX <= 0 || ellipse.radiusY <= 0) return false;

	const dx = point.x - ellipse.x;
	const dy = point.y - ellipse.y;

	return (
		(dx * dx) / (ellipse.radiusX * ellipse.radiusX) +
			(dy * dy) / (ellipse.radiusY * ellipse.radiusY) <=
		1
	);
}

export function hitTestShape(point: ScenePoint, shape: Shape): boolean {
	switch (shape.type) {
		case 'rect':
			return pointInRect(point, shape);
		case 'ellipse':
			return pointInEllipse(point, shape);
		default:
			return false;
	}
}
