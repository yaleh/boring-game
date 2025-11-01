/**
 * Circle utility with collision and distance calculations
 */

import { Point, PointLike } from './Point';
import { Vector2 } from '../math';

export interface CircleLike {
  x: number;
  y: number;
  radius: number;
}

export class Circle {
  public x: number;
  public y: number;
  public radius: number;

  constructor(x: number = 0, y: number = 0, radius: number = 0) {
    this.x = x;
    this.y = y;
    this.radius = radius;
  }

  /**
   * Create from center point and radius
   */
  static fromCenter(center: PointLike, radius: number): Circle {
    return new Circle(center.x, center.y, radius);
  }

  /**
   * Create from two points (diameter)
   */
  static fromDiameter(p1: PointLike, p2: PointLike): Circle {
    const x = (p1.x + p2.x) / 2;
    const y = (p1.y + p2.y) / 2;
    const radius = Math.sqrt(
      Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)
    ) / 2;
    return new Circle(x, y, radius);
  }

  /**
   * Get center point
   */
  get center(): Point {
    return new Point(this.x, this.y);
  }

  /**
   * Set center point
   */
  setCenter(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Check if point is inside circle
   */
  containsPoint(p: PointLike): boolean {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  /**
   * Check if another circle intersects
   */
  intersects(circle: CircleLike): boolean {
    const dx = circle.x - this.x;
    const dy = circle.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < this.radius + circle.radius;
  }

  /**
   * Check if circle contains another circle
   */
  containsCircle(circle: CircleLike): boolean {
    const dx = circle.x - this.x;
    const dy = circle.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance + circle.radius <= this.radius;
  }

  /**
   * Get distance from circle center to point
   */
  distanceToPoint(p: PointLike): number {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get squared distance from circle center to point (faster)
   */
  distanceToPointSq(p: PointLike): number {
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    return dx * dx + dy * dy;
  }

  /**
   * Get tangent points from external point
   */
  getTangentsFromPoint(p: PointLike): { x: number; y: number }[] {
    const dx = this.x - p.x;
    const dy = this.y - p.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);

    if (dist < this.radius) return [];

    const angle = Math.atan2(dy, dx);
    const offset = Math.acos(this.radius / dist);
    const a1 = angle + offset;
    const a2 = angle - offset;

    return [
      { x: this.x + this.radius * Math.cos(a1), y: this.y + this.radius * Math.sin(a1) },
      { x: this.x + this.radius * Math.cos(a2), y: this.y + this.radius * Math.sin(a2) }
    ];
  }

  /**
   * Get circumcircle from three points
   */
  static fromThreePoints(p1: PointLike, p2: PointLike, p3: PointLike): Circle | null {
    const ax = p1.x - p2.x;
    const ay = p1.y - p2.y;
    const bx = p1.x - p3.x;
    const by = p1.y - p3.y;
    const c = p2.x - p3.x;
    const d = p2.y - p3.y;
    const e =
      (p1.x * p1.x - p2.x * p2.x + p1.y * p1.y - p2.y * p2.y) / 2;
    const f =
      (p1.x * p1.x - p3.x * p3.x + p1.y * p1.y - p3.y * p3.y) / 2;
    const det = ax * by - ay * bx;

    if (Math.abs(det) < 0.0001) {
      return null; // Collinear points
    }

    const cx = (e * by - ay * f) / det;
    const cy = (ax * f - e * bx) / det;

    const radius = Math.sqrt(
      Math.pow(cx - p1.x, 2) + Math.pow(cy - p1.y, 2)
    );

    return new Circle(cx, cy, radius);
  }

  /**
   * Get area
   */
  get area(): number {
    return Math.PI * this.radius * this.radius;
  }

  /**
   * Get circumference
   */
  get circumference(): number {
    return 2 * Math.PI * this.radius;
  }

  /**
   * Clone circle
   */
  clone(): Circle {
    return new Circle(this.x, this.y, this.radius);
  }
}
