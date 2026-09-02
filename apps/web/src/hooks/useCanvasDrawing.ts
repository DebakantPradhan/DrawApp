import { defaultCamera, viewportToScene, type Camera } from '@repo/draw-engine/camera';
import { Scene } from '@repo/draw-engine/scene';
import { useCallback, useEffect, useRef, type RefObject } from 'react';

import type { Tool } from '@repo/draw-engine/tools';
import type { Shape } from '@repo/draw-engine/shapeTypes'
import { createDebugState, initialDebugState } from './canvas/debug';
import { drawCanvasFrame } from './canvas/renderCanvas';
import { getSelectedBounds } from './canvas/selection';
import type { CanvasDebugState, SelectionPreview, ToolType } from './canvas/types';
import { createCanvasTool, type CanvasToolPreview } from './canvas/toolFactory';

const STORAGE_KEY = 'draw-app-canvas-v1';


export type { CanvasDebugState } from './canvas/types';

export function useCanvasDrawing(
	canvasRef: RefObject<HTMLCanvasElement | null>,
	onDebugState?: (state: CanvasDebugState) => void
): { setTool: (type: ToolType) => void } {
	const sceneRef = useRef(new Scene());
	const debugStateRef = useRef(initialDebugState);
	const debugCallbackRef = useRef(onDebugState);
	debugCallbackRef.current = onDebugState;

	const currentToolRef = useRef<Tool | null>(null);
	const previewRef = useRef<CanvasToolPreview | null>(null);
	const selectedBoundsRef = useRef<SelectionPreview | null>(null);
	const selectedShapeIdsRef = useRef<string[]>([]);
	const redrawRef = useRef<(() => void) | null>(null);

	const persistScene = useCallback(() => {
		if (typeof window === 'undefined') return;

		const shapes = sceneRef.current.getShapes();
		localStorage.setItem(STORAGE_KEY, JSON.stringify(shapes));
	}, []);

	const hydrateScene = useCallback(() => {
		if (typeof window === 'undefined') return;

		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return;

			const parsed = JSON.parse(raw) as Shape[];

			if (Array.isArray(parsed)) {
				sceneRef.current.loadShapes(parsed);
			}
		} catch (error) {
			console.warn('Failed to load canvas state from localStorage', error);
		}
	}, []);

	function getCanvasCursor(type: ToolType): string {
		switch (type) {
			case 'eraser':
				return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'%3E%3Ccircle cx='18' cy='18' r='10' fill='rgba(0,0,0,0.08)' stroke='black' stroke-width='1.5'/%3E%3C/svg%3E") 18 18, none`;
			case 'rectangle':
			case 'ellipse':
			case 'line':
			case 'arrow':
				return 'crosshair';
			case 'select':
			default:
				return 'default';
		}
	}

	const setTool = useCallback((type: ToolType) => {
		previewRef.current = null;
		selectedBoundsRef.current = null;
		selectedShapeIdsRef.current = [];
		redrawRef.current?.();

		currentToolRef.current = createCanvasTool(type, sceneRef.current, {
			onSelect: (ids) => {
				selectedShapeIdsRef.current = ids;
				selectedBoundsRef.current = getSelectedBounds(sceneRef.current.getShapes(), ids);
				redrawRef.current?.();
			},
			onPreview: (shape) => {
				previewRef.current = shape;
				redrawRef.current?.();
			},
			onPersist : () => {
				persistScene();
			},
		});

		if (canvasRef.current) {
			canvasRef.current.style.cursor = getCanvasCursor(type);
		}
	}, [persistScene, canvasRef]);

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
		let lastPanViewport = { x: 0, y: 0 };

		function log(label: string, details: Record<string, unknown> = {}) {
			console.log(`[canvas:${label}]`, details);
		}

		function publishDebug(
			viewport: { x: number; y: number } | null = debugStateRef.current.viewport,
			scene: { x: number; y: number } | null = debugStateRef.current.scene
		) {
			const nextDebugState = createDebugState(canvas, dpr, camera, viewport, scene);
			debugStateRef.current = nextDebugState;
			debugCallbackRef.current?.(nextDebugState);
		}

		function redraw() {
			drawCanvasFrame(
				drawingContext,
				canvas,
				sceneRef.current.getShapes(),
				camera,
				dpr,
				selectedBoundsRef.current,
				previewRef.current
			);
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
				savedSceneStart: scenePoint,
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
		hydrateScene();
		redraw();
		canvasElement.style.cursor = getCanvasCursor('select');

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
