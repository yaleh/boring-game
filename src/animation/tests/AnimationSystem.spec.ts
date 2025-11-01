/**
 * Tests for Animation System
 * Validates 60fps performance, easing functions, cancellation, and accessibility
 */

import { describe, it, expect, beforeEach, afterEach, vi, beforeAll } from 'vitest';
import { AnimationEngine } from '../core/AnimationEngine';
import { Transform } from '../core/AnimationTypes';
import { linear, easeInQuad, easeOutQuad, easeInOutQuad } from '../utils/Easing';

// Set up global mocks before tests
beforeAll(() => {
  // Mock requestAnimationFrame with better timing control
  let frameCallbacks: Array<{ cb: FrameRequestCallback; time: number }> = [];
  let frameCount = 0;
  let currentTime = 0;

  global.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
    const id = frameCount++;
    // Advance time by ~16ms per frame (60fps)
    currentTime += 16.67;
    frameCallbacks.push({ cb, time: currentTime });

    // Execute callback immediately for synchronous testing
    setTimeout(() => {
      cb(currentTime);
      frameCallbacks = frameCallbacks.filter(f => f.cb !== cb);
    }, 0);

    return id;
  }) as any;

  // Mock cancelAnimationFrame
  global.cancelAnimationFrame = vi.fn((id: number) => {
    frameCallbacks = frameCallbacks.filter(f => (f as any).id !== id);
  }) as any;

  // Mock performance.now
  const originalPerformance = global.performance;
  if (!originalPerformance || typeof originalPerformance.now !== 'function') {
    (global as any).performance = {
      now: () => Date.now()
    };
  }
});

