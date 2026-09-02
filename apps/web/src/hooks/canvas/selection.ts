import type { Shape } from '@repo/draw-engine/shapeTypes';

import type { SelectionPreview } from './types';

export function getSelectedBounds(shapes: Shape[], ids: string[]): SelectionPreview | null {
	if (ids.length === 0) return null;

	const selected = shapes.filter((shape) => ids.includes(shape.id));
	if (selected.length === 0) return null;

	let left = Number.POSITIVE_INFINITY;
	let top = Number.POSITIVE_INFINITY;
	let right = Number.NEGATIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;

	for (const shape of selected) {
		if (shape.type === 'rect') {
			left = Math.min(left, shape.x);
			top = Math.min(top, shape.y);
			right = Math.max(right, shape.x + shape.width);
			bottom = Math.max(bottom, shape.y + shape.height);
			continue;
		}

		if (shape.type === 'ellipse') {
			left = Math.min(left, shape.x - shape.radiusX);
			top = Math.min(top, shape.y - shape.radiusY);
			right = Math.max(right, shape.x + shape.radiusX);
			bottom = Math.max(bottom, shape.y + shape.radiusY);
			continue;
		}

		left = Math.min(left, shape.x1, shape.x2);
		top = Math.min(top, shape.y1, shape.y2);
		right = Math.max(right, shape.x1, shape.x2);
		bottom = Math.max(bottom, shape.y1, shape.y2);
	}

	if (
		!Number.isFinite(left) ||
		!Number.isFinite(top) ||
		!Number.isFinite(right) ||
		!Number.isFinite(bottom)
	) {
		return null;
	}

	return {
		x: left - 5,
		y: top - 5,
		width: right - left + 10,
		height: bottom - top + 10,
	};
}
