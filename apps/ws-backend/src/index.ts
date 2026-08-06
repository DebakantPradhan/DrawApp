// apps/ws-backend/src/index.ts
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { WS_JWT_SECRET } from '@repo/zod-validation/config';

interface AuthedSocket extends WebSocket {
  userId?: string;
}

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (ws: AuthedSocket, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const token = url.searchParams.get('token');

  if (!token) {
    ws.close(4001, 'Missing token');
    return;
  }

  try {
    const payload = jwt.verify(token, WS_JWT_SECRET) as { sub: string };
    ws.userId = payload.sub;
  } catch {
    ws.close(4002, 'Invalid or expired token');
    return;
  }

  ws.send(JSON.stringify({ type: 'authenticated', userId: ws.userId }));

  ws.on('message', (data) => {
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(data.toString());
      }
    });
  });
});