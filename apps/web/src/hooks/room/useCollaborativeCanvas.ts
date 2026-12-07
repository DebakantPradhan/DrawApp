import { defaultCamera, viewportToScene, type Camera } from '@repo/draw-engine/camera';
import { Scene } from '@repo/draw-engine/scene';
import type { Tool } from '@repo/draw-engine/tools';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

import { createDebugState, initialDebugState } from '@/hooks/canvas/debug';
import { drawCanvasFrame } from '@/hooks/canvas/renderCanvas';
import { getSelectedBounds } from '@/hooks/canvas/selection';
import type { CanvasDebugState, SelectionPreview, ToolType } from '@/hooks/canvas/types';
import { createCanvasTool, type CanvasToolPreview } from '@/hooks/canvas/toolFactory';
import { useRoomSocket } from '@/hooks/room/useRoomSocket';

export default function useCollaborativeCanvas(
	slug: string,
	canvasRef: RefObject<HTMLCanvasElement | null>
) {
	const roomIdRef = useRef<number | null>(null);

	const sceneRef = useRef(new Scene());
	const debugStateRef = useRef(initialDebugState);
	const debugCallbackRef = useRef<((state: CanvasDebugState) => void) | undefined>(undefined);
	const [debug, setDebug] = useState<CanvasDebugState | null>(null);
	debugCallbackRef.current = setDebug;

	const currentToolRef = useRef<Tool | null>(null);
	const previewRef = useRef<CanvasToolPreview | null>(null);
	const selectedBoundsRef = useRef<SelectionPreview | null>(null);
	const selectedShapeIdsRef = useRef<string[]>([]);
	const redrawRef = useRef<(() => void) | null>(null);

	const { socketRef, status, error } = useRoomSocket(slug, sceneRef, redrawRef, roomIdRef);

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

	const send = useCallback((msg: unknown) => {
		const ws = socketRef.current;
		if (!ws || ws.readyState !== WebSocket.OPEN) return;
		ws.send(JSON.stringify(msg));
	}, []);

	const setTool = useCallback(
		(type: ToolType) => {
			previewRef.current = null;
			selectedBoundsRef.current = null;
			selectedShapeIdsRef.current = [];
			redrawRef.current?.();

			currentToolRef.current = createCanvasTool(type, sceneRef.current, {
				onSelect: (ids) => {
					selectedShapeIdsRef.current = ids;
					selectedBoundsRef.current = getSelectedBounds(
						sceneRef.current.getShapes(),
						ids
					);
					redrawRef.current?.();
				},
				onPreview: (shape) => {
					previewRef.current = shape;
					redrawRef.current?.();
				},
				onShapeCreated: (shape) => {
					const roomId = roomIdRef.current;
					if (roomId === null) return;
					send({ type: 'draw', roomId, shape });
				},
				onShapesMoved: (shapes) => {
					const roomId = roomIdRef.current;
					if (roomId === null) return;
					for (const shape of shapes) {
						send({ type: 'update', roomId, shape });
					}
				},
				onShapeDeleted: (shapeId) => {
					const roomId = roomIdRef.current;
					if (roomId === null) return;
					send({ type: 'delete', roomId, shapeId });
				},
			});

			if (canvasRef.current) {
				canvasRef.current.style.cursor = getCanvasCursor(type);
			}
		},
		[canvasRef, send]
	);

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

	return { setTool, status, error, debug };
}
