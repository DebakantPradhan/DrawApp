import { WebSocketServer } from "ws";
import { AuthedWs, WsMsg, ServerMsg } from "./types.js";
import { verifyToken, getTokenFromUrl } from "./auth.js";
import { broadcaster } from "./broadcaster.js";
import { getRoomIdBySlug, getShapesForRoom } from "./roomAccess.js";
import { prismaClient } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8080 });

function send(ws: AuthedWs, msg: ServerMsg) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

wss.on("connection", (ws: AuthedWs, req) => {
  const token = getTokenFromUrl(req.url);
  const decoded = verifyToken(token);

  if (!decoded) {
    ws.close(4001, "unauthorized");
    return;
  }
  ws.userId = decoded.userId;

  ws.on("message", async (raw) => {
    let msg: WsMsg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      send(ws, { type: "error", reason: "invalid json" });
      return;
    }

    switch (msg.type) {
      case "join_room": {
        const roomId = await getRoomIdBySlug(msg.slug);
        if (!roomId) {
          send(ws, { type: "error", reason: "room not found" });
          return;
        }
        ws.roomId = roomId;
        broadcaster.addToRoom(roomId, ws);
        broadcaster.subscribe(roomId);

        const shapes = await getShapesForRoom(roomId);
        send(ws, { type: "joined", roomId, shapes }); // ack + replay existing drawing
        break;
      }

      case "leave_room": {
        broadcaster.removeFromRoom(msg.roomId, ws);
        ws.roomId = undefined;
        break;
      }

      case "chat": {
        if (ws.roomId !== msg.roomId) {
          send(ws, { type: "error", reason: "not joined to this room" });
          return;
        }
        // memory-only broadcast, no persist (per decision — chat is non-core. Removed db insert for chat)
        broadcaster.publish(msg.roomId, { type: "chat", roomId: msg.roomId, message: msg.message, userId: ws.userId! }, ws.userId);
        break;
      }

      case "draw": {
        if (ws.roomId !== msg.roomId) {
          send(ws, { type: "error", reason: "not joined to this room" });
          return;
        }
        await prismaClient.shape.create({
          data: { roomId: msg.roomId, userId: ws.userId!, data: msg.shape as any },
        });
        broadcaster.publish(msg.roomId, { type: "draw", roomId: msg.roomId, shape: msg.shape, userId: ws.userId! }, ws.userId);
        break;
      }
    }
  });

  ws.on("close", () => {
    if (ws.roomId) broadcaster.removeFromRoom(ws.roomId, ws);
  });
});

console.log("ws-backend listening on 8080");