import { WebSocket } from "ws";

export interface AuthedWs extends WebSocket {
  userId?: string;
  roomId?: number; // numeric Room.id, set after slug lookup
}

export type WsMsg =
  | { type: "join_room"; slug: string }
  | { type: "leave_room"; roomId: number }
  | { type: "chat"; roomId: number; message: string }
  | { type: "draw"; roomId: number; shape: unknown };