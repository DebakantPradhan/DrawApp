import { hitTestShape } from '../hitTest';
import type { Scene } from '../scene';
import type { ScenePoint } from '../types';
import type { Tool } from './types';

type EraserToolOptions = {
	scene: Scene;
	onSelectionChange?: (ids: string[]) => void;
	onShapeDeleted?: (id: string) => void;
    onPersist?: () => void;
};

export class EraserTool implements Tool {
	constructor(private options: EraserToolOptions) {}

	private eraseAt(point: ScenePoint): void {
		const hitShape = [...this.options.scene.getShapes()]
			.reverse()
			.find((shape) => hitTestShape(point, shape));

		if (!hitShape) return;

		this.options.scene.removeShape(hitShape.id);
		this.options.onSelectionChange?.([]);
		this.options.onShapeDeleted?.(hitShape.id);
        this.options.onPersist?.();
	}

	onPointerDown(point: ScenePoint): void {
		this.eraseAt(point);
	}

	onPointerMove(point: ScenePoint): void {
		this.eraseAt(point);
	}

	onPointerUp(_point: ScenePoint): void {
        
    }
}