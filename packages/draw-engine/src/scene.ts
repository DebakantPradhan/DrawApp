import type { Shape } from "./shapeTypes.js";

export class Scene {
  private shapes: Shape[] = [];

  getShapes(): Shape[] {
    return [...this.shapes];
  }

  addShape(shape: Shape): void {
    this.shapes.push(shape);
  }

  removeShape(id: string): void {
    this.shapes = this.shapes.filter((shape) => shape.id !== id);
  }

  replaceAll(shapes: Shape[]): void {
    this.shapes = [...shapes];
  }

  toJSON(): Shape[] {
        return [...this.shapes];
    }

  // new: hydrate from saved data
  loadShapes(shapes: Shape[]): void {
      this.shapes = Array.isArray(shapes) ? [...shapes] : [];
  }
}