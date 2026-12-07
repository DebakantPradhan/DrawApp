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

async function handleMessage(ws: AuthedWs, raw: import("ws").RawData) {
  let msg: WsMsg;
  try {
    msg = JSON.parse(raw.toString());
  } catch {
    send(ws, { type: "error", reason: "invalid json" });
    return;
  }

  switch (msg.type) {
    case "join_room": {
      if (typeof msg.slug !== "string" || msg.slug.trim() === "") {
        send(ws, { type: "error", reason: "invalid slug" });
        return;
      }

      const roomId = await getRoomIdBySlug(msg.slug);
      if (!roomId) {
        send(ws, { type: "error", reason: "room not found" });
        return;
      }

      ws.roomId = roomId;
      broadcaster.addToRoom(roomId, ws);
      broadcaster.subscribe(roomId);

      const shapes = await getShapesForRoom(roomId);
      send(ws, { type: "joined", roomId, shapes });
      break;
    }

    case "leave_room": {
      if (ws.roomId !== msg.roomId) {
        send(ws, { type: "error", reason: "not joined to this room" });
        return;
      }
      broadcaster.removeFromRoom(msg.roomId, ws);
      ws.roomId = undefined;
      break;
    }

    case "chat": {
      if (ws.roomId !== msg.roomId) {
        send(ws, { type: "error", reason: "not joined to this room" });
        return;
      }
      broadcaster.publish(
        msg.roomId,
        { type: "chat", roomId: msg.roomId, message: msg.message, userId: ws.userId! },
        ws
      );
      break;
    }

    case "draw": {
      if (ws.roomId !== msg.roomId) {
        send(ws, { type: "error", reason: "not joined to this room" });
        return;
      }

      const shape = msg.shape as { id?: unknown } | null;
      if (!shape || typeof shape.id !== "string") {
        send(ws, { type: "error", reason: "shape.id missing" });
        return;
      }
      const shapeId = shape.id;

      await prismaClient.shape.upsert({
        where: { roomId_shapeId: { roomId: msg.roomId, shapeId } },
        create: {
          roomId: msg.roomId,
          userId: ws.userId!,
          shapeId,
          data: msg.shape as any,
        },
        update: {},
      });

      broadcaster.publish(
        msg.roomId,
        { type: "draw", roomId: msg.roomId, shape: msg.shape, userId: ws.userId! },
        ws
      );
      break;
    }

    case "update": {
      if (ws.roomId !== msg.roomId) {
        send(ws, { type: "error", reason: "not joined to this room" });
        return;
      }

      const shape = msg.shape as { id?: unknown } | null;
      if (!shape || typeof shape.id !== "string") {
        send(ws, { type: "error", reason: "shape.id missing" });
        return;
      }

      const { count } = await prismaClient.shape.updateMany({
        where: { roomId: msg.roomId, shapeId: shape.id },
        data: { data: msg.shape as any },
      });

      if (count === 0) {
        send(ws, { type: "error", reason: "shape not found" });
        return;
      }

      broadcaster.publish(
        msg.roomId,
        { type: "update", roomId: msg.roomId, shape: msg.shape, userId: ws.userId! },
        ws
      );
      break;
    }

    case "delete": {
      if (ws.roomId !== msg.roomId) {
        send(ws, { type: "error", reason: "not joined to this room" });
        return;
      }

      if (typeof msg.shapeId !== "string") {
        send(ws, { type: "error", reason: "invalid shapeId" });
        return;
      }

      const { count } = await prismaClient.shape.deleteMany({
        where: { roomId: msg.roomId, shapeId: msg.shapeId },
      });

      if (count > 0) {
        broadcaster.publish(
          msg.roomId,
          { type: "delete", roomId: msg.roomId, shapeId: msg.shapeId, userId: ws.userId! },
          ws
        );
      }
      break;
    }
  }
}

wss.on("connection", (ws: AuthedWs, req) => {
  const token = getTokenFromUrl(req.url);
  const decoded = verifyToken(token);

  if (!decoded) {
    ws.close(4001, "unauthorized");
    return;
  }
  ws.userId = decoded.userId;

  let queue = Promise.resolve();

  ws.on("message", (raw) => {
    queue = queue
      .then(() => handleMessage(ws, raw))
      .catch((err) => {
        console.error("[ws] message handler failed:", err);
        send(ws, { type: "error", reason: "internal error" });
      });
  });

  ws.on("close", () => {
    if (ws.roomId) broadcaster.removeFromRoom(ws.roomId, ws);
  });
});

// wss.on("connection", (ws: AuthedWs, req) => {
//   const token = getTokenFromUrl(req.url);
//   const decoded = verifyToken(token);

//   if (!decoded) {
//     ws.close(4001, "unauthorized");
//     return;
//   }
//   ws.userId = decoded.userId;

//   ws.on("message", async (raw) => {
//     let msg: WsMsg;
//     try {
//       msg = JSON.parse(raw.toString());
//     } catch {
//       send(ws, { type: "error", reason: "invalid json" });
//       return;
//     }

//     switch (msg.type) {
//       case "join_room": {
//         const roomId = await getRoomIdBySlug(msg.slug);
//         if (!roomId) {
//           send(ws, { type: "error", reason: "room not found" });
//           return;
//         }
//         ws.roomId = roomId;
//         broadcaster.addToRoom(roomId, ws);
//         broadcaster.subscribe(roomId);

//         const shapes = await getShapesForRoom(roomId);
//         send(ws, { type: "joined", roomId, shapes }); // ack + replay existing drawing
//         break;
//       }

//       case "leave_room": {
//         broadcaster.removeFromRoom(msg.roomId, ws);
//         ws.roomId = undefined;
//         break;
//       }

//       case "chat": {
//         if (ws.roomId !== msg.roomId) {
//           send(ws, { type: "error", reason: "not joined to this room" });
//           return;
//         }
//         // memory-only broadcast, no persist (per decision — chat is non-core. Removed db insert for chat)
//         broadcaster.publish(msg.roomId, { type: "chat", roomId: msg.roomId, message: msg.message, userId: ws.userId! }, ws);
//         break;
//       }

//       case "draw": {
//         if (ws.roomId !== msg.roomId) {
//           send(ws, { type: "error", reason: "not joined to this room" });
//           return;
//         }
//         await prismaClient.shape.create({
//           data: { roomId: msg.roomId, userId: ws.userId!, data: msg.shape as any },
//         });
//         broadcaster.publish(msg.roomId, { type: "draw", roomId: msg.roomId, shape: msg.shape, userId: ws.userId! }, ws);
//         break;
//       }
//     }
//   });

//   ws.on("close", () => {
//     if (ws.roomId) broadcaster.removeFromRoom(ws.roomId, ws);
//   });
// });

console.log("ws-backend listening on 8080");
