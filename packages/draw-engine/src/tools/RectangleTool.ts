import { createRectShape } from '../shape';
import type { RectShape } from '../shapeTypes';
import type { Scene } from '../scene';
import type { Tool } from './types';
import type { ScenePoint } from '../types';
type RectangleToolOptions = {
	scene: Scene;
	onPreview?: (shape: RectShape | null) => void;
	onShapeCreated?: (shape: RectShape) => void;
	onPersist?: () => void;
};

export class RectangleTool implements Tool {
	private start: ScenePoint | null = null;
	private preview: RectShape | null = null;

	constructor(private options: RectangleToolOptions) {}

	onPointerDown(point: ScenePoint): void {
		this.start = point;
		this.preview = null;
		this.options.onPreview?.(null);
	}

	onPointerMove(point: ScenePoint): void {
		if (!this.start) return;

		this.preview = {
			id: crypto.randomUUID(),
			type: 'rect',
			x: Math.min(this.start.x, point.x),
			y: Math.min(this.start.y, point.y),
			width: Math.abs(point.x - this.start.x),
			height: Math.abs(point.y - this.start.y),
		};

		this.options.onPreview?.(this.preview);
	}

	onPointerUp(point: ScenePoint): void {
		if (!this.start) return;

		const shape = createRectShape(this.start.x, this.start.y, point.x, point.y);
		this.options.scene.addShape(shape);
		this.options.onShapeCreated?.(shape);

		this.start = null;
		this.preview = null;
		this.options.onPreview?.(null);
		this.options.onPersist?.();
	}
}
