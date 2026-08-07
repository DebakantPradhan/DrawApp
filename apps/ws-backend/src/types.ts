import { WebSocket } from "ws";

export interface AuthedWs extends WebSocket {
  userId?: string;
  roomId?: number;
}

// client -> server
export type WsMsg =
  | { type: "join_room"; slug: string }
  | { type: "leave_room"; roomId: number }
  | { type: "chat"; roomId: number; message: string }
  | { type: "draw"; roomId: number; shape: unknown };

// server -> client
export type ServerMsg =
  | { type: "joined"; roomId: number; shapes: { userId: string; shape: unknown }[] }
  | { type: "error"; reason: string }
  | { type: "chat"; roomId: number; message: string; userId: string }
  | { type: "draw"; roomId: number; shape: unknown; userId: string };