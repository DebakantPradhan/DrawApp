import { AuthedWs } from "./types.js";

export interface RoomBroadcaster {
  addToRoom(roomId: number, ws: AuthedWs): void;
  removeFromRoom(roomId: number, ws: AuthedWs): void;
  publish(roomId: number, msg: object, excludeSocket?: AuthedWs): void;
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

  publish(roomId: number, msg: object, excludeSocket?: AuthedWs) {
    const sockets = this.rooms.get(roomId);
    if (!sockets) return;

    const payload = JSON.stringify(msg);

    sockets.forEach((client) => {
      if (client === excludeSocket) return;
      if (client.readyState === client.OPEN) client.send(payload);
    });
  }

  subscribe(_roomId: number) {}
  unsubscribe(_roomId: number) {}
}

export const broadcaster: RoomBroadcaster = new InMemoryBroadcaster();