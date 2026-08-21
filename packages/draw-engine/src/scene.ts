import type { RectShape } from "./shape.js";

export class Scene {
  private shapes: RectShape[] = [];

  getShapes(): RectShape[] {
    return [...this.shapes];
  }

  addShape(shape: RectShape): void {
    this.shapes.push(shape);
  }

  removeShape(id: string): void {
    this.shapes = this.shapes.filter((shape) => shape.id !== id);
  }

  replaceAll(shapes: RectShape[]): void {
    this.shapes = [...shapes];
  }
}