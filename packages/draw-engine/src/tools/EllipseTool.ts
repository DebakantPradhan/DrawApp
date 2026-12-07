import { createEllipseShape } from '../shape';
import type { EllipseShape } from '../shapeTypes';
import type { Scene } from '../scene';
import type { Tool } from './types';
import type { ScenePoint } from '../types';

type EllipseToolOptions = {
	scene: Scene;
	onPreview?: (shape: EllipseShape | null) => void;
	onShapeCreated?: (shape: EllipseShape) => void;
	onPersist?: () => void;
};

export class EllipseTool implements Tool {
	private start: ScenePoint | null = null;
	private preview: EllipseShape | null = null;

	constructor(private options: EllipseToolOptions) {}

	onPointerDown(point: ScenePoint): void {
		this.start = point;
		this.preview = null;
		this.options.onPreview?.(null);
	}

	onPointerMove(point: ScenePoint): void {
		if (!this.start) return;

		const left = Math.min(this.start.x, point.x);
		const top = Math.min(this.start.y, point.y);
		const width = Math.abs(point.x - this.start.x);
		const height = Math.abs(point.y - this.start.y);

		this.preview = {
			id: crypto.randomUUID(),
			type: 'ellipse',
			x: left + width / 2,
			y: top + height / 2,
			radiusX: width / 2,
			radiusY: height / 2,
		};

		this.options.onPreview?.(this.preview);
	}

	onPointerUp(point: ScenePoint): void {
		if (!this.start) return;

		const shape = createEllipseShape(this.start.x, this.start.y, point.x, point.y);
		this.options.scene.addShape(shape);
		this.options.onShapeCreated?.(shape);

		this.start = null;
		this.preview = null;
		this.options.onPreview?.(null);
		this.options.onPersist?.();
	}
}
