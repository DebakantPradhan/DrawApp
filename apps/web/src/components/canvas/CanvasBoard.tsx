'use client';

import { useCanvasDrawing } from '@/hooks/useCanvasDrawing';
import { useRef } from 'react';

export function CanvasBoard() {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useCanvasDrawing(canvasRef);

	return <canvas ref={canvasRef} height={1080} width={1920} />;
}
