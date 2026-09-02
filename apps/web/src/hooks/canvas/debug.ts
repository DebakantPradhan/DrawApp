import type { Camera } from '@repo/draw-engine/camera';

import type { CanvasDebugState, CanvasPoint } from './types';

export const initialDebugState: CanvasDebugState = {
	cssWidth: 0,
	cssHeight: 0,
	bitmapWidth: 0,
	bitmapHeight: 0,
	dpr: 1,
	camera: {
		scrollX: 0,
		scrollY: 0,
		zoom: 1,
	},
	viewport: null,
	scene: null,
};

export function createDebugState(
	canvas: HTMLCanvasElement,
	dpr: number,
	camera: Camera,
	viewport: CanvasPoint | null = null,
	scene: CanvasPoint | null = null
): CanvasDebugState {
	return {
		cssWidth: canvas.clientWidth,
		cssHeight: canvas.clientHeight,
		bitmapWidth: canvas.width,
		bitmapHeight: canvas.height,
		dpr,
		camera: { ...camera },
		viewport,
		scene,
	};
}
