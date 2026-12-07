'use client';

import type { ServerMessage } from '@/lib/room/protocol';

import { defaultCamera, viewportToScene, type Camera } from '@repo/draw-engine/camera';
import { Scene } from '@repo/draw-engine/scene';
import type { Tool } from '@repo/draw-engine/tools';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { createDebugState, initialDebugState } from '@/hooks/canvas/debug';
import { drawCanvasFrame } from '@/hooks/canvas/renderCanvas';
import { getSelectedBounds } from '@/hooks/canvas/selection';
import type { CanvasDebugState, SelectionPreview, ToolType } from '@/hooks/canvas/types';
import { createCanvasTool, type CanvasToolPreview } from '@/hooks/canvas/toolFactory';

export default function RoomPage() {
    const socketRef = useRef<WebSocket | null>(null);
    const roomIdRef = useRef<number | null>(null);
    const [status, setStatus] = useState<'connecting' | 'joined' | 'error' | 'closed'>('connecting');
    const [error, setError] = useState<string | null>(null);

    const params = useParams<{ slug: string }>();
    const slug = params.slug;

    const canvasRef = useRef<HTMLCanvasElement>(null);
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
            onShapeCreated: (shape) => {
                const roomId = roomIdRef.current;
                if (roomId === null) return;
                send({ type: 'draw', roomId, shape });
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
    }, [canvasRef,send]);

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
        // hydrateScene();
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

    useEffect(() => {
        let cancelled = false;
        let ws: WebSocket | null = null;

        async function connect() {
            try {
                const res = await fetch('/api/ws-token');
                if (!res.ok) throw new Error('Sign in first, then reload this page.');
                const { token } = (await res.json()) as { token: string };
                if (cancelled) return;

                const created = new WebSocket(
                    `${process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:8080'}?token=${encodeURIComponent(token)}`
                );
                ws = created;
                socketRef.current = created;

                created.onopen = () => {
                    created.send(JSON.stringify({ type: 'join_room', slug }));
                };

                created.onmessage = (event) => {
                    const msg = JSON.parse(event.data) as ServerMessage;

                    if (msg.type === 'joined') {
                        roomIdRef.current = msg.roomId;
                        sceneRef.current.replaceAll(msg.shapes.map((entry) => entry.shape));
                        redrawRef.current?.();
                        setStatus('joined');
                    }

                    if (msg.type === 'draw') {
                        const exists = sceneRef.current.getShapes().some((s) => s.id === msg.shape.id);
                        if (!exists) sceneRef.current.addShape(msg.shape);
                        redrawRef.current?.();
                    }

                    if (msg.type === 'delete') {
                        sceneRef.current.removeShape(msg.shapeId);
                        redrawRef.current?.();
                    }

                    if (msg.type === 'error') {
                        setError(msg.reason);
                        setStatus('error');
                    }
                };

                created.onclose = () => {
                    if (!cancelled) setStatus('closed');
                };

                created.onerror = () => {
                    if (!cancelled) setError('WebSocket connection error');
                };

                if (cancelled) created.close();
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : 'Failed to connect');
                    setStatus('error');
                }
            }
        }

        void connect();

        return () => {
            cancelled = true;
            ws?.close();
            socketRef.current = null;
        };
    }, [slug]);

    return (
        <div style={{ width: '100%', height: '100vh', position: 'relative' }}>
            <canvas
                ref={canvasRef}
                style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
            />
            <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: '8px' }}>
                <button
                    onClick={() => setTool('rectangle')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#374151',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Rectangle
                </button>
                <button
                    onClick={() => setTool('ellipse')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#374151',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Ellipse
                </button>
                <button
                    onClick={() => setTool('line')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#374151',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Line
                </button>
                <button
                    onClick={() => setTool('arrow')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#374151',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Arrow
                </button>
                <button
                    onClick={() => setTool('select')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#7c3aed',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Select
                </button>
                <button
                    onClick={() => setTool('eraser')}
                    style={{
                        padding: '8px 12px',
                        backgroundColor: '#7c2d12',
                        color: '#f3f4f6',
                        border: 'none',
                        cursor: 'pointer',
                    }}
                >
                    Eraser
                </button>
            </div>
            {debug && (
                <pre
                    style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        margin: 0,
                        padding: 10,
                        color: '#17202a',
                        background: 'rgba(255, 255, 255, 0.88)',
                        font: '12px/1.45 monospace',
                        pointerEvents: 'none',
                    }}
                >
                    {`CSS:      ${debug.cssWidth} x ${debug.cssHeight}\nBitmap:   ${debug.bitmapWidth} x ${debug.bitmapHeight}\nDPR:      ${debug.dpr.toFixed(2)}\nCamera:   scroll(${debug.camera.scrollX.toFixed(1)}, ${debug.camera.scrollY.toFixed(1)}) zoom ${debug.camera.zoom.toFixed(2)}\nViewport: ${debug.viewport ? `(${debug.viewport.x.toFixed(1)}, ${debug.viewport.y.toFixed(1)}) CSS px` : '-'}\nScene:    ${debug.scene ? `(${debug.scene.x.toFixed(1)}, ${debug.scene.y.toFixed(1)})` : '-'}`}
                </pre>
            )}
            {status !== 'joined' && (
                <div style={{ position: 'absolute', top: 12, left: 12, padding: 8, background: '#fff' }}>
                    {status === 'error' || status === 'closed' ? `Disconnected: ${error ?? status}` : 'Connecting…'}
                </div>
            )}
        </div>
    );

}