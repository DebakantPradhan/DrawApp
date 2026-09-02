import type { Camera } from '@repo/draw-engine/camera';

export type ToolType = 'rectangle' | 'ellipse' | 'select' | 'eraser' | 'line' | 'arrow';

export type SelectionPreview = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type CanvasPoint = {
	x: number;
	y: number;
};

export type CanvasDebugState = {
	cssWidth: number;
	cssHeight: number;
	bitmapWidth: number;
	bitmapHeight: number;
	dpr: number;
	camera: Camera;
	viewport: CanvasPoint | null;
	scene: CanvasPoint | null;
};
