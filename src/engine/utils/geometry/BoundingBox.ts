/**
 * Bounding box utilities for collision detection optimization
 */

import { Rectangle } from './Rectangle';
import { Point, PointLike } from './Point';
import { Circle } from './Circle';
import { Vector2 } from '../math';

export interface BoundingBoxLike {
  min: PointLike;
  max: PointLike;
}

export class BoundingBox {
  public min: Point;
  public max: Point;

  constructor(
    min: PointLike = { x: Infinity, y: Infinity },
    max: PointLike = { x: -Infinity, y: -Infinity }
  ) {
    this.min = new Point(min.x, min.y);
    this.max = new Point(max.x, max.y);
  }

  /**
   * Create from points
   */
  static fromPoints(points: PointLike[]): BoundingBox {
    const box = new BoundingBox();

    for (const point of points) {
      box.include(point);
    }

    return box;
  }

  /**
   * Create from circle
   */
  static fromCircle(circle: Circle): BoundingBox {
    return new BoundingBox(
      { x: circle.x - circle.radius, y: circle.y - circle.radius },
      { x: circle.x + circle.radius, y: circle.y + circle.radius }
    );
  }

  /**
   * Create from rectangle
   */
  static fromRectangle(rect: Rectangle): BoundingBox {
    return new BoundingBox(
      { x: rect.left, y: rect.top },
      { x: rect.right, y: rect.bottom }
    );
  }

  /**
   * Create empty bounding box
   */
  static empty(): BoundingBox {
    return new BoundingBox();
  }

  /**
   * Include a point in the bounding box
   */
  include(point: PointLike): this {
    this.min.x = Math.min(this.min.x, point.x);
    this.min.y = Math.min(this.min.y, point.y);
    this.max.x = Math.max(this.max.x, point.x);
    this.max.y = Math.max(this.max.y, point.y);
    return this;
  }

  /**
   * Union with another bounding box
   */
  union(box: BoundingBoxLike): this {
    this.min.x = Math.min(this.min.x, box.min.x);
    this.min.y = Math.min(this.min.y, box.min.y);
    this.max.x = Math.max(this.max.x, box.max.x);
    this.max.y = Math.max(this.max.y, box.max.y);
    return this;
  }

  /**
   * Check if point is inside bounding box
   */
  containsPoint(p: PointLike): boolean {
    return (
      p.x >= this.min.x &&
      p.x <= this.max.x &&
      p.y >= this.min.y &&
      p.y <= this.max.y
    );
  }

  /**
   * Check if another bounding box intersects
   */
  intersects(box: BoundingBoxLike): boolean {
    return !(
      this.max.x < box.min.x ||
      this.min.x > box.max.x ||
      this.max.y < box.min.y ||
      this.min.y > box.max.y
    );
  }

  /**
   * Check if bounding box completely contains another
   */
  contains(box: BoundingBoxLike): boolean {
    return (
      this.min.x <= box.min.x &&
      this.max.x >= box.max.x &&
      this.min.y <= box.min.y &&
      this.max.y >= box.max.y
    );
  }

  /**
   * Get center point
   */
  get center(): Point {
    return new Point(
      (this.min.x + this.max.x) / 2,
      (this.min.y + this.max.y) / 2
    );
  }

  /**
   * Get size
   */
  get size(): Vector2 {
    return new Vector2(
      this.max.x - this.min.x,
      this.max.y - this.min.y
    );
  }

  /**
   * Get volume (area for 2D)
   */
  get volume(): number {
    const size = this.size;
    return size.x * size.y;
  }

  /**
   * Check if bounding box is empty
   */
  get isEmpty(): boolean {
    return this.min.x > this.max.x || this.min.y > this.max.y;
  }

  /**
   * Inflate bounding box
   */
  inflate(x: number, y: number): this {
    this.min.x -= x;
    this.min.y -= y;
    this.max.x += x;
    this.max.y += y;
    return this;
  }

  /**
   * Clone bounding box
   */
  clone(): BoundingBox {
    return new BoundingBox(this.min, this.max);
  }

  /**
   * Convert to rectangle
   */
  toRectangle(): Rectangle {
    return new Rectangle(
      this.min.x,
      this.min.y,
      this.max.x - this.min.x,
      this.max.y - this.min.y
    );
  }

  /**
   * Check if intersects with circle
   */
  intersectsCircle(circle: Circle): boolean {
    const dx = circle.x - Math.max(this.min.x, Math.min(circle.x, this.max.x));
    const dy = circle.y - Math.max(this.min.y, Math.min(circle.y, this.max.y));
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  /**
   * Get distance from point to bounding box
   */
  distanceToPoint(p: PointLike): number {
    const dx = Math.max(this.min.x - p.x, 0, p.x - this.max.x);
    const dy = Math.max(this.min.y - p.y, 0, p.y - this.max.y);
    return Math.sqrt(dx * dx + dy * dy);
  }
}
