export type ScenePoint = {
  x: number;
  y: number;
};

export interface Tool {
  onPointerDown(point: ScenePoint): void;
  onPointerMove(point: ScenePoint): void;
  onPointerUp(point: ScenePoint): void;
}