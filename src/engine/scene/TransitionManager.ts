/**
 * TransitionManager - Handles scene transitions with smooth animations
 * Supports various transition types, easing functions, and progress tracking
 */

import type {
  TransitionConfig,
  TransitionProgress,
  TransitionType,
  EasingFunction
} from './types.js';
import { EasingFunctions, DEFAULT_TRANSITION_DURATION } from './types.js';

export class TransitionManager {
  private activeTransitions = new Map<string, TransitionProgress>();
  private easingFunctions = new Map<string, EasingFunction>();
  private frameNumber = 0;
  private startTime = 0;

  constructor() {
    // Register default easing functions
    Object.entries(EasingFunctions).forEach(([name, func]) => {
      this.easingFunctions.set(name, func);
    });
  }

  /**
   * Register a custom easing function
   */
  registerEasingFunction(name: string, func: EasingFunction): void {
    this.easingFunctions.set(name, func);
  }

  /**
   * Start a transition
   */
  startTransition(
    transitionId: string,
    sceneId: string,
    config: TransitionConfig,
    fromSceneId?: string,
    toSceneId?: string
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check if transition already exists
      if (this.activeTransitions.has(transitionId)) {
        reject(new Error(`Transition '${transitionId}' is already active`));
        return;
      }

      const duration = config.duration || DEFAULT_TRANSITION_DURATION;
      const easingName = config.easing || 'easeInOut';

      // Get easing function
      const easing = this.easingFunctions.get(easingName);
      if (!easing) {
        reject(new Error(`Easing function '${easingName}' not found`));
        return;
      }

      // Create transition progress
      const progress: TransitionProgress = {
        sceneId,
        fromSceneId,
        toSceneId,
        progress: 0,
        duration,
        elapsed: 0,
        state: 'starting',
        timestamp: Date.now()
      };

      this.activeTransitions.set(transitionId, progress);

      // Store completion callback
      (progress as any)._complete = () => {
        this.activeTransitions.delete(transitionId);
        resolve();
      };

      // Store error callback
      (progress as any)._error = (err: Error) => {
        this.activeTransitions.delete(transitionId);
        reject(err);
      };

      // Apply delay if specified
      if (config.delay && config.delay > 0) {
        setTimeout(() => {
          const p = this.activeTransitions.get(transitionId);
          if (p) {
            p.state = 'in-progress';
          }
        }, config.delay);
      } else {
        progress.state = 'in-progress';
      }
    });
  }

  /**
   * Update active transitions
   */
  update(deltaTime: number, frameNumber: number): void {
    this.frameNumber = frameNumber;
    this.startTime = Date.now();

    // Update all active transitions
    this.activeTransitions.forEach((progress, transitionId) => {
      if (progress.state === 'idle' || progress.state === 'complete') {
        return;
      }

      if (progress.state === 'starting') {
        progress.state = 'in-progress';
        return;
      }

      // Increment elapsed time
      progress.elapsed += deltaTime;

      // Calculate progress (0-1)
      progress.progress = Math.min(progress.elapsed / progress.duration, 1);

      // Check if transition is complete
      if (progress.progress >= 1) {
        progress.state = 'complete';

        // Call completion callback
        const complete = (progress as any)._complete;
        if (complete) {
          complete();
        }
      }

      // Update timestamp
      progress.timestamp = Date.now();
    });
  }

  /**
   * Get transition progress
   */
  getTransitionProgress(transitionId: string): TransitionProgress | undefined {
    return this.activeTransitions.get(transitionId);
  }

  /**
   * Check if transition is active
   */
  isTransitionActive(transitionId: string): boolean {
    const progress = this.activeTransitions.get(transitionId);
    return progress !== undefined && progress.state === 'in-progress';
  }

  /**
   * Check if transition is complete
   */
  isTransitionComplete(transitionId: string): boolean {
    const progress = this.activeTransitions.get(transitionId);
    return progress !== undefined && progress.state === 'complete';
  }

  /**
   * Cancel a transition
   */
  cancelTransition(transitionId: string): boolean {
    return this.activeTransitions.delete(transitionId);
  }

  /**
   * Get all active transitions
   */
  getActiveTransitions(): Map<string, TransitionProgress> {
    return new Map(this.activeTransitions);
  }

  /**
   * Get transition count
   */
  getActiveTransitionCount(): number {
    return this.activeTransitions.size;
  }

  /**
   * Apply transition to a value
   */
  applyTransition<T>(
    fromValue: T,
    toValue: T,
    progress: number,
    easingName: string = 'easeInOut'
  ): T {
    const easing = this.easingFunctions.get(easingName) || EasingFunctions.linear;
    const easedProgress = easing(progress, 1);

    if (typeof fromValue === 'number' && typeof toValue === 'number') {
      return (fromValue + (toValue - fromValue) * easedProgress) as T;
    }

    if (typeof fromValue === 'string' && typeof toValue === 'string') {
      // Handle color transitions
      if (fromValue.startsWith('#') && toValue.startsWith('#')) {
        return this.interpolateColor(fromValue, toValue, easedProgress) as T;
      }
    }

    // For complex objects, interpolate each property
    if (typeof fromValue === 'object' && fromValue !== null && typeof toValue === 'object') {
      const result: any = {};
      const keys = new Set([
        ...Object.keys(fromValue as object),
        ...Object.keys(toValue as object)
      ]);

      keys.forEach((key) => {
        const from = (fromValue as any)[key];
        const to = (toValue as any)[key];

        if (typeof from === 'number' && typeof to === 'number') {
          result[key] = from + (to - from) * easedProgress;
        } else if (typeof from === 'string' && typeof to === 'string') {
          result[key] = this.interpolateColor(from, to, easedProgress);
        } else if (from !== undefined) {
          result[key] = easedProgress >= 0.5 ? to : from;
        }
      });

      return result;
    }

    // Fallback: return toValue when progress is high, otherwise fromValue
    return easedProgress >= 0.5 ? toValue : fromValue;
  }

  /**
   * Create transition config for common transitions
   */
  static createFadeTransition(duration: number = 300, easing?: string): TransitionConfig {
    return {
      type: 'fade',
      duration,
      easing: easing || 'easeInOut'
    };
  }

  static createSlideTransition(
    direction: 'left' | 'right' | 'up' | 'down',
    duration: number = 300,
    easing?: string
  ): TransitionConfig {
    const typeMap = {
      left: 'slide-left',
      right: 'slide-right',
      up: 'slide-up',
      down: 'slide-down'
    };

    return {
      type: typeMap[direction],
      duration,
      easing: easing || 'easeInOut'
    };
  }

  static createScaleTransition(duration: number = 300, easing?: string): TransitionConfig {
    return {
      type: 'scale',
      duration,
      easing: easing || 'easeInOut'
    };
  }

  static createDissolveTransition(duration: number = 500, easing?: string): TransitionConfig {
    return {
      type: 'dissolve',
      duration,
      easing: easing || 'linear'
    };
  }

  static createZoomTransition(duration: number = 400, easing?: string): TransitionConfig {
    return {
      type: 'zoom',
      duration,
      easing: easing || 'easeInOut'
    };
  }

  /**
   * Create a transition between two values
   */
  createValueTransition<T>(
    fromValue: T,
    toValue: T,
    duration: number,
    easingName: string = 'easeInOut'
  ): {
    update: (progress: number) => T;
    getValue: (progress: number) => T;
  } {
    return {
      update: (progress: number) => {
        return this.applyTransition(fromValue, toValue, progress, easingName);
      },
      getValue: (progress: number) => {
        return this.applyTransition(fromValue, toValue, progress, easingName);
      }
    };
  }

  /**
   * Get performance metrics
   */
  getMetrics(): {
    activeTransitions: number;
    frameNumber: number;
    uptime: number;
  } {
    return {
      activeTransitions: this.activeTransitions.size,
      frameNumber: this.frameNumber,
      uptime: this.startTime > 0 ? Date.now() - this.startTime : 0
    };
  }

  /**
   * Clear all active transitions
   */
  clearAllTransitions(): void {
    this.activeTransitions.clear();
  }

  /**
   * ========== Internal Helper Methods ==========
   */

  /**
   * Interpolate between two colors
   */
  private interpolateColor(color1: string, color2: string, progress: number): string {
    // Convert hex to RGB
    const rgb1 = this.hexToRgb(color1);
    const rgb2 = this.hexToRgb(color2);

    if (!rgb1 || !rgb2) {
      return progress < 0.5 ? color1 : color2;
    }

    // Interpolate RGB values
    const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * progress);
    const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * progress);
    const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * progress);

    return this.rgbToHex(r, g, b);
  }

  /**
   * Convert hex color to RGB
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16)
        }
      : null;
  }

  /**
   * Convert RGB to hex
   */
  private rgbToHex(r: number, g: number, b: number): string {
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }
}
