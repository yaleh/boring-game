/**
 * Core animation engine implementing requestAnimationFrame-based animation
 * with 60fps performance targets and accessibility support
 */

import { linear } from '../utils/Easing';
import type {
  AnimationFrame,
  AnimationState,
  Transform,
  AnimationOptions,
  RenderMetrics,
  PerformanceBudget
} from './AnimationTypes';

export class AnimationEngine {
  private animations: Map<string, AnimationFrame> = new Map();
  private animationIdCounter = 0;
  private animationFrameId: number | null = null;
  private isRunning = false;
  private performanceMetrics: RenderMetrics = {
    frameTime: 0,
    fps: 0,
    frameNumber: 0,
    timestamp: 0,
    droppedFrames: 0
  };
  private lastFrameTime = 0;
  private maxFrameTime = 0;
  private frameTimes: number[] = [];
  private accessibilityPreference: 'auto' | 'reduce' = 'auto';
  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    this.checkAccessibilityPreference();
  }

  /**
   * Check for reduced motion preference
   */
  private checkAccessibilityPreference(): void {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.accessibilityPreference = this.mediaQuery.matches ? 'reduce' : 'auto';

      // Listen for changes
      this.mediaQuery.addEventListener('change', (e) => {
        this.accessibilityPreference = e.matches ? 'reduce' : 'auto';
      });
    }
  }

  /**
   * Get accessibility preference
   */
  getAccessibilityPreference(): 'auto' | 'reduce' {
    return this.accessibilityPreference;
  }

  /**
   * Create a new animation
   */
  animate(
    from: Transform,
    to: Transform,
    options: AnimationOptions
  ): string {
    const id = `anim-${++this.animationIdCounter}`;
    const easing = options.easing || linear;
    const duration = this.accessibilityPreference === 'reduce' ? 0 : options.duration;

    const animation: AnimationFrame = {
      id,
      startTime: performance.now(),
      duration,
      easing,
      state: duration === 0 ? 'completed' : 'running',
      onUpdate: options.onUpdate,
      onComplete: options.onComplete,
      onCancel: options.onCancel,
      transform: to
    };

    this.animations.set(id, animation);

    // If this is the first animation, start the render loop
    if (!this.isRunning && duration > 0) {
      this.startRenderLoop();
    }

    // If reduced motion, complete immediately
    if (duration === 0 && animation.onUpdate) {
      animation.onUpdate(1, 0);
      if (animation.onComplete) {
        animation.onComplete();
      }
    }

    return id;
  }

  /**
   * Cancel an animation
   */
  cancel(id: string): void {
    const animation = this.animations.get(id);
    if (animation && animation.state === 'running') {
      animation.state = 'cancelled';
      if (animation.onCancel) {
        animation.onCancel();
      }
      this.animations.delete(id);

      // Stop render loop if no animations left
      if (this.animations.size === 0) {
        this.stopRenderLoop();
      }
    }
  }

  /**
   * Pause an animation
   */
  pause(id: string): void {
    const animation = this.animations.get(id);
    if (animation && animation.state === 'running') {
      animation.state = 'paused';
    }
  }

  /**
   * Resume a paused animation
   */
  resume(id: string): void {
    const animation = this.animations.get(id);
    if (animation && animation.state === 'paused') {
      // Adjust start time to account for pause
      const elapsed = performance.now() - animation.startTime;
      animation.startTime = performance.now() - elapsed;
      animation.state = 'running';

      // Restart render loop if needed
      if (!this.isRunning) {
        this.startRenderLoop();
      }
    }
  }

  /**
   * Get animation state
   */
  getAnimationState(id: string): AnimationState {
    const animation = this.animations.get(id);
    return animation ? animation.state : 'cancelled';
  }

  /**
   * Start the render loop using requestAnimationFrame
   */
  private startRenderLoop(): void {
    if (this.isRunning) return;

    this.isRunning = true;
    this.lastFrameTime = performance.now();

    const render = (currentTime: number) => {
      if (!this.isRunning) return;

      const deltaTime = currentTime - this.lastFrameTime;
      this.lastFrameTime = currentTime;

      // Track performance metrics
      this.updatePerformanceMetrics(deltaTime, currentTime);

      // Update all running animations
      this.updateAnimations(currentTime, deltaTime);

      // Continue if there are still running animations
      if (this.animations.size > 0) {
        this.animationFrameId = requestAnimationFrame(render);
      } else {
        this.stopRenderLoop();
      }
    };

    this.animationFrameId = requestAnimationFrame(render);
  }

  /**
   * Stop the render loop
   */
  private stopRenderLoop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Update all animations
   */
  private updateAnimations(currentTime: number, deltaTime: number): void {
    const completedIds: string[] = [];

    for (const [id, animation] of this.animations.entries()) {
      if (animation.state !== 'running') {
        if (animation.state === 'completed' || animation.state === 'cancelled') {
          completedIds.push(id);
        }
        continue;
      }

      const elapsed = currentTime - animation.startTime;
      const progress = Math.min(elapsed / animation.duration, 1);
      const easedProgress = animation.easing(progress);

      // Call update callback if provided
      if (animation.onUpdate) {
        const frameNumber = this.performanceMetrics.frameNumber;
        animation.onUpdate(easedProgress, frameNumber);
      }

      // Check if animation is complete
      if (progress >= 1) {
        animation.state = 'completed';
        completedIds.push(id);

        if (animation.onComplete) {
          animation.onComplete();
        }
      }
    }

    // Remove completed animations
    for (const id of completedIds) {
      this.animations.delete(id);
    }
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(deltaTime: number, timestamp: number): void {
    this.performanceMetrics.frameTime = deltaTime;
    this.performanceMetrics.fps = 1000 / deltaTime;
    this.performanceMetrics.frameNumber++;
    this.performanceMetrics.timestamp = timestamp;

    // Track max frame time
    if (deltaTime > this.maxFrameTime) {
      this.maxFrameTime = deltaTime;
      // Check for dropped frame (over 16.67ms at 60fps)
      if (deltaTime > 16.67) {
        this.performanceMetrics.droppedFrames++;
      }
    }

    // Keep recent frame times (last 60 frames)
    this.frameTimes.push(deltaTime);
    if (this.frameTimes.length > 60) {
      this.frameTimes.shift();
    }
  }

  /**
   * Get current performance metrics
   */
  getPerformanceMetrics(): RenderMetrics & { maxFrameTime: number } {
    return {
      ...this.performanceMetrics,
      maxFrameTime: this.maxFrameTime
    };
  }

  /**
   * Interpolate between two transforms
   */
  interpolateTransform(
    from: Transform,
    to: Transform,
    progress: number,
    easing: (t: number) => number
  ): Transform {
    const easedProgress = easing(progress);
    const result: Transform = {};

    // Helper function to safely get value (default to 0 if undefined)
    const getValue = (obj: Transform, key: keyof Transform): number => {
      const value = obj[key];
      return typeof value === 'number' ? value : 0;
    };

    // If a property exists in either from or to, interpolate it
    if (from.x !== undefined || to.x !== undefined) {
      const fromVal = getValue(from, 'x');
      const toVal = getValue(to, 'x');
      result.x = fromVal + (toVal - fromVal) * easedProgress;
    }
    if (from.y !== undefined || to.y !== undefined) {
      const fromVal = getValue(from, 'y');
      const toVal = getValue(to, 'y');
      result.y = fromVal + (toVal - fromVal) * easedProgress;
    }
    if (from.scale !== undefined || to.scale !== undefined) {
      const fromVal = getValue(from, 'scale');
      const toVal = getValue(to, 'scale');
      result.scale = fromVal + (toVal - fromVal) * easedProgress;
    }
    if (from.rotate !== undefined || to.rotate !== undefined) {
      const fromVal = getValue(from, 'rotate');
      const toVal = getValue(to, 'rotate');
      result.rotate = fromVal + (toVal - fromVal) * easedProgress;
    }
    if (from.opacity !== undefined || to.opacity !== undefined) {
      const fromVal = getValue(from, 'opacity');
      const toVal = getValue(to, 'opacity');
      result.opacity = fromVal + (toVal - fromVal) * easedProgress;
    }

    return result;
  }

  /**
   * Optimize transform for GPU acceleration
   */
  optimizeForGPU(transform: Transform): Transform {
    // Ensure properties are numbers for GPU processing
    const optimized: Transform = {};

    if (transform.x !== undefined) optimized.x = transform.x;
    if (transform.y !== undefined) optimized.y = transform.y;
    if (transform.scale !== undefined) optimized.scale = transform.scale;
    if (transform.rotate !== undefined) optimized.rotate = transform.rotate;
    if (transform.opacity !== undefined) optimized.opacity = transform.opacity;

    return optimized;
  }

  /**
   * Clean up all animations
   */
  cleanup(): void {
    // Cancel all animations
    for (const [id] of this.animations.entries()) {
      this.cancel(id);
    }

    this.animations.clear();
    this.stopRenderLoop();
    this.frameTimes = [];
  }
}
