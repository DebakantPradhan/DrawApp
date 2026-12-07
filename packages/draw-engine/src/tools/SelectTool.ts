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
	originalPositions: Map<string, ShapeOrigin>;
};

type ShapeOrigin = { x: number; y: number } | { x1: number; y1: number; x2: number; y2: number };

type SelectToolOptions = {
	scene: Scene;
	onSelect?: (shapeIds: string[]) => void;
	onPreview?: (preview: SelectionRect | null) => void;
	onPersist?: () => void;
	onShapesMoved?: (shapes: Shape[]) => void;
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
						.map((shape) => [shape.id, getShapeOrigin(shape)])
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

				if ('x' in original && 'y' in original) {
					if (shape.type === 'rect' || shape.type === 'ellipse') {
						shape.x = original.x + dx;
						shape.y = original.y + dy;
					}
					continue;
				}

				if ('x1' in original && 'y1' in original && 'x2' in original && 'y2' in original) {
					if (shape.type === 'line' || shape.type === 'arrow') {
						shape.x1 = original.x1 + dx;
						shape.y1 = original.y1 + dy;
						shape.x2 = original.x2 + dx;
						shape.y2 = original.y2 + dy;
					}
				}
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
		const moveState = this.moveState;
		if (moveState) {
			const movedShapes = this.options.scene.getShapes().filter((shape) => {
				const original = moveState.originalPositions.get(shape.id);
				return original !== undefined && hasShapeMoved(shape, original);
			});

			if (movedShapes.length > 0) {
				this.options.onShapesMoved?.(movedShapes);
			}
		}

		this.start = null;
		this.moveState = null;

		if (this.selectionRectPreview) {
			this.selectionRectPreview = null;
			this.options.onPreview?.(null);
		}

		this.options.onPersist?.();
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

function getShapeOrigin(shape: Shape) {
	if (shape.type === 'rect' || shape.type === 'ellipse') {
		return { x: shape.x, y: shape.y };
	}

	return {
		x1: shape.x1,
		y1: shape.y1,
		x2: shape.x2,
		y2: shape.y2,
	};
}

function hasShapeMoved(shape: Shape, original: ShapeOrigin): boolean {
	if ('x' in original) {
		return (
			(shape.type === 'rect' || shape.type === 'ellipse') &&
			(shape.x !== original.x || shape.y !== original.y)
		);
	}

	return (
		(shape.type === 'line' || shape.type === 'arrow') &&
		(shape.x1 !== original.x1 ||
			shape.y1 !== original.y1 ||
			shape.x2 !== original.x2 ||
			shape.y2 !== original.y2)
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

	const left = Math.min(shape.x1, shape.x2);
	const right = Math.max(shape.x1, shape.x2);
	const top = Math.min(shape.y1, shape.y2);
	const bottom = Math.max(shape.y1, shape.y2);
	const padding = 8;

	return {
		x: left - padding,
		y: top - padding,
		width: right - left + padding * 2,
		height: bottom - top + padding * 2,
	};
}
