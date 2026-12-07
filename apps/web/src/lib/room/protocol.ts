import type { Shape } from '@repo/draw-engine/shapeTypes';

export type ClientMessage =
  | { type: 'join_room'; slug: string }
  | { type: 'draw'; roomId: number; shape: Shape }
  | { type: 'update'; roomId: number; shape: Shape }
  | { type: 'delete'; roomId: number; shapeId: string };

export type ServerMessage =
  | { type: 'joined'; roomId: number; shapes: { userId: string; shape: Shape }[] }
  | { type: 'draw'; roomId: number; shape: Shape; userId: string }
  | { type: 'update'; roomId: number; shape: Shape; userId: string }
  | { type: 'delete'; roomId: number; shapeId: string; userId: string }
  | { type: 'chat'; roomId: number; message: string; userId: string }
  | { type: 'error'; reason: string };
