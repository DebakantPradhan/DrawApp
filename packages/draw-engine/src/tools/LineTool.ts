import type { Scene } from '../scene';
import type { ScenePoint } from '../types';
import type { LineShape } from '../shapeTypes';
import type { Tool } from './types';

type LineToolOptions = {
	scene: Scene;
	onPreview?: (shape: LineShape | null) => void;
	onPersist?: () => void;
};

export class LineTool implements Tool {
	private start: ScenePoint | null = null;
	private preview: LineShape | null = null;

	constructor(private options: LineToolOptions) {}

	onPointerDown(point: ScenePoint): void {
		this.start = point;
		this.preview = null;
		this.options.onPreview?.(null);
	}

	onPointerMove(point: ScenePoint): void {
		if (!this.start) return;
		this.preview = {
			id: crypto.randomUUID(),
			type: 'line',
			x1: this.start.x,
			y1: this.start.y,
			x2: point.x,
			y2: point.y,
		};
		this.options.onPreview?.(this.preview);
	}

	onPointerUp(point: ScenePoint): void {
		if (!this.start) return;
		this.options.scene.addShape({
			id: crypto.randomUUID(),
			type: 'line',
			x1: this.start.x,
			y1: this.start.y,
			x2: point.x,
			y2: point.y,
		});
		this.start = null;
		this.preview = null;
		this.options.onPreview?.(null);
		this.options.onPersist?.();
	}
}
