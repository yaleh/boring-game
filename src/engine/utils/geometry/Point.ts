/**
 * 2D Point utility
 */

import { Vector2 } from '../math';

export interface PointLike {
  x: number;
  y: number;
}

export class Point {
  public x: number;
  public y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  /**
   * Set coordinates
   */
  set(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Convert to Vector2
   */
  toVector2(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  /**
   * Clone point
   */
  clone(): Point {
    return new Point(this.x, this.y);
  }

  /**
   * Check if point equals another
   */
  equals(p: PointLike, epsilon: number = 0.0001): boolean {
    return Math.abs(this.x - p.x) < epsilon && Math.abs(this.y - p.y) < epsilon;
  }

  /**
   * Get distance to another point
   */
  distanceTo(p: PointLike): number {
    const dx = this.x - p.x;
    const dy = this.y - p.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get squared distance to another point (faster)
   */
  distanceToSq(p: PointLike): number {
    const dx = this.x - p.x;
    const dy = this.y - p.y;
    return dx * dx + dy * dy;
  }
}
