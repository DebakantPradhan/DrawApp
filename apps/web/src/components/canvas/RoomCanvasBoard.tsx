'use client';

import { useRef } from 'react';

import useCollaborativeCanvas from '@/hooks/room/useCollaborativeCanvas';

type Props = { slug: string };

export default function RoomCanvasBoard({ slug }: Props) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const { setTool, status, error, debug } = useCollaborativeCanvas(slug, canvasRef);

	return (
		<div style={{ width: '100%', height: '100vh', position: 'relative' }}>
			<canvas
				ref={canvasRef}
				style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
			/>
			<div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: '8px' }}>
				<button
					onClick={() => setTool('rectangle')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#374151',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Rectangle
				</button>
				<button
					onClick={() => setTool('ellipse')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#374151',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Ellipse
				</button>
				<button
					onClick={() => setTool('line')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#374151',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Line
				</button>
				<button
					onClick={() => setTool('arrow')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#374151',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Arrow
				</button>
				<button
					onClick={() => setTool('select')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#7c3aed',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Select
				</button>
				<button
					onClick={() => setTool('eraser')}
					style={{
						padding: '8px 12px',
						backgroundColor: '#7c2d12',
						color: '#f3f4f6',
						border: 'none',
						cursor: 'pointer',
					}}
				>
					Eraser
				</button>
			</div>
			{debug && (
				<pre
					style={{
						position: 'absolute',
						top: 12,
						left: 12,
						margin: 0,
						padding: 10,
						color: '#17202a',
						background: 'rgba(255, 255, 255, 0.88)',
						font: '12px/1.45 monospace',
						pointerEvents: 'none',
					}}
				>
					{`CSS:      ${debug.cssWidth} x ${debug.cssHeight}\nBitmap:   ${debug.bitmapWidth} x ${debug.bitmapHeight}\nDPR:      ${debug.dpr.toFixed(2)}\nCamera:   scroll(${debug.camera.scrollX.toFixed(1)}, ${debug.camera.scrollY.toFixed(1)}) zoom ${debug.camera.zoom.toFixed(2)}\nViewport: ${debug.viewport ? `(${debug.viewport.x.toFixed(1)}, ${debug.viewport.y.toFixed(1)}) CSS px` : '-'}\nScene:    ${debug.scene ? `(${debug.scene.x.toFixed(1)}, ${debug.scene.y.toFixed(1)})` : '-'}`}
				</pre>
			)}
			{status !== 'joined' && (
				<div
					style={{
						position: 'absolute',
						top: 12,
						left: 12,
						padding: 8,
						background: '#fff',
					}}
				>
					{status === 'error' || status === 'closed'
						? `Disconnected: ${error ?? status}`
						: 'Connecting…'}
				</div>
			)}
		</div>
	);
}
