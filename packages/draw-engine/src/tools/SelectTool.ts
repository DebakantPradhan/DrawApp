import { hitTestShape } from '../hitTest';
import type { ScenePoint } from '../types';
import type { Scene } from '../scene';
import type { Shape } from '../shapeTypes';
import type { Tool, ToolPointerEvent } from './types';

type SelectionRect = {
	x: number;
	y: number;
	width: number;
	height: number;
};

type MoveState = {
	startPoint: ScenePoint;
	originalPositions: Map<string, { x: number; y: number }>;
};

type SelectToolOptions = {
	scene: Scene;
	onSelect?: (shapeIds: string[]) => void;
	onPreview?: (preview: SelectionRect | null) => void;
};

export class SelectTool implements Tool {
	private start: ScenePoint | null = null;
	private moveState: MoveState | null = null;
	private selectionRectPreview: SelectionRect | null = null;
	private selectedShapeIds: string[] = [];

	constructor(private options: SelectToolOptions) {}

	private setSelected(ids: string[]) {
		this.selectedShapeIds = ids;
		this.options.onSelect?.(ids);
	}

	onPointerDown(point: ScenePoint, event?: ToolPointerEvent): void {
		const additive = Boolean(event?.ctrlKey || event?.metaKey || event?.shiftKey);
		const hitShape = [...this.options.scene.getShapes()]
			.reverse()
			.find((shape) => hitTestShape(point, shape));

		if (hitShape) {
			this.start = point;

			const isAlreadySelected = this.selectedShapeIds.includes(hitShape.id);
			const nextSelection = additive
				? Array.from(new Set([...this.selectedShapeIds, hitShape.id]))
				: isAlreadySelected
					? [...this.selectedShapeIds]
					: [hitShape.id];

			this.setSelected(nextSelection);

			this.moveState = {
				startPoint: point,
				originalPositions: new Map(
					this.options.scene
						.getShapes()
						.filter((shape) => nextSelection.includes(shape.id))
						.map((shape) => [shape.id, { x: shape.x, y: shape.y }])
				),
			};

			this.selectionRectPreview = null;
			this.options.onPreview?.(null);
			return;
		}

		this.start = point;
		this.moveState = null;
		this.selectionRectPreview = null;
		this.setSelected([]);
		this.options.onPreview?.(null);
	}

	onPointerMove(point: ScenePoint): void {
		if (!this.start) return;

		if (this.moveState) {
			const dx = point.x - this.moveState.startPoint.x;
			const dy = point.y - this.moveState.startPoint.y;

			for (const shape of this.options.scene.getShapes()) {
				if (!this.selectedShapeIds.includes(shape.id)) continue;
				const original = this.moveState.originalPositions.get(shape.id);
				if (!original) continue;

				shape.x = original.x + dx;
				shape.y = original.y + dy;
			}

			this.options.onSelect?.(this.selectedShapeIds);
			return;
		}

		this.selectionRectPreview = {
			x: Math.min(this.start.x, point.x),
			y: Math.min(this.start.y, point.y),
			width: Math.abs(point.x - this.start.x),
			height: Math.abs(point.y - this.start.y),
		};

		const nextSelected: string[] = [];
		for (const shape of this.options.scene.getShapes()) {
			const bounds = getShapeBounds(shape);
			if (rectIntersectsRect(bounds, this.selectionRectPreview)) {
				nextSelected.push(shape.id);
			}
		}

		this.setSelected(nextSelected);
		this.options.onPreview?.(this.selectionRectPreview);
	}

	onPointerUp(_point: ScenePoint, _event?: ToolPointerEvent): void {
		this.start = null;
		this.moveState = null;
		if (this.selectionRectPreview) {
			this.selectionRectPreview = null;
			this.options.onPreview?.(null);
		}
	}
}

type ShapeBound = {
	x: number;
	y: number;
	width: number;
	height: number;
};

function rectIntersectsRect(a: ShapeBound, b: SelectionRect) {
	return !(
		a.x + a.width < b.x ||
		b.x + b.width < a.x ||
		a.y + a.height < b.y ||
		b.y + b.height < a.y
	);
}

function getShapeBounds(shape: Shape): ShapeBound {
	if (shape.type === 'rect') {
		return {
			x: shape.x,
			y: shape.y,
			width: shape.width,
			height: shape.height,
		};
	}

	if (shape.type === 'ellipse') {
		return {
			x: shape.x - shape.radiusX,
			y: shape.y - shape.radiusY,
			width: shape.radiusX * 2,
			height: shape.radiusY * 2,
		};
	}

	return {
		x: -1,
		y: -1,
		width: -1,
		height: -1,
	};
}
