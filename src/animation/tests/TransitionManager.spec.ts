/**
 * Tests for Transition Manager
 * Validates scene transitions, loading animations, and micro-interactions
 */

import './setup';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TransitionManager } from '../effects/TransitionManager';
import type {
  TransitionConfig,
  SceneTransition,
  MicroInteractionConfig,
  TransitionType
} from '../effects/TransitionManagerTypes';

// Create a mock DOM element
function createMockElement(id = 'test-element'): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  element.style.opacity = '1';
  element.style.transform = 'translateX(0px)';
  document.body.appendChild(element);
  return element;
}

describe('Transition Manager', () => {
  let transitionManager: TransitionManager;

  beforeEach(() => {
    transitionManager = new TransitionManager({
      defaultDuration: 300,
      enableMetrics: true,
      reducedMotionRespect: true
    });
  });

  afterEach(() => {
    transitionManager.cleanup();
    // Clean up any test elements
    const testElements = document.querySelectorAll('[id^="test-element"]');
    testElements.forEach(el => el.remove());
  });

  describe('Scene Transitions', () => {
    it('should create a fade transition', async () => {
      const element = createMockElement('fade-test');

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 100,
        fromOpacity: 1,
        toOpacity: 0
      });

      expect(transitionId).toBeDefined();
      expect(transitionManager.getActiveTransitions()).toBe(1);

      // Wait for transition to complete
      await new Promise(resolve => setTimeout(resolve, 150));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should create a slide transition', async () => {
      const element = createMockElement('slide-test');

      const transitionId = transitionManager.transition('slide-left', element, {
        type: 'slide-left',
        duration: 200,
        fromTransform: 'translateX(0px)',
        toTransform: 'translateX(-100%)'
      });

      expect(transitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 250));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should create a scale transition', async () => {
      const element = createMockElement('scale-test');

      const transitionId = transitionManager.transition('scale', element, {
        type: 'scale',
        duration: 150,
        fromTransform: 'scale(1)',
        toTransform: 'scale(0.5)'
      });

      expect(transitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 200));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should handle transition cancellation', async () => {
      const element = createMockElement('cancel-test');

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 500,
        fromOpacity: 1,
        toOpacity: 0
      });

      expect(transitionManager.getActiveTransitions()).toBe(1);

      // Cancel the transition
      const cancelled = transitionManager.cancelTransition(transitionId);
      expect(cancelled).toBe(true);
      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should respect reduced motion preference', async () => {
      // Mock reduced motion preference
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

      const element = createMockElement('reduced-motion-test');

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 500,
        fromOpacity: 1,
        toOpacity: 0
      });

      // With reduced motion, transition should complete immediately
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });
  });

  describe('Loading Animations', () => {
    it('should create a spinner animation', async () => {
      const element = createMockElement('spinner-test');

      const animationId = transitionManager.createLoadingSpinner(element, {
        size: 40,
        color: '#ff0000',
        thickness: 4,
        speed: 1
      });

      expect(animationId).toBeDefined();
      expect(element.querySelector('.spinner')).toBeTruthy();

      // Stop the animation
      transitionManager.stopLoadingAnimation(animationId);
    });

    it('should create a skeleton loader', async () => {
      const element = createMockElement('skeleton-test');

      const animationId = transitionManager.createSkeletonLoader(element, {
        width: 200,
        height: 20,
        color: '#cccccc',
        speed: 1.5
      });

      expect(animationId).toBeDefined();
      expect(element.querySelector('.skeleton-loader')).toBeTruthy();

      transitionManager.stopLoadingAnimation(animationId);
    });

    it('should create a pulse animation', async () => {
      const element = createMockElement('pulse-test');

      const animationId = transitionManager.createPulseAnimation(element, {
        color: '#00ff00',
        duration: 1000
      });

      expect(animationId).toBeDefined();

      transitionManager.stopLoadingAnimation(animationId);
    });

    it('should create a dots animation', async () => {
      const element = createMockElement('dots-test');

      const animationId = transitionManager.createDotsAnimation(element, {
        color: '#0000ff',
        size: 8,
        count: 3,
        speed: 0.8
      });

      expect(animationId).toBeDefined();

      transitionManager.stopLoadingAnimation(animationId);
    });
  });

  describe('Micro-interactions', () => {
    it('should create hover interaction', async () => {
      const element = createMockElement('hover-test');
      element.style.cursor = 'pointer';

      const interactionId = transitionManager.createMicroInteraction(element, {
        type: 'hover',
        duration: 200,
        scale: 1.05,
        translateY: -2
      });

      expect(interactionId).toBeDefined();

      // Trigger hover
      const event = new MouseEvent('mouseenter', { bubbles: true });
      element.dispatchEvent(event);

      await new Promise(resolve => setTimeout(resolve, 250));

      // Remove interaction
      transitionManager.removeMicroInteraction(interactionId);
    });

    it('should create active/press interaction', async () => {
      const element = createMockElement('active-test');

      const interactionId = transitionManager.createMicroInteraction(element, {
        type: 'press',
        duration: 150,
        scale: 0.95,
        translateY: 1
      });

      expect(interactionId).toBeDefined();

      // Trigger press
      const event = new MouseEvent('mousedown', { bubbles: true });
      element.dispatchEvent(event);

      await new Promise(resolve => setTimeout(resolve, 200));

      transitionManager.removeMicroInteraction(interactionId);
    });

    it('should create focus interaction', async () => {
      const element = document.createElement('button');
      element.id = 'focus-test';
      document.body.appendChild(element);

      const interactionId = transitionManager.createMicroInteraction(element, {
        type: 'focus',
        duration: 200,
        scale: 1.02,
        shadow: '0 0 0 3px rgba(66, 153, 225, 0.5)'
      });

      expect(interactionId).toBeDefined();

      // Trigger focus
      const event = new FocusEvent('focus', { bubbles: true });
      element.dispatchEvent(event);

      await new Promise(resolve => setTimeout(resolve, 250));

      transitionManager.removeMicroInteraction(interactionId);
      element.remove();
    });

    it('should handle interaction removal', async () => {
      const element = createMockElement('remove-test');

      const interactionId = transitionManager.createMicroInteraction(element, {
        type: 'hover',
        duration: 200,
        scale: 1.1
      });

      expect(interactionId).toBeDefined();

      // Remove the interaction
      const removed = transitionManager.removeMicroInteraction(interactionId);
      expect(removed).toBe(true);

      // Trigger hover - should not cause errors
      const event = new MouseEvent('mouseenter', { bubbles: true });
      element.dispatchEvent(event);

      await new Promise(resolve => setTimeout(resolve, 250));
    });
  });

  describe('Transition Types', () => {
    const transitionTypes: TransitionType[] = [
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
      it(`should support ${type} transition`, async () => {
        const element = createMockElement(`${type}-test`);

        const transitionId = transitionManager.transition(type, element, {
          type,
          duration: 100
        });

        expect(transitionId).toBeDefined();

        await new Promise(resolve => setTimeout(resolve, 150));

        expect(transitionManager.getActiveTransitions()).toBe(0);
      });
    });
  });

  describe('Callback Handling', () => {
    it('should call onStart callback', async () => {
      const element = createMockElement('onstart-test');
      let startCalled = false;

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 100,
        onStart: () => {
          startCalled = true;
        }
      });

      expect(transitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 50));
      expect(startCalled).toBe(true);
    });

    it('should call onComplete callback', async () => {
      const element = createMockElement('oncomplete-test');
      let completeCalled = false;

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 100,
        onComplete: () => {
          completeCalled = true;
        }
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      expect(completeCalled).toBe(true);
    });

    it('should call onCancel callback', async () => {
      const element = createMockElement('oncancel-test');
      let cancelCalled = false;

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 500,
        onCancel: () => {
          cancelCalled = true;
        }
      });

      transitionManager.cancelTransition(transitionId);

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(cancelCalled).toBe(true);
    });
  });

  describe('Metrics', () => {
    it('should track transition metrics', async () => {
      const element = createMockElement('metrics-test');

      // Create multiple transitions
      for (let i = 0; i < 3; i++) {
        const el = createMockElement(`metrics-test-${i}`);
        transitionManager.transition('fade', el, {
          type: 'fade',
          duration: 100
        });
      }

      const metrics = transitionManager.getMetrics();
      expect(metrics.totalTransitions).toBe(3);
      expect(metrics.activeTransitions).toBe(3);

      // Wait for transitions to complete
      await new Promise(resolve => setTimeout(resolve, 200));

      const finalMetrics = transitionManager.getMetrics();
      expect(finalMetrics.completedTransitions).toBe(3);
      expect(finalMetrics.activeTransitions).toBe(0);
    });

    it('should calculate average duration', async () => {
      const element = createMockElement('avg-duration-test');

      // Create transitions with different durations
      transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 100
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const metrics = transitionManager.getMetrics();
      expect(metrics.avgDuration).toBeGreaterThan(0);
    });
  });

  describe('Batch Operations', () => {
    it('should transition multiple elements', async () => {
      const elements: HTMLElement[] = [];
      for (let i = 0; i < 3; i++) {
        elements.push(createMockElement(`batch-test-${i}`));
      }

      const transitionIds = transitionManager.transitionBatch(
        'fade',
        elements,
        {
          type: 'fade',
          duration: 100,
          fromOpacity: 0,
          toOpacity: 1
        }
      );

      expect(transitionIds).toHaveLength(3);
      expect(transitionManager.getActiveTransitions()).toBe(3);

      await new Promise(resolve => setTimeout(resolve, 150));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });
  });

  describe('Scene Navigation', () => {
    it('should handle scene transitions', async () => {
      const fromElement = createMockElement('from-scene');
      const toElement = createMockElement('to-scene');

      const sceneTransitionId = transitionManager.transitionScene(
        'game',
        'game-over',
        fromElement,
        toElement,
        { type: 'fade', duration: 200 }
      );

      expect(sceneTransitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 250));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should handle backward scene transitions', async () => {
      const fromElement = createMockElement('backward-from');
      const toElement = createMockElement('backward-to');

      const sceneTransitionId = transitionManager.transitionScene(
        'game',
        'level-select',
        fromElement,
        toElement,
        { type: 'slide-left', duration: 200, direction: 'out' }
      );

      expect(sceneTransitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 250));

      expect(transitionManager.getActiveTransitions()).toBe(0);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup all transitions', async () => {
      const element1 = createMockElement('cleanup-test-1');
      const element2 = createMockElement('cleanup-test-2');

      transitionManager.transition('fade', element1, {
        type: 'fade',
        duration: 1000
      });

      transitionManager.transition('slide', element2, {
        type: 'slide-left',
        duration: 1000
      });

      expect(transitionManager.getActiveTransitions()).toBe(2);

      transitionManager.cleanup();

      expect(transitionManager.getActiveTransitions()).toBe(0);

      const metrics = transitionManager.getMetrics();
      expect(metrics.activeTransitions).toBe(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing element gracefully', async () => {
      const transitionId = transitionManager.transition('fade', null as any, {
        type: 'fade',
        duration: 100
      });

      expect(transitionId).toBeDefined();

      await new Promise(resolve => setTimeout(resolve, 150));

      // Should complete without errors
      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should handle zero duration transitions', async () => {
      const element = createMockElement('zero-duration-test');

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: 0
      });

      expect(transitionId).toBeDefined();

      // Should complete immediately
      expect(transitionManager.getActiveTransitions()).toBe(0);
    });

    it('should handle negative duration gracefully', async () => {
      const element = createMockElement('negative-duration-test');

      const transitionId = transitionManager.transition('fade', element, {
        type: 'fade',
        duration: -100
      });

      // Should still create a transition but complete immediately
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(transitionManager.getActiveTransitions()).toBe(0);
    });
  });
});
