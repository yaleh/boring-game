/**
 * General math utilities for games
 * Optimized for performance with zero allocations where possible
 */

/**
 * Degrees to radians
 */
export function degToRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Radians to degrees
 */
export function radToDeg(radians: number): number {
  return radians * (180 / Math.PI);
}

/**
 * Check if number is power of 2
 */
export function isPowerOf2(value: number): boolean {
  return (value & (value - 1)) === 0;
}

/**
 * Round up to next power of 2
 */
export function nextPowerOf2(value: number): number {
  value--;
  value |= value >> 1;
  value |= value >> 2;
  value |= value >> 4;
  value |= value >> 8;
  value |= value >> 16;
  value++;
  return value;
}

/**
 * Round to nearest power of 2
 */
export function nearestPowerOf2(value: number): number {
  return Math.pow(2, Math.round(Math.log(value) / Math.log(2)));
}

/**
 * Convert to signed byte
 */
export function toSignedByte(value: number): number {
  return ((value + 128) % 256) - 128;
}

/**
 * Convert to unsigned byte
 */
export function toUnsignedByte(value: number): number {
  return ((value % 256) + 256) % 256;
}

/**
 * Wrap angle to [-π, π]
 */
export function wrapAngle(angle: number): number {
  angle = (angle + Math.PI) % (2 * Math.PI);
  if (angle < 0) angle += 2 * Math.PI;
  return angle - Math.PI;
}

/**
 * Wrap value to [min, max]
 */
export function wrap(value: number, min: number, max: number): number {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

/**
 * Check if value is within range [min, max]
 */
export function inRange(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

/**
 * Calculate shortest angle between two angles
 */
export function shortestAngleBetween(angle1: number, angle2: number): number {
  const difference = wrapAngle(angle2 - angle1);
  return difference;
}

/**
 * Check if two floats are approximately equal
 */
export function approximately(a: number, b: number, epsilon: number = 0.0001): boolean {
  return Math.abs(a - b) <= epsilon;
}

/**
 * Move value towards target
 */
export function moveTowards(
  current: number,
  target: number,
  maxDelta: number
): number {
  if (Math.abs(target - current) <= maxDelta) {
    return target;
  }
  return current + Math.sign(target - current) * maxDelta;
}

/**
 * Move value towards target (vector)
 */
export function moveTowardsVector(
  current: { x: number; y: number },
  target: { x: number; y: number },
  maxDelta: number
): { x: number; y: number } {
  const deltaX = target.x - current.x;
  const deltaY = target.y - current.y;
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

  if (distance <= maxDelta || distance === 0) {
    return { x: target.x, y: target.y };
  }

  const ratio = maxDelta / distance;
  return {
    x: current.x + deltaX * ratio,
    y: current.y + deltaY * ratio
  };
}

/**
 * Check if value is zero (within epsilon)
 */
export function isZero(value: number, epsilon: number = 0.0001): boolean {
  return Math.abs(value) <= epsilon;
}

/**
 * Get sign of number (-1, 0, or 1)
 */
export function sign(value: number): number {
  return value < 0 ? -1 : value > 0 ? 1 : 0;
}

/**
 * Calculate factorial
 */
export function factorial(n: number): number {
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

/**
 * Calculate binomial coefficient
 */
export function binomialCoefficient(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;

  k = Math.min(k, n - k);
  let result = 1;

  for (let i = 0; i < k; i++) {
    result = (result * (n - i)) / (i + 1);
  }

  return result;
}

/**
 * Fast inverse square root (Quake-style)
 */
export function fastInverseSqrt(value: number): number {
  return 1 / Math.sqrt(value);
}

/**
 * Saturate (clamp between 0 and 1)
 */
export function saturate(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}
