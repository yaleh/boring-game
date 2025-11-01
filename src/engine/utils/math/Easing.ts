/**
 * Easing functions for smooth animations
 * All functions take normalized time (0 to 1) and return eased value (0 to 1)
 * Optimized for 60fps game rendering
 */

export type EasingFunction = (t: number) => number;

export const Easing = {
  /**
   * Linear (no easing)
   */
  linear: (t: number): number => t,

  /**
   * Quadratic ease-in
   */
  easeInQuad: (t: number): number => t * t,

  /**
   * Quadratic ease-out
   */
  easeOutQuad: (t: number): number => t * (2 - t),

  /**
   * Quadratic ease-in-out
   */
  easeInOutQuad: (t: number): number =>
    t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,

  /**
   * Cubic ease-in
   */
  easeInCubic: (t: number): number => t * t * t,

  /**
   * Cubic ease-out
   */
  easeOutCubic: (t: number): number => (--t) * t * t + 1,

  /**
   * Cubic ease-in-out
   */
  easeInOutCubic: (t: number): number =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,

  /**
   * Sine ease-in
   */
  easeInSine: (t: number): number => 1 - Math.cos((t * Math.PI) / 2),

  /**
   * Sine ease-out
   */
  easeOutSine: (t: number): number => Math.sin((t * Math.PI) / 2),

  /**
   * Sine ease-in-out
   */
  easeInOutSine: (t: number): number => -(Math.cos(Math.PI * t) - 1) / 2,

  /**
   * Bounce ease-out
   */
  easeOutBounce: (t: number): number => {
    const n1 = 7.5625;
    const d1 = 2.75;

    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  },

  /**
   * Bounce ease-in
   */
  easeInBounce: (t: number): number => 1 - Easing.easeOutBounce(1 - t),

  /**
   * Back ease-in (overshoots target)
   */
  easeInBack: (t: number): number => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },

  /**
   * Back ease-out
   */
  easeOutBack: (t: number): number => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },

  /**
   * Back ease-in-out
   */
  easeInOutBack: (t: number): number => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;

    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },

  /**
   * Elastic ease-out (spring-like)
   */
  easeOutElastic: (t: number): number => {
    const c4 = (2 * Math.PI) / 3;
    return t === 0
      ? 0
      : t === 1
      ? 1
      : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },

  /**
   * Exponential ease-out
   */
  easeOutExpo: (t: number): number => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))
} as const;

/**
 * Create custom easing function with parameters
 */
export function createElasticEase(
  amplitude: number = 1,
  period: number = 0.3
): EasingFunction {
  return (t: number): number => {
    if (t === 0 || t === 1) return t;
    const s = period / (2 * Math.PI) * Math.asin(1 / amplitude);
    return (
      Math.pow(2, -10 * t) *
        Math.sin(((t - s) * (2 * Math.PI)) / period) +
      1
    );
  };
}

/**
 * Create custom back ease with overshoot parameter
 */
export function createBackEase(overshoot: number = 1.70158): EasingFunction {
  return (t: number): number => {
    return (overshoot + 1) * t * t * t - overshoot * t * t;
  };
}
