/**
 * High-performance 3x3 and 4x4 matrix operations for 2D/3D transformations
 * Optimized for 60fps gaming with minimal allocations
 */

export class Matrix3 {
  public elements: Float32Array;

  constructor() {
    this.elements = new Float32Array(9);
    this.identity();
  }

  /**
   * Create identity matrix
   */
  identity(): this {
    const e = this.elements;
    e[0] = 1; e[1] = 0; e[2] = 0;
    e[3] = 0; e[4] = 1; e[5] = 0;
    e[6] = 0; e[7] = 0; e[8] = 1;
    return this;
  }

  /**
   * Set matrix from array
   */
  fromArray(array: number[]): this {
    this.elements.set(array);
    return this;
  }

  /**
   * Convert to array
   */
  toArray(): number[] {
    return Array.from(this.elements);
  }

  /**
   * Multiply two matrices
   */
  multiply(m: Matrix3): this {
    const a = this.elements;
    const b = m.elements;
    const result = new Float32Array(9);

    result[0] = a[0] * b[0] + a[1] * b[3] + a[2] * b[6];
    result[1] = a[0] * b[1] + a[1] * b[4] + a[2] * b[7];
    result[2] = a[0] * b[2] + a[1] * b[5] + a[2] * b[8];
    result[3] = a[3] * b[0] + a[4] * b[3] + a[5] * b[6];
    result[4] = a[3] * b[1] + a[4] * b[4] + a[5] * b[7];
    result[5] = a[3] * b[2] + a[4] * b[5] + a[5] * b[8];
    result[6] = a[6] * b[0] + a[7] * b[3] + a[8] * b[6];
    result[7] = a[6] * b[1] + a[7] * b[4] + a[8] * b[7];
    result[8] = a[6] * b[2] + a[7] * b[5] + a[8] * b[8];

    this.elements = result;
    return this;
  }

  /**
   * Create translation matrix
   */
  static translation(x: number, y: number): Matrix3 {
    const m = new Matrix3();
    m.elements[2] = x;
    m.elements[5] = y;
    return m;
  }

  /**
   * Create rotation matrix
   */
  static rotation(angle: number): Matrix3 {
    const m = new Matrix3();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    m.elements[0] = c;
    m.elements[1] = -s;
    m.elements[3] = s;
    m.elements[4] = c;
    return m;
  }

  /**
   * Create scale matrix
   */
  static scale(x: number, y: number): Matrix3 {
    const m = new Matrix3();
    m.elements[0] = x;
    m.elements[4] = y;
    return m;
  }
}

export class Matrix4 {
  public elements: Float32Array;

  constructor() {
    this.elements = new Float32Array(16);
    this.identity();
  }

  /**
   * Create identity matrix
   */
  identity(): this {
    const e = this.elements;
    e[0] = 1; e[1] = 0; e[2] = 0; e[3] = 0;
    e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0;
    e[8] = 0; e[9] = 0; e[10] = 1; e[11] = 0;
    e[12] = 0; e[13] = 0; e[14] = 0; e[15] = 1;
    return this;
  }

  /**
   * Multiply two matrices
   */
  multiply(m: Matrix4): this {
    const a = this.elements;
    const b = m.elements;
    const result = new Float32Array(16);

    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        result[i * 4 + j] =
          a[i * 4 + 0] * b[0 * 4 + j] +
          a[i * 4 + 1] * b[1 * 4 + j] +
          a[i * 4 + 2] * b[2 * 4 + j] +
          a[i * 4 + 3] * b[3 * 4 + j];
      }
    }

    this.elements = result;
    return this;
  }

  /**
   * Create translation matrix
   */
  static translation(x: number, y: number, z: number): Matrix4 {
    const m = new Matrix4();
    m.elements[12] = x;
    m.elements[13] = y;
    m.elements[14] = z;
    return m;
  }

  /**
   * Create rotation matrix around X axis
   */
  static rotationX(angle: number): Matrix4 {
    const m = new Matrix4();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    m.elements[5] = c;
    m.elements[6] = s;
    m.elements[9] = -s;
    m.elements[10] = c;
    return m;
  }

  /**
   * Create rotation matrix around Y axis
   */
  static rotationY(angle: number): Matrix4 {
    const m = new Matrix4();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    m.elements[0] = c;
    m.elements[2] = -s;
    m.elements[8] = s;
    m.elements[10] = c;
    return m;
  }

  /**
   * Create rotation matrix around Z axis
   */
  static rotationZ(angle: number): Matrix4 {
    const m = new Matrix4();
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    m.elements[0] = c;
    m.elements[1] = s;
    m.elements[4] = -s;
    m.elements[5] = c;
    return m;
  }

  /**
   * Create scale matrix
   */
  static scale(x: number, y: number, z: number): Matrix4 {
    const m = new Matrix4();
    m.elements[0] = x;
    m.elements[5] = y;
    m.elements[10] = z;
    return m;
  }
}
