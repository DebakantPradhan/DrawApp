import type { ScenePoint } from '../types';

export type ToolPointerEvent = {
	ctrlKey?: boolean;
	metaKey?: boolean;
	shiftKey?: boolean;
};

export interface Tool {
	onPointerDown(point: ScenePoint, event?: ToolPointerEvent): void;
	onPointerMove(point: ScenePoint, event?: ToolPointerEvent): void;
	onPointerUp(point: ScenePoint, event?: ToolPointerEvent): void;
}
