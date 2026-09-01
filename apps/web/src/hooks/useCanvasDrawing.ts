import { defaultCamera, viewportToScene, type Camera } from '@repo/draw-engine/camera';
import { renderShapes } from '@repo/draw-engine/renderer';
import { Scene } from '@repo/draw-engine/scene';
import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { Tool } from '@repo/draw-engine/tools';
import { RectangleTool, EllipseTool, SelectTool } from '@repo/draw-engine/tools';
import type { Shape } from '@repo/draw-engine/shapeTypes';

type SelectionPreview = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type CanvasDebugState = {
	cssWidth: number;
	cssHeight: number;
	bitmapWidth: number;
	bitmapHeight: number;
	dpr: number;
	camera: Camera;
	viewport: { x: number; y: number } | null;
	scene: { x: number; y: number } | null;
};

const initialDebugState: CanvasDebugState = {
	cssWidth: 0,
	cssHeight: 0,
	bitmapWidth: 0,
	bitmapHeight: 0,
	dpr: 1,
	camera: { ...defaultCamera },
	viewport: null,
	scene: null,
};

export function useCanvasDrawing(
	canvasRef: RefObject<HTMLCanvasElement | null>,
	onDebugState?: (state: CanvasDebugState) => void
): { setTool: (type: 'rectangle' | 'ellipse' | 'select') => void } {
	const sceneRef = useRef(new Scene());
	const debugStateRef = useRef(initialDebugState);
	const debugCallbackRef = useRef(onDebugState);
	debugCallbackRef.current = onDebugState;

	const currentToolRef = useRef<Tool | null>(null);
	const previewRef = useRef<Shape | SelectionPreview | null>(null);
	const selectedBoundsRef = useRef<SelectionPreview | null>(null);
	const selectedShapeIdsRef = useRef<string[]>([]);
	const redrawRef = useRef<(() => void) | null>(null);

	const setTool = useCallback((type: 'rectangle' | 'ellipse' | 'select') => {
		previewRef.current = null;
		selectedBoundsRef.current = null;
		selectedShapeIdsRef.current = [];
		redrawRef.current?.();

		if (type === 'rectangle') {
			currentToolRef.current = new RectangleTool({
				scene: sceneRef.current,
				onPreview: (shape) => {
					previewRef.current = shape;
					redrawRef.current?.();
				},
			});
			return;
		}

		if (type === 'ellipse') {
			currentToolRef.current = new EllipseTool({
				scene: sceneRef.current,
				onPreview: (shape) => {
					previewRef.current = shape;
					redrawRef.current?.();
				},
			});
			return;
		}

		currentToolRef.current = new SelectTool({
			scene: sceneRef.current,
			onSelect: (ids) => {
				selectedShapeIdsRef.current = ids;
				selectedBoundsRef.current = getSelectedBounds(sceneRef.current.getShapes(), ids);
				redrawRef.current?.();
			},
			onPreview: (preview) => {
				previewRef.current = preview;
				redrawRef.current?.();
			},
		});
	}, []);

	function getSelectedBounds(shapes: Shape[], ids: string[]): SelectionPreview | null {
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

			left = Math.min(left, shape.x - shape.radiusX);
			top = Math.min(top, shape.y - shape.radiusY);
			right = Math.max(right, shape.x + shape.radiusX);
			bottom = Math.max(bottom, shape.y + shape.radiusY);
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
			width: right - left  + 10,
			height: bottom - top + 10 ,
		};
	}

	useEffect(() => {
		const canvasElement = canvasRef.current;
		if (!canvasElement) return;
		const canvas = canvasElement;
		const context = canvas.getContext('2d');
		if (!context) return;
		const drawingContext = context;

		const camera: Camera = { ...defaultCamera };
		let dpr = 1;
		let isDrawing = false;
		let isPanning = false;
		let spacePressed = false;
		//clean up
		let startX = 0;
		let startY = 0;
		let lastPanViewport = { x: 0, y: 0 };

		function log(label: string, details: Record<string, unknown> = {}) {
			console.log(`[canvas:${label}]`, details);
		}

		function publishDebug(
			viewport: { x: number; y: number } | null = debugStateRef.current.viewport,
			scene: { x: number; y: number } | null = debugStateRef.current.scene
		) {
			debugStateRef.current = {
				cssWidth: canvas.clientWidth,
				cssHeight: canvas.clientHeight,
				bitmapWidth: canvas.width,
				bitmapHeight: canvas.height,
				dpr,
				camera: { ...camera },
				viewport,
				scene,
			};
			debugCallbackRef.current?.(debugStateRef.current);
		}

		function drawCoordinateSystem() {
			drawingContext.save();
			drawingContext.setTransform(dpr, 0, 0, dpr, 0, 0);
			drawingContext.lineWidth = 1;
			drawingContext.strokeStyle = 'rgba(20, 30, 45, 0.12)';
			for (let x = 0; x <= canvas.clientWidth; x += 50) {
				drawingContext.beginPath();
				drawingContext.moveTo(x, 0);
				drawingContext.lineTo(x, canvas.clientHeight);
				drawingContext.stroke();
			}
			for (let y = 0; y <= canvas.clientHeight; y += 50) {
				drawingContext.beginPath();
				drawingContext.moveTo(0, y);
				drawingContext.lineTo(canvas.clientWidth, y);
				drawingContext.stroke();
			}
			drawingContext.strokeStyle = 'rgba(220, 70, 55, 0.7)';
			drawingContext.beginPath();
			drawingContext.moveTo(0, 0);
			drawingContext.lineTo(canvas.clientWidth, 0);
			drawingContext.moveTo(0, 0);
			drawingContext.lineTo(0, canvas.clientHeight);
			drawingContext.stroke();
			drawingContext.restore();
		}

		function redraw() {
			renderShapes(drawingContext, canvas, sceneRef.current.getShapes(), camera, dpr);
			if (selectedBoundsRef.current) {
				drawingContext.save();
				drawingContext.strokeStyle = '#111827';
				drawingContext.setLineDash([6, 4]);
				drawingContext.strokeRect(
					selectedBoundsRef.current.x,
					selectedBoundsRef.current.y,
					selectedBoundsRef.current.width,
					selectedBoundsRef.current.height
				);
				drawingContext.setLineDash([]);
				drawingContext.restore();
			}
			if (previewRef.current) {
				const preview = previewRef.current;
				drawingContext.save();
				drawingContext.strokeStyle = '#d94b3d';

				if ('type' in preview) {
					if (preview.type === 'rect') {
						drawingContext.strokeRect(
							preview.x,
							preview.y,
							preview.width,
							preview.height
						);
					}

					if (preview.type === 'ellipse') {
						drawingContext.beginPath();
						drawingContext.ellipse(
							preview.x,
							preview.y,
							preview.radiusX,
							preview.radiusY,
							0,
							0,
							Math.PI * 2
						);
						drawingContext.stroke();
					}
				} else {
					drawingContext.strokeRect(preview.x, preview.y, preview.width, preview.height);
				}

				drawingContext.restore();
			}

			drawCoordinateSystem();
		}

		// Store redraw in ref so setTool can call it from outside
		redrawRef.current = redraw;

		function resize() {
			const bounds = canvas.getBoundingClientRect();
			dpr = window.devicePixelRatio || 1;
			canvas.width = Math.round(bounds.width * dpr);
			canvas.height = Math.round(bounds.height * dpr);
			redraw();
			publishDebug();
			log('resize', {
				cssPixels: { width: bounds.width, height: bounds.height },
				bitmapPixels: { width: canvas.width, height: canvas.height },
				dpr,
				formula: 'bitmap = CSS pixels * devicePixelRatio',
			});
		}

		function getCanvasPoint(event: PointerEvent | WheelEvent) {
			const bounds = canvas.getBoundingClientRect();
			const viewport = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
			const bitmap = { x: viewport.x * dpr, y: viewport.y * dpr };
			const scene = viewportToScene(viewport.x, viewport.y, camera);
			log('coordinates', {
				viewportCssPixels: viewport,
				bitmapPixels: bitmap,
				scene,
				camera: { ...camera },
				formula: 'scene = viewport / zoom + scroll',
			});
			publishDebug(viewport, scene);
			return { viewport, scene };
		}

		function handlePointerDown(event: PointerEvent) {
			const point = getCanvasPoint(event);
			const shouldPan = event.button === 1 || spacePressed;
			if (shouldPan) {
				isPanning = true;
				lastPanViewport = point.viewport;
				canvas.setPointerCapture(event.pointerId);
				log('pointerdown:pan-start', {
					pointerId: event.pointerId,
					point,
					camera: { ...camera },
				});
				return;
			}
			if (event.button !== 0) return;
			isDrawing = true;
			// startX = point.scene.x;
			// startY = point.scene.y;

			const scenePoint = point.scene;
			currentToolRef.current?.onPointerDown(scenePoint, {
				ctrlKey: event.ctrlKey,
				metaKey: event.metaKey,
				shiftKey: event.shiftKey,
			});

			canvas.setPointerCapture(event.pointerId);
			log('pointerdown:draw-start', {
				pointerId: event.pointerId,
				pointerType: event.pointerType,
				buttons: event.buttons,
				savedSceneStart: { x: startX, y: startY },
				formula: 'saved scene coordinates do not change when camera moves',
			});
		}

		function handlePointerMove(event: PointerEvent) {
			const point = getCanvasPoint(event);
			if (isPanning) {
				const dx = point.viewport.x - lastPanViewport.x;
				const dy = point.viewport.y - lastPanViewport.y;
				camera.scrollX -= dx / camera.zoom;
				camera.scrollY -= dy / camera.zoom;
				lastPanViewport = point.viewport;
				redraw();
				publishDebug(
					point.viewport,
					viewportToScene(point.viewport.x, point.viewport.y, camera)
				);
				log('pan', {
					viewportDelta: { x: dx, y: dy },
					camera: { ...camera },
					formula: 'scroll -= viewportDelta / zoom',
				});
				return;
			}
			if (!isDrawing) return;

			currentToolRef.current?.onPointerMove(point.scene, {
				ctrlKey: event.ctrlKey,
				metaKey: event.metaKey,
				shiftKey: event.shiftKey,
			});
			redraw();
			// const preview = createRectGeometry(startX, startY, point.scene.x, point.scene.y);
			// drawingContext.strokeStyle = '#d94b3d';
			// drawingContext.strokeRect(preview.x, preview.y, preview.width, preview.height);
			// log('pointermove:draw-preview', {
			// 	sceneStart: { x: startX, y: startY },
			// 	sceneCurrent: point.scene,
			// 	preview,
			// });
		}

		function finishPointer(event: PointerEvent, cancelled: boolean) {
			if (isPanning) {
				isPanning = false;
				if (canvas.hasPointerCapture(event.pointerId))
					canvas.releasePointerCapture(event.pointerId);
				log(cancelled ? 'pointercancel:pan' : 'pointerup:pan-end', {
					camera: { ...camera },
				});
				return;
			}
			if (!isDrawing) return;
			const point = getCanvasPoint(event);
			if (!cancelled) {
				currentToolRef.current?.onPointerUp(point.scene, {
					ctrlKey: event.ctrlKey,
					metaKey: event.metaKey,
					shiftKey: event.shiftKey,
				});
			}
			isDrawing = false;
			redraw();
			if (canvas.hasPointerCapture(event.pointerId))
				canvas.releasePointerCapture(event.pointerId);
		}

		function handleWheel(event: WheelEvent) {
			event.preventDefault();
			const point = getCanvasPoint(event);
			const oldZoom = camera.zoom;
			const newZoom = Math.min(8, Math.max(0.2, oldZoom * (event.deltaY < 0 ? 1.1 : 0.9)));
			camera.zoom = newZoom;
			camera.scrollX = point.scene.x - point.viewport.x / newZoom;
			camera.scrollY = point.scene.y - point.viewport.y / newZoom;
			redraw();
			publishDebug(point.viewport, point.scene);
			log('zoom', {
				cursorViewport: point.viewport,
				fixedScenePoint: point.scene,
				oldZoom,
				newZoom,
				camera: { ...camera },
				formula: 'scroll = scene - viewport / newZoom',
			});
		}
		function handlePointerUp(event: PointerEvent) {
			finishPointer(event, false);
		}
		function handlePointerCancel(event: PointerEvent) {
			finishPointer(event, true);
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.code === 'Space') spacePressed = true;
		}
		function handleKeyUp(event: KeyboardEvent) {
			if (event.code === 'Space') spacePressed = false;
		}

		// setTool('rectangle');

		canvas.addEventListener('pointerdown', handlePointerDown);
		canvas.addEventListener('pointermove', handlePointerMove);
		canvas.addEventListener('pointerup', handlePointerUp);
		canvas.addEventListener('pointercancel', handlePointerCancel);
		canvas.addEventListener('wheel', handleWheel, { passive: false });
		window.addEventListener('keydown', handleKeyDown);
		window.addEventListener('keyup', handleKeyUp);
		const observer = new ResizeObserver(resize);
		observer.observe(canvas);
		resize();

		return () => {
			observer.disconnect();
			canvas.removeEventListener('pointerdown', handlePointerDown);
			canvas.removeEventListener('pointermove', handlePointerMove);
			canvas.removeEventListener('pointerup', handlePointerUp);
			canvas.removeEventListener('pointercancel', handlePointerCancel);
			canvas.removeEventListener('wheel', handleWheel);
			window.removeEventListener('keydown', handleKeyDown);
			window.removeEventListener('keyup', handleKeyUp);
		};
	}, [canvasRef, setTool]);

	return { setTool };
}
