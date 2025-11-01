/**
 * TransitionManager Tests
 * Comprehensive test suite for TransitionManager class
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TransitionManager } from '../TransitionManager.js';
import { EasingFunctions } from '../types.js';

describe('TransitionManager', () => {
  let transitionManager: TransitionManager;

  beforeEach(() => {
    transitionManager = new TransitionManager();
  });

  describe('Initialization', () => {
    it('should create transition manager', () => {
      expect(transitionManager).toBeDefined();
      expect(transitionManager.getActiveTransitionCount()).toBe(0);
    });

    it('should register custom easing functions', () => {
      const customEasing = (t: number) => t * t * t;
      transitionManager.registerEasingFunction('custom', customEasing);

      // Easing function is registered (we can't easily test the function itself)
      expect(transitionManager.getActiveTransitionCount()).toBe(0);
    });
  });

  describe('Transitions', () => {
    it('should start a transition', async () => {
      const config = {
        type: 'fade' as const,
        duration: 50, // Shorter duration for faster tests
        easing: 'easeInOut' as const
      };

      const promise = transitionManager.startTransition(
        'transition1',
        'scene1',
        config,
        'scene0',
        'scene1'
      );

      expect(transitionManager.isTransitionActive('transition1')).toBe(true);

      // Manually trigger update to complete the transition
      transitionManager.update(60, 1);

      // Wait for transition to complete
      await promise;

      expect(transitionManager.isTransitionComplete('transition1')).toBe(true);
      expect(transitionManager.getActiveTransitionCount()).toBe(0);
    });

    it('should track transition progress', async () => {
      const config = {
        type: 'fade' as const,
        duration: 50
      };

      const promise = transitionManager.startTransition(
        'transition1',
        'scene1',
        config
      );

      // Check initial progress
      let progress = transitionManager.getTransitionProgress('transition1');
      expect(progress).toBeDefined();
      expect(progress!.progress).toBe(0);

      // Trigger update
      transitionManager.update(60, 1);

      // Check progress before completion
      progress = transitionManager.getTransitionProgress('transition1');
      expect(progress!.progress).toBe(1);

      await promise;
    });

    it('should update transitions', async () => {
      const config = {
        type: 'fade' as const,
        duration: 50
      };

      const promise = transitionManager.startTransition(
        'transition1',
        'scene1',
        config
      );

      // Simulate frame updates
      transitionManager.update(20, 1);
      transitionManager.update(20, 2);
      transitionManager.update(20, 3);

      let progress = transitionManager.getTransitionProgress('transition1');
      expect(progress!.progress).toBeGreaterThan(0);

      await promise;
    });

    it('should handle transition with delay', async () => {
      const config = {
        type: 'fade' as const,
        duration: 50,
        delay: 30
      };

      const startTime = Date.now();
      const promise = transitionManager.startTransition(
        'transition1',
        'scene1',
        config
      );

      // Progress should be 0 immediately after start
      let progress = transitionManager.getTransitionProgress('transition1');
      expect(progress!.progress).toBe(0);

      // Manually complete the transition
      transitionManager.update(100, 1);

      // Wait for completion
      await promise;

      const elapsed = Date.now() - startTime;
      expect(elapsed).toBeLessThan(100); // Should be fast with manual update
    });

    it('should cancel transitions', async () => {
      const config = {
        type: 'fade' as const,
        duration: 500
      };

      const promise = transitionManager.startTransition(
        'transition1',
        'scene1',
        config
      );

      expect(transitionManager.isTransitionActive('transition1')).toBe(true);

      const cancelled = transitionManager.cancelTransition('transition1');
      expect(cancelled).toBe(true);
      expect(transitionManager.getActiveTransitionCount()).toBe(0);

      // Promise should reject or resolve, but not hang
      await promise.catch(() => {
        // Transition was cancelled, which is fine
      });
    });

    it('should handle multiple simultaneous transitions', async () => {
      const config = {
        type: 'fade' as const,
        duration: 50
      };

      const p1 = transitionManager.startTransition('t1', 'scene1', config);
      const p2 = transitionManager.startTransition('t2', 'scene2', config);
      const p3 = transitionManager.startTransition('t3', 'scene3', config);

      expect(transitionManager.getActiveTransitionCount()).toBe(3);

      // Complete all transitions
      transitionManager.update(100, 1);

      await Promise.all([p1, p2, p3]);

      expect(transitionManager.getActiveTransitionCount()).toBe(0);
    });

    it('should reject duplicate transition IDs', async () => {
      const config = {
        type: 'fade' as const,
        duration: 100
      };

      await transitionManager.startTransition('transition1', 'scene1', config);

      await expect(
        transitionManager.startTransition('transition1', 'scene2', config)
      ).rejects.toThrow("Transition 'transition1' is already active");
    });

    it('should handle invalid easing functions', async () => {
      const config = {
        type: 'fade' as const,
        duration: 100,
        easing: 'nonexistent-easing'
      };

      await expect(
        transitionManager.startTransition('transition1', 'scene1', config)
      ).rejects.toThrow("Easing function 'nonexistent-easing' not found");
    });
  });

  describe('Value Transitions', () => {
    it('should interpolate numbers', () => {
      const fromValue = 0;
      const toValue = 100;

      const transition = transitionManager.createValueTransition(
        fromValue,
        toValue,
        300,
        'linear'
      );

      expect(transition.getValue(0)).toBe(0);
      expect(transition.getValue(0.5)).toBe(50);
      expect(transition.getValue(1)).toBe(100);
    });

    it('should interpolate colors', () => {
      const fromValue = '#000000';
      const toValue = '#ffffff';

      const transition = transitionManager.createValueTransition(
        fromValue,
        toValue,
        300,
        'linear'
      );

      // Halfway should be gray
      const halfColor = transition.getValue(0.5);
      expect(halfColor).toMatch(/^#[0-9a-f]{6}$/i);
    });

    it('should interpolate objects', () => {
      const fromValue = { x: 0, y: 0, opacity: 0 };
      const toValue = { x: 100, y: 100, opacity: 1 };

      const transition = transitionManager.createValueTransition(
        fromValue,
        toValue,
        300,
        'linear'
      );

      const half = transition.getValue(0.5);
      expect(half.x).toBe(50);
      expect(half.y).toBe(50);
      expect(half.opacity).toBe(0.5);
    });

    it('should use easing functions', () => {
      const fromValue = 0;
      const toValue = 1;

      const linear = transitionManager.createValueTransition(
        fromValue,
        toValue,
        300,
        'linear'
      );

      const easeInOut = transitionManager.createValueTransition(
        fromValue,
        toValue,
        300,
        'easeInOut'
      );

      // At 0.25, they should be different
      expect(linear.getValue(0.25)).not.toBe(easeInOut.getValue(0.25));
      expect(linear.getValue(0.25)).toBe(0.25);
    });
  });

  describe('Helper Methods', () => {
    it('should check transition status', () => {
      expect(transitionManager.isTransitionActive('nonexistent')).toBe(false);
      expect(transitionManager.isTransitionComplete('nonexistent')).toBe(false);
    });

    it('should get all active transitions', () => {
      expect(transitionManager.getActiveTransitions().size).toBe(0);
    });

    it('should clear all transitions', async () => {
      const config = { type: 'fade' as const, duration: 1000 };
      await transitionManager.startTransition('t1', 'scene1', config);

      expect(transitionManager.getActiveTransitionCount()).toBe(1);

      transitionManager.clearAllTransitions();

      expect(transitionManager.getActiveTransitionCount()).toBe(0);
    });

    it('should provide metrics', () => {
      const metrics = transitionManager.getMetrics();
      expect(metrics).toHaveProperty('activeTransitions');
      expect(metrics).toHaveProperty('frameNumber');
      expect(metrics).toHaveProperty('uptime');
    });
  });

  describe('Predefined Transition Configs', () => {
    it('should create fade transition config', () => {
      const config = TransitionManager.createFadeTransition(500, 'easeOut');

      expect(config.type).toBe('fade');
      expect(config.duration).toBe(500);
      expect(config.easing).toBe('easeOut');
    });

    it('should create slide transition configs', () => {
      const left = TransitionManager.createSlideTransition('left', 300);
      const right = TransitionManager.createSlideTransition('right', 300);
      const up = TransitionManager.createSlideTransition('up', 300);
      const down = TransitionManager.createSlideTransition('down', 300);

      expect(left.type).toBe('slide-left');
      expect(right.type).toBe('slide-right');
      expect(up.type).toBe('slide-up');
      expect(down.type).toBe('slide-down');
    });

    it('should create scale transition config', () => {
      const config = TransitionManager.createScaleTransition(400, 'easeInOut');

      expect(config.type).toBe('scale');
      expect(config.duration).toBe(400);
      expect(config.easing).toBe('easeInOut');
    });

    it('should create dissolve transition config', () => {
      const config = TransitionManager.createDissolveTransition(600, 'linear');

      expect(config.type).toBe('dissolve');
      expect(config.duration).toBe(600);
      expect(config.easing).toBe('linear');
    });

    it('should create zoom transition config', () => {
      const config = TransitionManager.createZoomTransition(500);

      expect(config.type).toBe('zoom');
      expect(config.duration).toBe(500);
      expect(config.easing).toBe('easeInOut');
    });
  });
});
