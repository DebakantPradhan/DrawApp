import type { RectShape } from './shape.js';
import type { Camera } from './camera.js';

export function renderRectShapes(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	shapes: RectShape[],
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
		context.strokeRect(shape.x, shape.y, shape.width, shape.height);
	}
}
