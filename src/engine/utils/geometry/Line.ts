/**
 * 2D Line utility with intersection and distance calculations
 */

import { Point, PointLike } from './Point';

export interface LineLike {
  start: PointLike;
  end: PointLike;
}

export class Line {
  public start: Point;
  public end: Point;

  constructor(
    start: PointLike = { x: 0, y: 0 },
    end: PointLike = { x: 0, y: 0 }
  ) {
    this.start = new Point(start.x, start.y);
    this.end = new Point(end.x, end.y);
  }

  /**
   * Create line from two points
   */
  static fromPoints(a: PointLike, b: PointLike): Line {
    return new Line(a, b);
  }

  /**
   * Create horizontal line
   */
  static horizontal(x1: number, x2: number, y: number): Line {
    return new Line({ x: x1, y }, { x: x2, y });
  }

  /**
   * Create vertical line
   */
  static vertical(x: number, y1: number, y2: number): Line {
    return new Line({ x, y: y1 }, { x, y: y2 });
  }

  /**
   * Get line length
   */
  length(): number {
    return this.start.distanceTo(this.end);
  }

  /**
   * Get squared length
   */
  lengthSq(): number {
    return this.start.distanceToSq(this.end);
  }

  /**
   * Get line direction (normalized)
   */
  direction(): { x: number; y: number } {
    const dx = this.end.x - this.start.x;
    const dy = this.end.y - this.start.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    return len > 0 ? { x: dx / len, y: dy / len } : { x: 0, y: 0 };
  }

  /**
   * Calculate perpendicular distance from point to line
   */
  distanceToPoint(p: PointLike): number {
    const A = p.x - this.start.x;
    const B = p.y - this.start.y;
    const C = this.end.x - this.start.x;
    const D = this.end.y - this.start.y;

    const dot = A * C + B * D;
    const lenSq = C * C + D * D;

    let t = lenSq !== 0 ? dot / lenSq : -1;

    t = Math.max(0, Math.min(1, t));

    const xx = this.start.x + C * t;
    const yy = this.start.y + D * t;

    const dx = p.x - xx;
    const dy = p.y - yy;

    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Check if line intersects another line
   */
  intersects(line: LineLike): boolean {
    return this.getIntersection(line) !== null;
  }

  /**
   * Get intersection point with another line
   */
  getIntersection(line: LineLike): Point | null {
    const x1 = this.start.x;
    const y1 = this.start.y;
    const x2 = this.end.x;
    const y2 = this.end.y;
    const x3 = line.start.x;
    const y3 = line.start.y;
    const x4 = line.end.x;
    const y4 = line.end.y;

    const denominator = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);

    if (Math.abs(denominator) < 0.0001) {
      return null; // Lines are parallel
    }

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denominator;
    const u = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / denominator;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return new Point(
        x1 + t * (x2 - x1),
        y1 + t * (y2 - y1)
      );
    }

    return null; // No intersection
  }

  /**
   * Get angle of line in radians
   */
  angle(): number {
    return Math.atan2(this.end.y - this.start.y, this.end.x - this.start.x);
  }

  /**
   * Get midpoint
   */
  midpoint(): Point {
    return new Point(
      (this.start.x + this.end.x) / 2,
      (this.start.y + this.end.y) / 2
    );
  }
}
