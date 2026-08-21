'use client';

import { CanvasBoard } from '@/components/canvas/CanvasBoard';
import { useEffect, useRef, useState } from 'react';



export default function CanvasPage() {
	// const canvasRef = useRef<HTMLCanvasElement>(null);
	

	// return <canvas ref={canvasRef} height={1080} width={1920} />;
	return <CanvasBoard />;

}
