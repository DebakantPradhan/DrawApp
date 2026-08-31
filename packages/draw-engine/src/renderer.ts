import type { Camera } from './camera.js';
import type { Shape } from './shapeTypes.js';

export function renderShapes(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	shapes: Shape[],
	camera: Camera,
	dpr: number
) {
	context.setTransform(1, 0, 0, 1, 0, 0);
	context.clearRect(0, 0, canvas.width, canvas.height);
	context.setTransform(
		camera.zoom * dpr,
		0,
		0,
		camera.zoom * dpr,
		-camera.scrollX * camera.zoom * dpr,
		-camera.scrollY * camera.zoom * dpr
	);

	for (const shape of shapes) {
		if (shape.type === 'rect') {
			context.strokeRect(shape.x, shape.y, shape.width, shape.height);
			continue;
		}
		if (shape.type === 'ellipse') {
			context.beginPath();
			context.ellipse(shape.x, shape.y, shape.radiusX, shape.radiusY, 0, 0, Math.PI * 2);
			context.stroke();
		}
	}
}
