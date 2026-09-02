import type { Camera } from './camera.js';
import type { ArrowShape, LineShape, Shape } from './shapeTypes.js';

function drawArrowHead(context: CanvasRenderingContext2D, line: LineShape | ArrowShape) {
	const angle = Math.atan2(line.y2 - line.y1, line.x2 - line.x1);
	const size = 12;
	const x = line.x2;
	const y = line.y2;

	context.beginPath();
	context.moveTo(x, y);
	context.lineTo(
		x - size * Math.cos(angle - Math.PI / 6),
		y - size * Math.sin(angle - Math.PI / 6)
	);
	context.moveTo(x, y);
	context.lineTo(
		x - size * Math.cos(angle + Math.PI / 6),
		y - size * Math.sin(angle + Math.PI / 6)
	);
	context.stroke();
}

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
			continue;
		}
		if (shape.type === 'line' || shape.type === 'arrow') {
			context.beginPath();
			context.moveTo(shape.x1, shape.y1);
			context.lineTo(shape.x2, shape.y2);
			context.stroke();
			if (shape.type === 'arrow') {
				drawArrowHead(context, shape);
			}
		}
	}
}
