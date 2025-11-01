/**
 * Polygon utility with point-in-polygon and intersection tests
 */

import { Point, PointLike } from './Point';
import { Rectangle } from './Rectangle';
import { Circle } from './Circle';

export interface PolygonLike {
  points: PointLike[];
}

export class Polygon {
  public points: Point[];

  constructor(points: PointLike[] = []) {
    this.points = points.map(p => new Point(p.x, p.y));
  }

  /**
   * Create regular polygon
   */
  static regular(
    centerX: number,
    centerY: number,
    radius: number,
    sides: number
  ): Polygon {
    const points: PointLike[] = [];
    const angleStep = (Math.PI * 2) / sides;

    for (let i = 0; i < sides; i++) {
      const angle = i * angleStep - Math.PI / 2;
      points.push({
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius
      });
    }

    return new Polygon(points);
  }

  /**
   * Create rectangle polygon
   */
  static rectangle(x: number, y: number, width: number, height: number): Polygon {
    return new Polygon([
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ]);
  }

  /**
   * Get number of vertices
   */
  get vertexCount(): number {
    return this.points.length;
  }

  /**
   * Get centroid
   */
  get centroid(): Point {
    let x = 0;
    let y = 0;

    for (const point of this.points) {
      x += point.x;
      y += point.y;
    }

    return new Point(x / this.points.length, y / this.points.length);
  }

  /**
   * Check if point is inside polygon (ray casting)
   */
  containsPoint(p: PointLike): boolean {
    let inside = false;

    for (let i = 0, j = this.points.length - 1; i < this.points.length; j = i++) {
      const xi = this.points[i].x;
      const yi = this.points[i].y;
      const xj = this.points[j].x;
      const yj = this.points[j].y;

      const intersect =
        yi > p.y !== yj > p.y &&
        p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi;

      if (intersect) {
        inside = !inside;
      }
    }

    return inside;
  }

  /**
   * Check if polygon intersects another polygon
   */
  intersects(polygon: Polygon): boolean {
    // Check if any edge of one polygon intersects with any edge of the other
    for (let i = 0; i < this.points.length; i++) {
      const a1 = this.points[i];
      const a2 = this.points[(i + 1) % this.points.length];

      for (let j = 0; j < polygon.points.length; j++) {
        const b1 = polygon.points[j];
        const b2 = polygon.points[(j + 1) % polygon.points.length];

        const intersection = this.getLineIntersection(a1, a2, b1, b2);
        if (intersection) {
          return true;
        }
      }
    }

    // Check if one polygon is completely inside the other
    if (this.containsPoint(polygon.points[0])) {
      return true;
    }
    if (polygon.containsPoint(this.points[0])) {
      return true;
    }

    return false;
  }

  /**
   * Check if polygon intersects rectangle
   */
  intersectsRectangle(rect: Rectangle): boolean {
    // First check if any polygon point is in the rectangle
    for (const point of this.points) {
      if (rect.containsPoint(point)) {
        return true;
      }
    }

    // Check if any rectangle corner is in the polygon
    const corners = [
      rect.topLeft,
      rect.topRight,
      rect.bottomRight,
      rect.bottomLeft
    ];

    for (const corner of corners) {
      if (this.containsPoint(corner)) {
        return true;
      }
    }

    // Check edge intersections
    for (let i = 0; i < this.points.length; i++) {
      const a1 = this.points[i];
      const a2 = this.points[(i + 1) % this.points.length];

      // Check against rectangle edges
      const edges = [
        [rect.topLeft, rect.topRight],
        [rect.topRight, rect.bottomRight],
        [rect.bottomRight, rect.bottomLeft],
        [rect.bottomLeft, rect.topLeft]
      ];

      for (const [b1, b2] of edges) {
        if (this.getLineIntersection(a1, a2, b1, b2)) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Check if polygon intersects circle
   */
  intersectsCircle(circle: Circle): boolean {
    // Check if circle center is in polygon
    if (this.containsPoint(circle)) {
      return true;
    }

    // Check if any edge intersects the circle
    for (let i = 0; i < this.points.length; i++) {
      const a = this.points[i];
      const b = this.points[(i + 1) % this.points.length];

      if (this.getLineCircleIntersection(a, b, circle)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get bounding box
   */
  getBoundingBox(): Rectangle {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const point of this.points) {
      if (point.x < minX) minX = point.x;
      if (point.y < minY) minY = point.y;
      if (point.x > maxX) maxX = point.x;
      if (point.y > maxY) maxY = point.y;
    }

    return new Rectangle(minX, minY, maxX - minX, maxY - minY);
  }

  /**
   * Get area (shoelace formula)
   */
  get area(): number {
    let sum = 0;
    const n = this.points.length;

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      sum += this.points[i].x * this.points[j].y;
      sum -= this.points[j].x * this.points[i].y;
    }

    return Math.abs(sum) / 2;
  }

  /**
   * Helper: Line-line intersection
   */
  private getLineIntersection(
    a1: PointLike,
    a2: PointLike,
    b1: PointLike,
    b2: PointLike
  ): Point | null {
    const x1 = a1.x;
    const y1 = a1.y;
    const x2 = a2.x;
    const y2 = a2.y;
    const x3 = b1.x;
    const y3 = b1.y;
    const x4 = b2.x;
    const y4 = b2.y;

    const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);

    if (Math.abs(denom) < 0.0001) {
      return null;
    }

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return new Point(
        x1 + t * (x2 - x1),
        y1 + t * (y2 - y1)
      );
    }

    return null;
  }

  /**
   * Helper: Line-circle intersection
   */
  private getLineCircleIntersection(
    p1: PointLike,
    p2: PointLike,
    circle: Circle
  ): boolean {
    const d = { x: p2.x - p1.x, y: p2.y - p1.y };
    const f = { x: p1.x - circle.x, y: p1.y - circle.y };

    const a = d.x * d.x + d.y * d.y;
    const b = 2 * (f.x * d.x + f.y * d.y);
    const c = f.x * f.x + f.y * f.y - circle.radius * circle.radius;

    const discriminant = b * b - 4 * a * c;

    if (discriminant < 0) {
      return false;
    }

    const sqrtDiscriminant = Math.sqrt(discriminant);
    const t1 = (-b - sqrtDiscriminant) / (2 * a);
    const t2 = (-b + sqrtDiscriminant) / (2 * a);

    return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1);
  }

  /**
   * Clone polygon
   */
  clone(): Polygon {
    return new Polygon(this.points);
  }
}
