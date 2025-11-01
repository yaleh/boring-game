/**
 * High-performance 2D vector operations optimized for 60fps gaming
 * Zero-allocation design for critical path operations
 */

export interface Vector2Like {
  x: number;
  y: number;
}

export class Vector2 {
  public x: number;
  public y: number;

  constructor(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
  }

  /**
   * Create vector from angle and magnitude
   */
  static fromAngle(angle: number, magnitude: number = 1): Vector2 {
    return new Vector2(
      Math.cos(angle) * magnitude,
      Math.sin(angle) * magnitude
    );
  }

  /**
   * Zero vector
   */
  static get zero(): Vector2 {
    return new Vector2(0, 0);
  }

  /**
   * One vector
   */
  static get one(): Vector2 {
    return new Vector2(1, 1);
  }

  /**
   * Up vector
   */
  static get up(): Vector2 {
    return new Vector2(0, -1);
  }

  /**
   * Down vector
   */
  static get down(): Vector2 {
    return new Vector2(0, 1);
  }

  /**
   * Left vector
   */
  static get left(): Vector2 {
    return new Vector2(-1, 0);
  }

  /**
   * Right vector
   */
  static get right(): Vector2 {
    return new Vector2(1, 0);
  }

  /**
   * Set vector components in-place (zero allocation)
   */
  set(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Copy from another vector (zero allocation)
   */
  copy(v: Vector2Like): this {
    this.x = v.x;
    this.y = v.y;
    return this;
  }

  /**
   * Add another vector
   */
  add(v: Vector2Like): this {
    this.x += v.x;
    this.y += v.y;
    return this;
  }

  /**
   * Subtract another vector
   */
  subtract(v: Vector2Like): this {
    this.x -= v.x;
    this.y -= v.y;
    return this;
  }

  /**
   * Multiply by scalar
   */
  multiplyScalar(s: number): this {
    this.x *= s;
    this.y *= s;
    return this;
  }

  /**
   * Divide by scalar
   */
  divideScalar(s: number): this {
    this.x /= s;
    this.y /= s;
    return this;
  }

  /**
   * Scale components
   */
  scale(v: Vector2Like): this {
    this.x *= v.x;
    this.y *= v.y;
    return this;
  }

  /**
   * Calculate magnitude (length)
   */
  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  /**
   * Calculate squared magnitude (faster, no sqrt)
   */
  magnitudeSq(): number {
    return this.x * this.x + this.y * this.y;
  }

  /**
   * Calculate distance to another vector
   */
  distanceTo(v: Vector2Like): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Calculate squared distance to another vector (faster)
   */
  distanceToSq(v: Vector2Like): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    return dx * dx + dy * dy;
  }

  /**
   * Normalize to unit vector
   */
  normalize(): this {
    const mag = this.magnitude();
    if (mag > 0) {
      this.divideScalar(mag);
    }
    return this;
  }

  /**
   * Get normalized version without modifying original
   */
  normalized(): Vector2 {
    const mag = this.magnitude();
    if (mag > 0) {
      return new Vector2(this.x / mag, this.y / mag);
    }
    return new Vector2(0, 0);
  }

  /**
   * Dot product
   */
  dot(v: Vector2Like): number {
    return this.x * v.x + this.y * v.y;
  }

  /**
   * Cross product (returns scalar for 2D)
   */
  cross(v: Vector2Like): number {
    return this.x * v.y - this.y * v.x;
  }

  /**
   * Linear interpolation
   */
  lerp(v: Vector2Like, t: number): this {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    return this;
  }

  /**
   * Linear interpolation without modifying
   */
  lerped(v: Vector2Like, t: number): Vector2 {
    return new Vector2(
      this.x + (v.x - this.x) * t,
      this.y + (v.y - this.y) * t
    );
  }

  /**
   * Rotate by angle
   */
  rotate(angle: number): this {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = this.x * cos - this.y * sin;
    const y = this.x * sin + this.y * cos;
    this.x = x;
    this.y = y;
    return this;
  }

  /**
   * Get rotated version without modifying
   */
  rotated(angle: number): Vector2 {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return new Vector2(
      this.x * cos - this.y * sin,
      this.x * sin + this.y * cos
    );
  }

  /**
   * Clamp vector magnitude
   */
  clamp(max: number): this {
    const magSq = this.magnitudeSq();
    if (magSq > max * max) {
      this.normalize().multiplyScalar(max);
    }
    return this;
  }

  /**
   * Perpendicular vector
   */
  perpendicular(): Vector2 {
    return new Vector2(-this.y, this.x);
  }

  /**
   * Check if vectors are equal
   */
  equals(v: Vector2Like, epsilon: number = 0.0001): boolean {
    return Math.abs(this.x - v.x) < epsilon && Math.abs(this.y - v.y) < epsilon;
  }

  /**
   * Return new instance
   */
  clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  /**
   * Convert to array
   */
  toArray(): [number, number] {
    return [this.x, this.y];
  }

  /**
   * Convert to string
   */
  toString(): string {
    return `(${this.x.toFixed(2)}, ${this.y.toFixed(2)})`;
  }
}
