import type { Shape } from '@repo/draw-engine/shapeTypes';
import type { Scene } from '@repo/draw-engine/scene';
import type { Tool } from '@repo/draw-engine/tools';
import {
	ArrowTool,
	EllipseTool,
	EraserTool,
	LineTool,
	RectangleTool,
	SelectTool,
} from '@repo/draw-engine/tools';

import type { SelectionPreview, ToolType } from './types';

export type CanvasToolPreview = Shape | SelectionPreview;

export function createCanvasTool(
	type: ToolType,
	scene: Scene,
	callbacks: {
		onPreview?: (preview: CanvasToolPreview | null) => void;
		onSelect?: (ids: string[]) => void;
		onPersist?: () => void;
		onShapeCreated?: (shape : Shape) => void;
		onShapeDeleted?: (id : string) => void;
		onShapesMoved?: (shapes: Shape[]) => void;
	}
): Tool {
	if (type === 'rectangle') {
		return new RectangleTool({
			scene,
			onPreview: (shape) => callbacks.onPreview?.(shape),
			onPersist: () => callbacks.onPersist?.(),
			onShapeCreated : (shape) => callbacks.onShapeCreated?.(shape)
		});
	}

	if (type === 'ellipse') {
		return new EllipseTool({
			scene,
			onPreview: (shape) => callbacks.onPreview?.(shape),
			onPersist: () => callbacks.onPersist?.(),
			onShapeCreated : (shape) => callbacks.onShapeCreated?.(shape)
		});
	}

	if (type === 'line') {
		return new LineTool({
			scene,
			onPreview: (shape) => callbacks.onPreview?.(shape),
			onPersist: () => callbacks.onPersist?.(),
			onShapeCreated : (shape) => callbacks.onShapeCreated?.(shape)
		});
	}

	if (type === 'arrow') {
		return new ArrowTool({
			scene,
			onPreview: (shape) => callbacks.onPreview?.(shape),
			onPersist: () => callbacks.onPersist?.(),
			onShapeCreated : (shape) => callbacks.onShapeCreated?.(shape)
		});
	}

	if (type === 'eraser') {
		return new EraserTool({
			scene,
			onSelectionChange: () => callbacks.onSelect?.([]),
			onPersist: () => callbacks.onPersist?.(),
			onShapeDeleted: (id) => callbacks.onShapeDeleted?.(id)
		});
	}

	return new SelectTool({
		scene,
		onSelect: (ids) => callbacks.onSelect?.(ids),
		onPreview: (preview) => callbacks.onPreview?.(preview),
		onPersist: () => callbacks.onPersist?.(),
		onShapesMoved: (shapes) => callbacks.onShapesMoved?.(shapes),
	});
}
