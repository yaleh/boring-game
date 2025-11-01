/**
 * High-performance 3D vector operations optimized for 60fps gaming
 * Zero-allocation design for critical path operations
 */

export interface Vector3Like {
  x: number;
  y: number;
  z: number;
}

export class Vector3 {
  public x: number;
  public y: number;
  public z: number;

  constructor(x: number = 0, y: number = 0, z: number = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  /**
   * Zero vector
   */
  static get zero(): Vector3 {
    return new Vector3(0, 0, 0);
  }

  /**
   * One vector
   */
  static get one(): Vector3 {
    return new Vector3(1, 1, 1);
  }

  /**
   * Up vector
   */
  static get up(): Vector3 {
    return new Vector3(0, 1, 0);
  }

  /**
   * Down vector
   */
  static get down(): Vector3 {
    return new Vector3(0, -1, 0);
  }

  /**
   * Left vector
   */
  static get left(): Vector3 {
    return new Vector3(-1, 0, 0);
  }

  /**
   * Right vector
   */
  static get right(): Vector3 {
    return new Vector3(1, 0, 0);
  }

  /**
   * Forward vector
   */
  static get forward(): Vector3 {
    return new Vector3(0, 0, 1);
  }

  /**
   * Backward vector
   */
  static get back(): Vector3 {
    return new Vector3(0, 0, -1);
  }

  /**
   * Set vector components
   */
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }

  /**
   * Copy from another vector
   */
  copy(v: Vector3Like): this {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }

  /**
   * Add another vector
   */
  add(v: Vector3Like): this {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }

  /**
   * Subtract another vector
   */
  subtract(v: Vector3Like): this {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }

  /**
   * Multiply by scalar
   */
  multiplyScalar(s: number): this {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }

  /**
   * Calculate magnitude
   */
  magnitude(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }

  /**
   * Calculate squared magnitude
   */
  magnitudeSq(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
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
   * Dot product
   */
  dot(v: Vector3Like): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }

  /**
   * Cross product
   */
  cross(v: Vector3Like): Vector3 {
    return new Vector3(
      this.y * v.z - this.z * v.y,
      this.z * v.x - this.x * v.z,
      this.x * v.y - this.y * v.x
    );
  }

  /**
   * Linear interpolation
   */
  lerp(v: Vector3Like, t: number): this {
    this.x += (v.x - this.x) * t;
    this.y += (v.y - this.y) * t;
    this.z += (v.z - this.z) * t;
    return this;
  }

  /**
   * Check if vectors are equal
   */
  equals(v: Vector3Like, epsilon: number = 0.0001): boolean {
    return (
      Math.abs(this.x - v.x) < epsilon &&
      Math.abs(this.y - v.y) < epsilon &&
      Math.abs(this.z - v.z) < epsilon
    );
  }

  /**
   * Return new instance
   */
  clone(): Vector3 {
    return new Vector3(this.x, this.y, this.z);
  }

  /**
   * Convert to array
   */
  toArray(): [number, number, number] {
    return [this.x, this.y, this.z];
  }
}
