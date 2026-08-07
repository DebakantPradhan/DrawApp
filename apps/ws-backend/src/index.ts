import { WebSocketServer } from "ws";
import { AuthedWs, WsMsg } from "./types.js";
import { verifyToken, getTokenFromUrl } from "./auth.js";
import { broadcaster } from "./broadcaster.js";
import { getRoomIdBySlug } from "./roomAccess.js";
import { prismaClient } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8080 });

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
      return;
    }

    switch (msg.type) {
      case "join_room": {
        const roomId = await getRoomIdBySlug(msg.slug);
        if (!roomId) return; // room doesn't exist, silently drop (or send error msg)
        ws.roomId = roomId;
        broadcaster.addToRoom(roomId, ws);
        broadcaster.subscribe(roomId);
        break;
      }

      case "leave_room": {
        broadcaster.removeFromRoom(msg.roomId, ws);
        ws.roomId = undefined;
        break;
      }

      case "chat": {
        if (ws.roomId !== msg.roomId) return; // must be joined to this exact room
        await prismaClient.chat.create({
          data: {
            roomId: msg.roomId,
            message: msg.message,
            userId: ws.userId!,
          },
        });
        broadcaster.publish(msg.roomId, msg, ws.userId);
        break;
      }

      case "draw": {
        if (ws.roomId !== msg.roomId) return;
        broadcaster.publish(msg.roomId, msg, ws.userId);
        break;
      }
    }
  });

  ws.on("close", () => {
    if (ws.roomId) broadcaster.removeFromRoom(ws.roomId, ws);
  });
});

console.log("ws-backend listening on 8080");