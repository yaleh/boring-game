/**
 * Animation System - Stage 2.2 Implementation
 *
 * High-performance animation engine for Svelte puzzle game
 * Features:
 * - 60fps performance with requestAnimationFrame
 * - 20+ easing functions
 * - Animation state machine (running, paused, completed, cancelled)
 * - GPU acceleration for transforms and opacity
 * - Accessibility support (prefers-reduced-motion)
 * - Performance monitoring and metrics
 */

export { AnimationEngine } from './core/AnimationEngine';
export * from './core/AnimationTypes';
export * from './utils/Easing';

// Re-export commonly used easing functions
export {
  linear,
  easeInQuad,
  easeOutQuad,
  easeInOutQuad,
  easeInCubic,
  easeOutCubic,
  easeInOutCubic,
  easeInQuart,
  easeOutQuart,
  easeInOutQuart,
  easeInQuint,
  easeOutQuint,
  easeInOutQuint,
  easeInSine,
  easeOutSine,
  easeInOutSine,
  easeInExpo,
  easeOutExpo,
  easeInOutExpo,
  easeInCirc,
  easeOutCirc,
  easeInOutCirc,
  easeOutBack,
  easeInOutBack,
  easeOutElastic,
  easeInOutElastic,
  easeOutBounce,
  easeInOutBounce
} from './utils/Easing';
