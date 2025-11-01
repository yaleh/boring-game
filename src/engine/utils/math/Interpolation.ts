/**
 * High-performance interpolation and easing functions for smooth animations
 * Optimized for 60fps game rendering
 */

/**
 * Linear interpolation between two numbers
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Linear interpolation for Vector2 (mutates the target)
 */
export function lerpVector2(
  result: { x: number; y: number },
  a: { x: number; y: number },
  b: { x: number; y: number },
  t: number
): { x: number; y: number } {
  result.x = lerp(a.x, b.x, t);
  result.y = lerp(a.y, b.y, t);
  return result;
}

/**
 * Inverse linear interpolation
 */
export function inverseLerp(a: number, b: number, value: number): number {
  return (value - a) / (b - a);
}

/**
 * Clamp value between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Smooth step (Hermite interpolation)
 */
export function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Smoother step (4th order Hermite)
 */
export function smootherStep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Ping-pong between 0 and 1
 */
export function pingPong(t: number): number {
  const value = t % 2;
  return value <= 1 ? value : 2 - value;
}

/**
 * Repeat (wrap around)
 */
export function repeat(t: number, length: number): number {
  return t - Math.floor(t / length) * length;
}

/**
 * Damp (exponential smoothing)
 */
export function damp(
  current: number,
  target: number,
  smoothing: number,
  deltaTime: number
): number {
  return lerp(current, target, 1 - Math.exp(-smoothing * deltaTime));
}

/**
 * Exponential decay
 */
export function expDecay(current: number, decayRate: number, deltaTime: number): number {
  return current * Math.exp(-decayRate * deltaTime);
}
