import type { Scene } from '../scene';
import type { ScenePoint } from '../types';
import type { ArrowShape } from '../shapeTypes';
import type { Tool } from './types';

type ArrowToolOptions = {
	scene: Scene;
	onPreview?: (shape: ArrowShape | null) => void;
	onShapeCreated?: (shape: ArrowShape) => void;
	onPersist?: () => void;
};

export class ArrowTool implements Tool {
	private start: ScenePoint | null = null;
	private preview: ArrowShape | null = null;

	constructor(private options: ArrowToolOptions) {}

	onPointerDown(point: ScenePoint): void {
		this.start = point;
		this.preview = null;
		this.options.onPreview?.(null);
	}

	onPointerMove(point: ScenePoint): void {
		if (!this.start) return;
		this.preview = {
			id: crypto.randomUUID(),
			type: 'arrow',
			x1: this.start.x,
			y1: this.start.y,
			x2: point.x,
			y2: point.y,
		};
		this.options.onPreview?.(this.preview);
	}

	onPointerUp(point: ScenePoint): void {
		if (!this.start) return;

		const shape : ArrowShape = {
			id: crypto.randomUUID(),
			type: 'arrow',
			x1: this.start.x,
			y1: this.start.y,
			x2: point.x,
			y2: point.y,
		}
		this.options.scene.addShape(shape);
		this.options.onShapeCreated?.(shape);

		this.start = null;
		this.preview = null;
		this.options.onPreview?.(null);
		this.options.onPersist?.();
	}
}
