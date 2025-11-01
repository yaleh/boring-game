/**
 * Tests for Visual Effects Manager
 * Validates the integration of particle system and transition manager
 */

import './setup';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { VisualEffectsManager } from '../effects/VisualEffectsManager';

// Create a mock DOM element
function createMockElement(id = 'test-element'): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  document.body.appendChild(element);
  return element;
}

describe('Visual Effects Manager', () => {
  let effectsManager: VisualEffectsManager;

  beforeEach(() => {
    effectsManager = new VisualEffectsManager({
      particleSystem: {
        maxParticles: 500,
        defaultLife: 1000,
        defaultSize: 5,
        defaultSpeed: 100,
        enableGravity: true,
        enableFriction: true,
        performanceMode: 'high',
        throttleParticleCount: false,
        lowEndDeviceThreshold: 0
      },
      transitionManager: {
        defaultDuration: 300,
        enableMetrics: true,
        reducedMotionRespect: true
      }
    });
  });

  afterEach(() => {
    effectsManager.cleanup();
    const testElements = document.querySelectorAll('[id^="test-"]');
    testElements.forEach(el => el.remove());
  });

  describe('Particle Effects - Tile Interactions', () => {
    it('should spawn tile click effect', () => {
      const effectId = effectsManager.spawnTileClickEffect(100, 100);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should spawn tile match effect', () => {
      const effectId = effectsManager.spawnTileMatchEffect(150, 150);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should spawn tile explosion effect', () => {
      const effectId = effectsManager.spawnTileExplosionEffect(200, 200);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should accept custom options for tile effects', () => {
      const effectId = effectsManager.spawnTileClickEffect(100, 100, {
        count: 30,
        speed: 200,
        colors: ['#ff0000', '#00ff00']
      });

      expect(effectId).toBeDefined();
    });
  });

  describe('Particle Effects - Celebrations', () => {
    it('should spawn win effect', () => {
      const effectId = effectsManager.spawnWinEffect(250, 250);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should spawn lose effect', () => {
      const effectId = effectsManager.spawnLoseEffect(300, 300);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should spawn level up effect', () => {
      const effectId = effectsManager.spawnLevelUpEffect(350, 350);

      expect(effectId).toBeDefined();

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should call onComplete callback for win effect', async () => {
      let completed = false;

      effectsManager.spawnWinEffect(400, 400, {
        onComplete: () => {
          completed = true;
        }
      });

      // Wait for effect to complete
      await new Promise(resolve => setTimeout(resolve, 2600));

      expect(completed).toBe(true);
    });
  });

  describe('Transition Effects', () => {
    it('should fade in element', () => {
      const element = createMockElement('fadein-test');

      const transitionId = effectsManager.fadeIn(element, 100);

      expect(transitionId).toBeDefined();
      expect(effectsManager.getActiveTransitionCount()).toBe(1);
    });

    it('should fade out element', () => {
      const element = createMockElement('fadeout-test');

      const transitionId = effectsManager.fadeOut(element, 100);

      expect(transitionId).toBeDefined();
      expect(effectsManager.getActiveTransitionCount()).toBe(1);
    });

    it('should slide element in from left', () => {
      const element = createMockElement('slideleft-test');

      const transitionId = effectsManager.slideInLeft(element, 200);

      expect(transitionId).toBeDefined();
    });

    it('should slide element out to left', () => {
      const element = createMockElement('slideright-test');

      const transitionId = effectsManager.slideOutLeft(element, 200);

      expect(transitionId).toBeDefined();
    });

    it('should scale element', () => {
      const element = createMockElement('scale-test');

      const transitionId = effectsManager.scaleElement(element, 0.8, 150);

      expect(transitionId).toBeDefined();
    });

    it('should handle custom transition with element', () => {
      const element = createMockElement('custom-transition-test');

      const transitionId = effectsManager.transitionElement(
        'fade',
        element,
        {
          duration: 200,
          onComplete: () => {}
        }
      );

      expect(transitionId).toBeDefined();
    });
  });

  describe('Scene Transitions', () => {
    it('should transition between scenes', () => {
      const fromElement = createMockElement('from-scene');
      const toElement = createMockElement('to-scene');

      const transitionId = effectsManager.transitionScene(
        'main-menu',
        'game',
        fromElement,
        toElement,
        'fade',
        300
      );

      expect(transitionId).toBeDefined();
    });

    it('should handle backward scene transitions', () => {
      const fromElement = createMockElement('backward-from');
      const toElement = createMockElement('backward-to');

      const transitionId = effectsManager.transitionScene(
        'game',
        'main-menu',
        fromElement,
        toElement,
        'slide-left',
        400
      );

      expect(transitionId).toBeDefined();
    });
  });

  describe('Loading Animations', () => {
    it('should create loading spinner', () => {
      const element = createMockElement('spinner-test');

      const animationId = effectsManager.createLoadingSpinner(element, {
        size: 40,
        color: '#3b82f6',
        thickness: 4,
        speed: 1
      });

      expect(animationId).toBeDefined();
      expect(element.querySelector('.spinner')).toBeTruthy();
    });

    it('should create skeleton loader', () => {
      const element = createMockElement('skeleton-test');

      const animationId = effectsManager.createSkeletonLoader(element, {
        width: 200,
        height: 20,
        color: '#cccccc',
        speed: 1
      });

      expect(animationId).toBeDefined();
      expect(element.querySelector('.skeleton-loader')).toBeTruthy();
    });

    it('should create pulse animation', () => {
      const element = createMockElement('pulse-test');

      const animationId = effectsManager.createPulseAnimation(element, {
        color: '#10b981',
        duration: 1000
      });

      expect(animationId).toBeDefined();
    });

    it('should create dots animation', () => {
      const element = createMockElement('dots-test');

      const animationId = effectsManager.createDotsAnimation(element, {
        color: '#3b82f6',
        size: 8,
        count: 3,
        speed: 1
      });

      expect(animationId).toBeDefined();
    });

    it('should stop loading animation', () => {
      const element = createMockElement('stop-animation-test');

      const animationId = effectsManager.createLoadingSpinner(element, {
        size: 30
      });

      const stopped = effectsManager.stopLoadingAnimation(animationId);
      expect(stopped).toBe(true);
    });
  });

  describe('Micro-interactions', () => {
    it('should add hover effect', () => {
      const element = createMockElement('hover-effect-test');

      const interactionId = effectsManager.addHoverEffect(element, {
        scale: 1.05,
        translateY: -2,
        color: '#3b82f6'
      });

      expect(interactionId).toBeDefined();

      // Trigger hover
      const event = new MouseEvent('mouseenter', { bubbles: true });
      element.dispatchEvent(event);
    });

    it('should add press effect', () => {
      const element = createMockElement('press-effect-test');

      const interactionId = effectsManager.addPressEffect(element, {
        scale: 0.95,
        translateY: 1
      });

      expect(interactionId).toBeDefined();

      // Trigger press
      const event = new MouseEvent('mousedown', { bubbles: true });
      element.dispatchEvent(event);
    });

    it('should add focus effect', () => {
      const element = document.createElement('button');
      element.id = 'focus-effect-test';
      document.body.appendChild(element);

      const interactionId = effectsManager.addFocusEffect(element, {
        scale: 1.02,
        shadow: '0 0 0 3px rgba(59, 130, 246, 0.5)'
      });

      expect(interactionId).toBeDefined();

      // Trigger focus
      const event = new FocusEvent('focus', { bubbles: true });
      element.dispatchEvent(event);

      element.remove();
    });

    it('should remove micro-interaction', () => {
      const element = createMockElement('remove-interaction-test');

      const interactionId = effectsManager.addHoverEffect(element);

      const removed = effectsManager.removeMicroInteraction(interactionId);
      expect(removed).toBe(true);
    });
  });

  describe('Game-specific Effects', () => {
    it('should animate tile interaction', () => {
      const tile = createMockElement('tile-test');

      effectsManager.animateTileInteraction(tile, true);

      expect(tile.style.transition).toContain('background-color');
    });

    it('should create victory celebration', () => {
      const container = createMockElement('victory-container');

      effectsManager.createVictoryCelebration(container, {
        particleCount: 50,
        includeText: false
      });

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should create defeat animation', () => {
      const container = createMockElement('defeat-container');

      effectsManager.createDefeatAnimation(container, {
        particleCount: 30,
        includeText: false
      });

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
    });

    it('should show and hide loading state', () => {
      const element = createMockElement('loading-state-test');

      const animationId = effectsManager.showLoadingState(element, 'spinner');

      expect(animationId).toBeDefined();

      effectsManager.hideLoadingState(element, animationId, 200);

      // Should fade out
      expect(element.style.opacity).toBe('0');
    });
  });

  describe('Metrics and Monitoring', () => {
    it('should track active particle count', () => {
      effectsManager.spawnTileClickEffect(100, 100);
      effectsManager.spawnTileMatchEffect(200, 200);

      const count = effectsManager.getActiveParticleCount();
      expect(count).toBeGreaterThan(0);
    });

    it('should track active transition count', () => {
      const element = createMockElement('metrics-test');

      effectsManager.fadeIn(element, 1000);

      const count = effectsManager.getActiveTransitionCount();
      expect(count).toBeGreaterThan(0);
    });

    it('should provide combined metrics', () => {
      effectsManager.spawnTileClickEffect(100, 100);

      const element = createMockElement('combined-metrics-test');
      effectsManager.fadeIn(element, 1000);

      const metrics = effectsManager.getMetrics();

      expect(metrics).toHaveProperty('particles');
      expect(metrics).toHaveProperty('transitions');
      expect(metrics).toHaveProperty('totalActiveEffects');

      expect(metrics.particles.activeParticles).toBeGreaterThan(0);
      expect(metrics.transitions.activeTransitions).toBeGreaterThan(0);
      expect(metrics.totalActiveEffects).toBeGreaterThan(0);
    });

    it('should check for low-end devices', () => {
      // Initially, with no particles, it should be considered low-end
      const isLowEnd = effectsManager.isLowEndDevice();
      // The logic checks active particles < 50, which would be true initially
      expect(isLowEnd).toBe(true);
    });
  });

  describe('Effect Cancellation', () => {
    it('should cancel particle effect', () => {
      const effectId = effectsManager.spawnTileClickEffect(100, 100);

      const cancelled = effectsManager.cancelEffect(effectId);
      expect(cancelled).toBe(true);
    });

    it('should handle invalid effect ID', () => {
      const cancelled = effectsManager.cancelEffect('invalid-id');
      expect(cancelled).toBe(false);
    });
  });

  describe('Performance Optimization', () => {
    it('should reduce effects quality', () => {
      effectsManager.reduceEffectsQuality();
      // Just ensure it doesn't throw an error
      expect(true).toBe(true);
    });

    it('should enable high quality effects', () => {
      effectsManager.enableHighQualityEffects();
      // Just ensure it doesn't throw an error
      expect(true).toBe(true);
    });
  });

  describe('Utility Methods', () => {
    it('should handle multiple effects simultaneously', () => {
      // Spawn multiple particle effects
      effectsManager.spawnTileClickEffect(100, 100);
      effectsManager.spawnTileMatchEffect(200, 200);
      effectsManager.spawnWinEffect(300, 300);

      // Create multiple transitions
      const el1 = createMockElement('multi-1');
      const el2 = createMockElement('multi-2');
      const el3 = createMockElement('multi-3');

      effectsManager.fadeIn(el1, 1000);
      effectsManager.slideInLeft(el2, 1000);
      effectsManager.scaleElement(el3, 0.9, 1000);

      const metrics = effectsManager.getMetrics();
      expect(metrics.totalActiveEffects).toBeGreaterThan(0);
    });

    it('should handle custom transition types', () => {
      const element = createMockElement('custom-type-test');

      const transitionTypes: any[] = [
        'fade',
        'slide-left',
        'slide-right',
        'slide-up',
        'slide-down',
        'scale',
        'rotate',
        'flip',
        'zoom',
        'none'
      ];

      transitionTypes.forEach(type => {
        const transitionId = effectsManager.transitionElement(
          type,
          element,
          { duration: 100 }
        );
        expect(transitionId).toBeDefined();
      });
    });
  });

  describe('Cleanup', () => {
    it('should cleanup all effects', () => {
      // Create various effects
      effectsManager.spawnTileClickEffect(100, 100);

      const element = createMockElement('cleanup-test');
      effectsManager.fadeIn(element, 1000);
      effectsManager.addHoverEffect(element);

      // Verify effects exist
      expect(effectsManager.getActiveParticleCount()).toBeGreaterThan(0);
      expect(effectsManager.getActiveTransitionCount()).toBeGreaterThan(0);

      // Cleanup
      effectsManager.cleanup();

      // Verify all effects are cleaned up
      expect(effectsManager.getActiveParticleCount()).toBe(0);
      expect(effectsManager.getActiveTransitionCount()).toBe(0);

      const metrics = effectsManager.getMetrics();
      expect(metrics.particles.activeParticles).toBe(0);
      expect(metrics.transitions.activeTransitions).toBe(0);
    });
  });
});
