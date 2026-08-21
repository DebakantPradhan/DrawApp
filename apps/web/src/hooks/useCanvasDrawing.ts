import { useEffect, useRef, type RefObject } from 'react';
import { createRectGeometry, createRectShape, type RectShape } from '@repo/draw-engine/shape';
import { renderRectShapes } from '@repo/draw-engine/renderer';
import { Scene } from '@repo/draw-engine/scene';

export function useCanvasDrawing(canvasRef: RefObject<HTMLCanvasElement | null>) {
	// const shapesRef = useRef<RectShape[]>([]);
	const sceneRef = useRef(new Scene());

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
			renderRectShapes(drawingContext, canvas, sceneRef.current.getShapes());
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
			redraw();

			const preview = createRectGeometry(startX, startY, point.x, point.y);
			drawingContext.strokeRect(preview.x, preview.y, preview.width, preview.height);
		}

		function handlePointerUp(event: PointerEvent) {
			if (!isDrawing) return;
			const point = getCanvasPoint(event);

			sceneRef.current.addShape(createRectShape(startX, startY, point.x, point.y));
			redraw();
			isDrawing = false;
			canvas.releasePointerCapture(event.pointerId);
		}

		function handlePointerCancel(event: PointerEvent) {
			if (!isDrawing) return;

			isDrawing = false;
			redraw();
			canvas.releasePointerCapture(event.pointerId);
		}

		canvas.addEventListener('pointerdown', handlePointerDown);
		canvas.addEventListener('pointermove', handlePointerMove);
		canvas.addEventListener('pointerup', handlePointerUp);
		canvas.addEventListener('pointercancel', handlePointerCancel);

		return () => {
			canvas.removeEventListener('pointerdown', handlePointerDown);
			canvas.removeEventListener('pointermove', handlePointerMove);
			canvas.removeEventListener('pointerup', handlePointerUp);
			canvas.removeEventListener('pointercancel', handlePointerCancel);
		};
	}, []);
}
