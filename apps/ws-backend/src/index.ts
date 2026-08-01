import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';
import "dotenv/config";

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', function connection(ws, req) {
	ws.on('error', console.error);

	// Parse token from query string: ws://host:8080/?token=...
	const fullUrl =
		req && req.url ? new URL(req.url, `http://${req.headers.host || 'localhost'}`) : null;
	const token = fullUrl?.searchParams.get('token');

	if (!token) {
		// Close with a custom code and reason if token is missing
		ws.close(4001, 'Missing token');
		return;
	}

	try {
		const payload: any = jwt.verify(token, process.env.WS_JWT_SECRET || 'dev-ws-secret');
		// Attach the authenticated user id to the socket for later use
		(ws as any).userId = payload.sub;
	} catch (err) {
		ws.close(4002, 'Invalid token');
		return;
	}

	ws.on('message', function message(data) {
		console.log('received from', (ws as any).userId, ': %s', data);

		// Broadcast to other connected clients in this simple example
		wss.clients.forEach((client) => {
			if (client !== ws && client.readyState === (client as any).OPEN) {
				client.send(data.toString());
			}
		});
	});

	ws.send(JSON.stringify({ hello: 'connected', userId: (ws as any).userId }));
});
