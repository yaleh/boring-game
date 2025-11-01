/**
 * Axis-aligned rectangle utility
 */

import { Point, PointLike } from './Point';

export interface RectangleLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class Rectangle {
  public x: number;
  public y: number;
  public width: number;
  public height: number;

  constructor(
    x: number = 0,
    y: number = 0,
    width: number = 0,
    height: number = 0
  ) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }

  /**
   * Create from corners
   */
  static fromCorners(p1: PointLike, p2: PointLike): Rectangle {
    const x = Math.min(p1.x, p2.x);
    const y = Math.min(p1.y, p2.y);
    const width = Math.abs(p2.x - p1.x);
    const height = Math.abs(p2.y - p1.y);
    return new Rectangle(x, y, width, height);
  }

  /**
   * Create from center and size
   */
  static fromCenter(
    centerX: number,
    centerY: number,
    width: number,
    height: number
  ): Rectangle {
    return new Rectangle(
      centerX - width / 2,
      centerY - height / 2,
      width,
      height
    );
  }

  /**
   * Get left edge
   */
  get left(): number {
    return this.x;
  }

  /**
   * Get right edge
   */
  get right(): number {
    return this.x + this.width;
  }

  /**
   * Get top edge
   */
  get top(): number {
    return this.y;
  }

  /**
   * Get bottom edge
   */
  get bottom(): number {
    return this.y + this.height;
  }

  /**
   * Get center point
   */
  get center(): Point {
    return new Point(this.x + this.width / 2, this.y + this.height / 2);
  }

  /**
   * Get top-left corner
   */
  get topLeft(): Point {
    return new Point(this.left, this.top);
  }

  /**
   * Get top-right corner
   */
  get topRight(): Point {
    return new Point(this.right, this.top);
  }

  /**
   * Get bottom-left corner
   */
  get bottomLeft(): Point {
    return new Point(this.left, this.bottom);
  }

  /**
   * Get bottom-right corner
   */
  get bottomRight(): Point {
    return new Point(this.right, this.bottom);
  }

  /**
   * Set position (top-left)
   */
  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Set size
   */
  setSize(width: number, height: number): this {
    this.width = width;
    this.height = height;
    return this;
  }

  /**
   * Check if point is inside rectangle
   */
  containsPoint(p: PointLike): boolean {
    return (
      p.x >= this.left &&
      p.x <= this.right &&
      p.y >= this.top &&
      p.y <= this.bottom
    );
  }

  /**
   * Check if another rectangle intersects
   */
  intersects(rect: RectangleLike): boolean {
    return !(
      this.right < rect.x ||
      this.left > rect.x + rect.width ||
      this.bottom < rect.y ||
      this.top > rect.y + rect.height
    );
  }

  /**
   * Check if rectangle completely contains another
   */
  contains(rect: RectangleLike): boolean {
    return (
      rect.x >= this.left &&
      rect.x + rect.width <= this.right &&
      rect.y >= this.top &&
      rect.y + rect.height <= this.bottom
    );
  }

  /**
   * Get intersection with another rectangle
   */
  intersection(rect: RectangleLike): Rectangle | null {
    const left = Math.max(this.left, rect.x);
    const right = Math.min(this.right, rect.x + rect.width);
    const top = Math.max(this.top, rect.y);
    const bottom = Math.min(this.bottom, rect.y + rect.height);

    if (left < right && top < bottom) {
      return new Rectangle(left, top, right - left, bottom - top);
    }

    return null;
  }

  /**
   * Union with another rectangle
   */
  union(rect: RectangleLike): Rectangle {
    const left = Math.min(this.left, rect.x);
    const right = Math.max(this.right, rect.x + rect.width);
    const top = Math.min(this.top, rect.y);
    const bottom = Math.max(this.bottom, rect.y + rect.height);

    return new Rectangle(left, top, right - left, bottom - top);
  }

  /**
   * Inflate rectangle
   */
  inflate(x: number, y: number): this {
    this.x -= x;
    this.y -= y;
    this.width += x * 2;
    this.height += y * 2;
    return this;
  }

  /**
   * Deflate rectangle
   */
  deflate(x: number, y: number): this {
    return this.inflate(-x, -y);
  }

  /**
   * Get distance to point
   */
  distanceToPoint(p: PointLike): number {
    const dx = Math.max(this.left - p.x, 0, p.x - this.right);
    const dy = Math.max(this.top - p.y, 0, p.y - this.bottom);
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get area
   */
  get area(): number {
    return this.width * this.height;
  }

  /**
   * Get perimeter
   */
  get perimeter(): number {
    return 2 * (this.width + this.height);
  }

  /**
   * Clone rectangle
   */
  clone(): Rectangle {
    return new Rectangle(this.x, this.y, this.width, this.height);
  }
}