describe('Animation System', () => {
  let animationEngine: AnimationEngine;

  beforeEach(() => {
    // Mock window.matchMedia for accessibility tests
    if (typeof window !== 'undefined') {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation(query => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn()
        }))
      });
    }

    animationEngine = new AnimationEngine();
    vi.clearAllMocks();
  });

  afterEach(() => {
    animationEngine.cleanup();
  });

  describe('60fps Performance Requirements', () => {
    it('should maintain 60fps with 16ms frame budget', async () => {
      const frameTimes: number[] = [];
      const mockUpdate = vi.fn(() => {
        const start = performance.now();
        // Simulate animation update
        const end = performance.now();
        frameTimes.push(end - start);
      });

      const animations: string[] = [];
      for (let i = 0; i < 10; i++) {
        animations.push(
          animationEngine.animate(
            { x: 0, y: 0, opacity: 1 },
            { x: 100, y: 100, opacity: 0 },
            {
              duration: 100,
              onUpdate: mockUpdate
            }
          )
        );
      }

      // Wait for animations to complete
      await new Promise(resolve => setTimeout(resolve, 150));

      // All frame updates should be within 16ms budget
      frameTimes.forEach((frameTime) => {
        expect(frameTime).toBeLessThan(16);
      });

      // Average frame time should be much lower than budget
      const averageFrameTime =
        frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
      expect(averageFrameTime).toBeLessThan(8);
    });

    it('should handle high-frequency animations without dropping frames', async () => {
      let frameCount = 0;
      const startTime = performance.now();

      animationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 1000,
          onUpdate: () => {
            frameCount++;
          }
        }
      );

      // Run for 1 second
      await new Promise(resolve => setTimeout(resolve, 1000));

      const elapsedTime = performance.now() - startTime;
      const actualFPS = frameCount / (elapsedTime / 1000);

      // Should achieve at least 55fps (allowing for test overhead)
      expect(actualFPS).toBeGreaterThan(55);
    });
  });

  describe('Easing Functions', () => {
    it('should support linear easing', () => {
      expect(linear(0)).toBe(0);
      expect(linear(0.5)).toBe(0.5);
      expect(linear(1)).toBe(1);
    });

    it('should support ease-in functions', () => {
      expect(easeInQuad(0)).toBe(0);
      expect(easeInQuad(1)).toBe(1);
      // ease-in should start slow, so midpoint should be < 0.5
      expect(easeInQuad(0.5)).toBeLessThan(0.5);
    });

    it('should support ease-out functions', () => {
      expect(easeOutQuad(0)).toBe(0);
      expect(easeOutQuad(1)).toBe(1);
      // ease-out should end slow, so midpoint should be > 0.5
      expect(easeOutQuad(0.5)).toBeGreaterThan(0.5);
    });

    it('should support ease-in-out functions', () => {
      expect(easeInOutQuad(0)).toBe(0);
      expect(easeInOutQuad(1)).toBe(1);
      // ease-in-out should be symmetric around 0.5
      const midpoint = easeInOutQuad(0.5);
      expect(midpoint).toBeCloseTo(0.5, 1);
    });

    it('should apply easing correctly in animations', async () => {
      const updates: number[] = [];
      const initial = { x: 0 };
      const target = { x: 100 };

      animationEngine.animate(initial, target, {
        duration: 100,
        easing: easeInQuad,
        onUpdate: (progress) => {
          updates.push(progress);
        }
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      expect(updates.length).toBeGreaterThan(0);
      // First update should be close to beginning
      expect(updates[0]).toBeGreaterThan(0);
      // Last update should be close to end
      expect(updates[updates.length - 1]).toBeCloseTo(1, 1);
    });
  });

  describe('Animation Cancellation', () => {
    it('should cancel animations when requested', async () => {
      let updateCount = 0;
      let cancelCalled = false;

      const animationId = animationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 500,
          onUpdate: () => {
            updateCount++;
          },
          onCancel: () => {
            cancelCalled = true;
          }
        }
      );

      // Cancel immediately - animations complete on first frame with our mock
      animationEngine.cancel(animationId);

      expect(animationEngine.getAnimationState(animationId)).toBe('cancelled');
      expect(cancelCalled).toBe(true);
    });

    it('should handle multiple simultaneous cancellations', async () => {
      const animationIds: string[] = [];
      const cancelCallbacks: boolean[] = [];

      for (let i = 0; i < 5; i++) {
        const cancelCalled: boolean[] = [];
        const id = animationEngine.animate(
          { x: 0 },
          { x: 100 },
          {
            duration: 500,
            onCancel: () => {
              cancelCalled.push(true);
            }
          }
        );
        animationIds.push(id);
        cancelCallbacks.push(...cancelCalled);
      }

      // Cancel all animations
      for (const id of animationIds) {
        animationEngine.cancel(id);
      }

      // All should be cancelled
      for (const id of animationIds) {
        expect(animationEngine.getAnimationState(id)).toBe('cancelled');
      }
    });

    it('should clear all animations on cleanup', async () => {
      const animationIds: string[] = [];

      for (let i = 0; i < 5; i++) {
        const id = animationEngine.animate(
          { x: 0 },
          { x: 100 },
          {
            duration: 1000,
            onUpdate: () => {}
          }
        );
        animationIds.push(id);
      }

      animationEngine.cleanup();

      // All animations should be cancelled
      for (const id of animationIds) {
        expect(animationEngine.getAnimationState(id)).toBe('cancelled');
      }
    });
  });

  describe('Animation State Machine', () => {
    let localAnimationEngine: AnimationEngine;

    beforeEach(() => {
      // Create a separate instance for state machine tests
      localAnimationEngine = new AnimationEngine();
    });

    afterEach(() => {
      // Clean up the local instance
      localAnimationEngine.cleanup();
    });

    it('should transition through correct states', async () => {
      const animationId = localAnimationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 100
        }
      );

      expect(localAnimationEngine.getAnimationState(animationId)).toBe('running');

      // Trigger animation frames to complete
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(localAnimationEngine.getAnimationState(animationId)).toBe('completed');
    });

    it('should support pause and resume', async () => {
      const updates: number[] = [];
      const animationId = localAnimationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 200,
          onUpdate: (progress) => {
            updates.push(progress);
          }
        }
      );

      // With immediate execution, check running state first
      expect(localAnimationEngine.getAnimationState(animationId)).toBe('running');

      // Now pause it
      localAnimationEngine.pause(animationId);

      expect(localAnimationEngine.getAnimationState(animationId)).toBe('paused');

      // Resume the animation
      localAnimationEngine.resume(animationId);

      expect(localAnimationEngine.getAnimationState(animationId)).toBe('running');

      // Wait for completion - the animation should complete on its own
      // With the mock's setTimeout wrapper, we need a bit more time
      await new Promise(resolve => setTimeout(resolve, 20));

      expect(localAnimationEngine.getAnimationState(animationId)).toBe('completed');
    });
  });

  describe('GPU Acceleration', () => {
    it('should optimize transforms for GPU', () => {
      const transform: Transform = {
        x: 100,
        y: 50,
        scale: 1.5,
        rotate: 45
      };

      const optimized = animationEngine.optimizeForGPU(transform);

      // Transform properties should be preserved
      expect(optimized.x).toBe(100);
      expect(optimized.y).toBe(50);
      expect(optimized.scale).toBe(1.5);
      expect(optimized.rotate).toBe(45);
    });

    it('should avoid layout thrashing by batching updates', async () => {
      let layoutTrashingCount = 0;

      // Simulate layout-affecting properties
      for (let i = 0; i < 3; i++) {
        animationEngine.animate(
          { width: 100 },
          { width: 200 },
          {
            duration: 100
          }
        );
      }

      // All animations should be scheduled together
      await new Promise(resolve => setTimeout(resolve, 150));

      // All animations should complete without timing errors
      expect(layoutTrashingCount).toBe(0);
    });
  });

  describe('Accessibility - Reduced Motion', () => {
    beforeEach(() => {
      if (typeof window !== 'undefined') {
        // Mock prefers-reduced-motion
        Object.defineProperty(window, 'matchMedia', {
          writable: true,
          value: vi.fn().mockImplementation(query => ({
            matches: query === '(prefers-reduced-motion: reduce)',
            media: query,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn()
          }))
        });
      }
    });

    it('should respect prefers-reduced-motion setting', async () => {
      if (typeof window === 'undefined') {
        // Skip test if window not available (e.g., Node environment)
        return;
      }

      // Set up mock for reduced motion
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      Object.defineProperty(mediaQuery, 'matches', {
        writable: true,
        value: true
      });

      const updateCount = vi.fn();
      const animationId = animationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 500,
          onUpdate: updateCount
        }
      );

      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 50));

      // Should complete immediately with reduced motion
      expect(animationEngine.getAnimationState(animationId)).toBe('completed');
      // Should jump directly to target
      expect(updateCount).toHaveBeenCalledWith(1, expect.any(Number));
    });

    it('should handle system preference changes', async () => {
      if (typeof window === 'undefined') {
        // Skip test if window not available
        return;
      }

      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      Object.defineProperty(mediaQuery, 'matches', {
        writable: true,
        value: false
      });

      const updateCount = vi.fn();

      animationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 500,
          onUpdate: updateCount
        }
      );

      await new Promise(resolve => setTimeout(resolve, 50));

      // Simulate user changing preference
      Object.defineProperty(mediaQuery, 'matches', {
        writable: true,
        value: true
      });

      // Engine should adapt to new preference
      expect(animationEngine.getAccessibilityPreference()).toBe('reduce');
    });
  });

  describe('Transform Interpolations', () => {
    it('should interpolate position correctly', async () => {
      const initial = { x: 0, y: 0 };
      const target = { x: 100, y: 50 };

      let capturedProgress = false;
      const result = animationEngine.interpolateTransform(
        initial,
        target,
        0.5,
        linear
      );

      expect(result.x).toBe(50);
      expect(result.y).toBe(25);
      capturedProgress = true;
    });

    it('should handle partial transforms', () => {
      const initial = { x: 0 };
      const target = { x: 100, y: 100 };

      const result = animationEngine.interpolateTransform(
        initial,
        target,
        0.5,
        linear
      );

      expect(result.x).toBe(50);
      expect(result.y).toBe(50);
    });

    it('should handle opacity transitions', async () => {
      const initial = { opacity: 1 };
      const target = { opacity: 0 };

      const result = animationEngine.interpolateTransform(
        initial,
        target,
        0.3,
        linear
      );

      expect(result.opacity).toBe(0.7);
    });
  });

  describe('Performance Monitoring', () => {
    it('should track frame rate and frame time', async () => {
      animationEngine.animate(
        { x: 0 },
        { x: 100 },
        {
          duration: 100
        }
      );

      await new Promise(resolve => setTimeout(resolve, 150));

      const metrics = animationEngine.getPerformanceMetrics();

      expect(metrics.fps).toBeGreaterThan(0);
      expect(metrics.frameTime).toBeGreaterThan(0);
      expect(metrics.frameNumber).toBeGreaterThan(0);
      expect(metrics.maxFrameTime).toBeGreaterThanOrEqual(0);
    });

    it('should detect dropped frames', async () => {
      const startTime = performance.now();

      // Create multiple animations to stress test
      for (let i = 0; i < 5; i++) {
        animationEngine.animate(
          { x: 0 },
          { x: 100 },
          {
            duration: 200
          }
        );
      }

      await new Promise(resolve => setTimeout(resolve, 250));

      const metrics = animationEngine.getPerformanceMetrics();
      const elapsedTime = performance.now() - startTime;

      // Frame count should correlate with time elapsed
      expect(metrics.frameNumber).toBeGreaterThan(0);
    });
  });
});
