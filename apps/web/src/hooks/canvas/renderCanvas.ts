import type { Camera } from '@repo/draw-engine/camera';
import { renderShapes } from '@repo/draw-engine/renderer';
import type { Shape } from '@repo/draw-engine/shapeTypes';

import type { SelectionPreview } from './types';

function drawCoordinateSystem(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	dpr: number
) {
	context.save();
	context.setTransform(dpr, 0, 0, dpr, 0, 0);
	context.lineWidth = 1;
	context.strokeStyle = 'rgba(20, 30, 45, 0.12)';
	for (let x = 0; x <= canvas.clientWidth; x += 50) {
		context.beginPath();
		context.moveTo(x, 0);
		context.lineTo(x, canvas.clientHeight);
		context.stroke();
	}
	for (let y = 0; y <= canvas.clientHeight; y += 50) {
		context.beginPath();
		context.moveTo(0, y);
		context.lineTo(canvas.clientWidth, y);
		context.stroke();
	}
	context.strokeStyle = 'rgba(220, 70, 55, 0.7)';
	context.beginPath();
	context.moveTo(0, 0);
	context.lineTo(canvas.clientWidth, 0);
	context.moveTo(0, 0);
	context.lineTo(0, canvas.clientHeight);
	context.stroke();
	context.restore();
}

export function drawCanvasFrame(
	context: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	shapes: Shape[],
	camera: Camera,
	dpr: number,
	selectedBounds: SelectionPreview | null,
	preview: Shape | SelectionPreview | null
) {
	renderShapes(context, canvas, shapes, camera, dpr);

	if (selectedBounds) {
		context.save();
		context.strokeStyle = '#111827';
		context.setLineDash([6, 4]);
		context.strokeRect(
			selectedBounds.x,
			selectedBounds.y,
			selectedBounds.width,
			selectedBounds.height
		);
		context.setLineDash([]);
		context.restore();
	}

	if (preview) {
		context.save();
		context.strokeStyle = '#d94b3d';

		if ('type' in preview) {
			if (preview.type === 'rect') {
				context.strokeRect(preview.x, preview.y, preview.width, preview.height);
			}

			if (preview.type === 'ellipse') {
				context.beginPath();
				context.ellipse(
					preview.x,
					preview.y,
					preview.radiusX,
					preview.radiusY,
					0,
					0,
					Math.PI * 2
				);
				context.stroke();
			}

			if (preview.type === 'line' || preview.type === 'arrow') {
				context.beginPath();
				context.moveTo(preview.x1, preview.y1);
				context.lineTo(preview.x2, preview.y2);
				context.stroke();

				if (preview.type === 'arrow') {
					const angle = Math.atan2(preview.y2 - preview.y1, preview.x2 - preview.x1);
					const size = 12;
					context.beginPath();
					context.moveTo(preview.x2, preview.y2);
					context.lineTo(
						preview.x2 - size * Math.cos(angle - Math.PI / 6),
						preview.y2 - size * Math.sin(angle - Math.PI / 6)
					);
					context.moveTo(preview.x2, preview.y2);
					context.lineTo(
						preview.x2 - size * Math.cos(angle + Math.PI / 6),
						preview.y2 - size * Math.sin(angle + Math.PI / 6)
					);
					context.stroke();
				}
			}
		} else {
			context.strokeRect(preview.x, preview.y, preview.width, preview.height);
		}

		context.restore();
	}

	drawCoordinateSystem(context, canvas, dpr);
}
