'use client';

import { useEffect, useRef, useState } from 'react';

interface RectShape {
	x: number;
	y: number;
	width: number;
	height: number;
}

export default function CanvasPage() {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [shapes, setShapes] = useState<RectShape[]>([]);
	const shapesRef = useRef<RectShape[]>([]);

	useEffect(() => {
		const canvasElement = canvasRef.current;
		if (canvasElement === null) return;
		const canvas: HTMLCanvasElement = canvasElement;

		const context = canvas.getContext('2d');
		if (context === null) return;
		const drawingContext: CanvasRenderingContext2D = context;

		let isDrawing = false;
		let startX = 0;
		let startY = 0;

		function getCanvasPoint(event: PointerEvent) {
			const bounds = canvas.getBoundingClientRect();
			const scaleX = canvas.width / bounds.width;
			const scaleY = canvas.height / bounds.height;

			return {
				x: (event.clientX - bounds.left) * scaleX,
				y: (event.clientY - bounds.top) * scaleY,
			};
		}

		function redraw() {
			drawingContext.clearRect(0, 0, canvas.width, canvas.height);

			for (const shape of shapesRef.current) {
				drawingContext.strokeRect(shape.x, shape.y, shape.width, shape.height);
			}
		}

		function handlePointerDown(event: PointerEvent) {
			const point = getCanvasPoint(event);
			isDrawing = true;
			startX = point.x;
			startY = point.y;
			canvas.setPointerCapture(event.pointerId);
		}

		function handlePointerMove(event: PointerEvent) {
			if (!isDrawing) return;

			const point = getCanvasPoint(event);
			// drawingContext.clearRect(0, 0, canvas.width, canvas.height);

            redraw();

			const width = point.x - startX;
			const height = point.y - startY;

			drawingContext.strokeRect(startX, startY, width, height);
		}

		function handlePointerUp(event: PointerEvent) {
			const point = getCanvasPoint(event);

			const width = point.x - startX;
			const height = point.y - startY;

			const nextShapes = [
				...shapesRef.current,
				{ x: startX, y: startY, width: width, height: height },
			];

			shapesRef.current = nextShapes;

			setShapes(nextShapes);

			isDrawing = false;
			canvas.releasePointerCapture(event.pointerId);
		}

		canvas.addEventListener('pointerdown', handlePointerDown);
		canvas.addEventListener('pointermove', handlePointerMove);
		canvas.addEventListener('pointerup', handlePointerUp);

		return () => {
			canvas.removeEventListener('pointerdown', handlePointerDown);
			canvas.removeEventListener('pointermove', handlePointerMove);
			canvas.removeEventListener('pointerup', handlePointerUp);
		};
	}, []);

	return <canvas ref={canvasRef} height={1080} width={1920} />;
}
