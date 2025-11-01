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
 * - Particle system with pooling for visual effects
 * - Transition manager for scene transitions
 * - Micro-interactions library
 */

export { AnimationEngine } from './core/AnimationEngine';
export * from './core/AnimationTypes';
export * from './utils/Easing';

// Particle System exports
export { ParticleSystem } from './effects/ParticleSystem';
export * from './effects/ParticleSystemTypes';

// Transition Manager exports
export { TransitionManager } from './effects/TransitionManager';
export * from './effects/TransitionManagerTypes';

// Visual Effects Manager exports
export { VisualEffectsManager } from './effects/VisualEffectsManager';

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
