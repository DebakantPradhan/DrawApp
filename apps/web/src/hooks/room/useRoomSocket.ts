import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { ServerMessage } from '@/lib/room/protocol';
import type { Scene } from '@repo/draw-engine';

export function useRoomSocket(
	slug: string,
	sceneRef: RefObject<Scene>,
	redrawRef: RefObject<(() => void) | null>,
	roomIdRef: RefObject<number | null>
) {
	const socketRef = useRef<WebSocket | null>(null);
	const [status, setStatus] = useState<'connecting' | 'joined' | 'error' | 'closed'>(
		'connecting'
	);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		let ws: WebSocket | null = null;

		async function connect() {
			try {
				const res = await fetch('/api/ws-token');
				if (!res.ok) throw new Error('Sign in first, then reload this page.');
				const { token } = (await res.json()) as { token: string };
				if (cancelled) return;

				const created = new WebSocket(
					`${process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:8080'}?token=${encodeURIComponent(token)}`
				);
				ws = created;
				socketRef.current = created;

				created.onopen = () => {
					created.send(JSON.stringify({ type: 'join_room', slug }));
				};

				created.onmessage = (event) => {
					const msg = JSON.parse(event.data) as ServerMessage;

					if (msg.type === 'joined') {
						roomIdRef.current = msg.roomId;
						sceneRef.current.replaceAll(msg.shapes.map((entry) => entry.shape));
						redrawRef.current?.();
						setStatus('joined');
					}

					if (msg.type === 'draw') {
						const exists = sceneRef.current
							.getShapes()
							.some((s) => s.id === msg.shape.id);
						if (!exists) sceneRef.current.addShape(msg.shape);
						redrawRef.current?.();
					}

					if (msg.type === 'update') {
						sceneRef.current.replaceAll(
							sceneRef.current
								.getShapes()
								.map((shape) => (shape.id === msg.shape.id ? msg.shape : shape))
						);
						redrawRef.current?.();
					}

					if (msg.type === 'delete') {
						sceneRef.current.removeShape(msg.shapeId);
						redrawRef.current?.();
					}

					if (msg.type === 'error') {
						setError(msg.reason);
						setStatus('error');
					}
				};

				created.onclose = () => {
					if (!cancelled) setStatus('closed');
				};

				created.onerror = () => {
					if (!cancelled) setError('WebSocket connection error');
				};

				if (cancelled) created.close();
			} catch (err) {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : 'Failed to connect');
					setStatus('error');
				}
			}
		}

		void connect();

		return () => {
			cancelled = true;
			ws?.close();
			socketRef.current = null;
		};
	}, [slug]);

	return { socketRef, status, error };
}
