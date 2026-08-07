import { AuthedWs } from "./types.js";

export interface RoomBroadcaster {
  addToRoom(roomId: number, ws: AuthedWs): void;
  removeFromRoom(roomId: number, ws: AuthedWs): void;
  publish(roomId: number, msg: object, excludeUserId?: string): void;
  subscribe(roomId: number): void;
  unsubscribe(roomId: number): void;
}

class InMemoryBroadcaster implements RoomBroadcaster {
  private rooms = new Map<number, Set<AuthedWs>>();

  addToRoom(roomId: number, ws: AuthedWs) {
    if (!this.rooms.has(roomId)) this.rooms.set(roomId, new Set());
    this.rooms.get(roomId)!.add(ws);
  }

  removeFromRoom(roomId: number, ws: AuthedWs) {
    this.rooms.get(roomId)?.delete(ws);
    if (this.rooms.get(roomId)?.size === 0) this.rooms.delete(roomId);
  }

  publish(roomId: number, msg: object, excludeUserId?: string) {
    const sockets = this.rooms.get(roomId);
    if (!sockets) return;
    const payload = JSON.stringify(msg);
    sockets.forEach((ws) => {
      if (ws.userId !== excludeUserId && ws.readyState === ws.OPEN) {
        ws.send(payload);
      }
    });
  }

  subscribe(_roomId: number) {}
  unsubscribe(_roomId: number) {}
}

export const broadcaster: RoomBroadcaster = new InMemoryBroadcaster();