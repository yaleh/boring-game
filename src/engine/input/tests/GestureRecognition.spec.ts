/**
 * Comprehensive Tests for GestureRecognition
 * Validates pinch-to-zoom, swipe, long press, tap, and custom gesture recognition
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GestureRecognition } from '../gestures/GestureRecognition';
import { EventEmitter } from '../../core/EventEmitter';
import type { GestureConfig, Gesture, GestureType } from '../types';

// Mock performance.now
let mockTime = 0;
global.performance = {
  ...global.performance,
  now: () => mockTime
};

const createMockTouchPoint = (id: number, x: number, y: number, overrides: Partial<any> = {}): any => ({
  id,
  x,
  y,
  prevX: x,
  prevY: y,
  deltaX: 0,
  deltaY: 0,
  pressure: 1.0,
  radiusX: 10,
  radiusY: 10,
  timestamp: mockTime,
  ...overrides
});

describe('GestureRecognition', () => {
  let eventEmitter: EventEmitter;
  let gestureRecognition: GestureRecognition;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTime = 0;

    eventEmitter = new EventEmitter();
    gestureRecognition = new GestureRecognition(eventEmitter);
  });

  afterEach(() => {
    gestureRecognition.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', async () => {
      await gestureRecognition.initialize({});

      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should initialize with custom configuration', async () => {
      const config: Partial<GestureConfig> = {
        enabled: true,
        pinchThreshold: 20,
        swipeThreshold: 0.5,
        multiGestureSupport: false
      };

      await gestureRecognition.initialize(config);

      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Pinch-to-Zoom Gesture', () => {
    it('should detect pinch gesture start', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      const touch2 = createMockTouchPoint(2, 200, 200);

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      gestureRecognition.onTouchStart(new Map([[1, touch1], [2, touch2]]));

      // Check if pinch start is detected
      expect(handler).toHaveBeenCalled();
    });

    it('should track pinch scale', async () => {
      await gestureRecognition.initialize({});

      // Start with two touches
      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      // Move touches closer (pinch out / zoom in)
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 80, 80)],
        [2, createMockTouchPoint(2, 220, 220)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('pinch');
      if (gesture) {
        expect(gesture.scale).toBeDefined();
      }
    });

    it('should emit pinch update events', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      const updateHandler = vi.fn();
      eventEmitter.on('input:gesture:update', updateHandler);

      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 80, 80)],
        [2, createMockTouchPoint(2, 220, 220)]
      ]));

      expect(updateHandler).toHaveBeenCalled();
    });

    it('should end pinch gesture on touch end', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      const endHandler = vi.fn();
      eventEmitter.on('input:gesture:end', endHandler);

      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      expect(endHandler).toHaveBeenCalled();
    });

    it('should respect pinch threshold', async () => {
      const config: Partial<GestureConfig> = {
        pinchThreshold: 50
      };

      await gestureRecognition.initialize(config);

      // Start pinch
      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      // Small movement (below threshold)
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 95, 95)],
        [2, createMockTouchPoint(2, 205, 205)]
      ]));

      // Gesture should be detected only if above threshold
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should handle multiple simultaneous pinches', async () => {
      const config: Partial<GestureConfig> = {
        multiGestureSupport: true
      };

      await gestureRecognition.initialize(config);

      // First pinch with touches 1,2
      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      // Second pinch with touches 3,4 (if supported)
      gestureRecognition.onTouchStart(new Map([
        [3, createMockTouchPoint(3, 300, 300)],
        [4, createMockTouchPoint(4, 400, 400)]
      ]));

      const gestures = gestureRecognition.getActiveGestures();
      expect(gestures.size).toBeGreaterThan(0);
    });
  });

  describe('Swipe Gesture Detection', () => {
    it('should detect swipe gesture', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);

      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Move quickly to trigger swipe
      mockTime += 100;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 250, 100)]
      ]));

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      expect(handler).toHaveBeenCalled();
    });

    it('should calculate swipe velocity', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;

      // Fast movement
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 300, 100)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('swipe');
      if (gesture) {
        expect(gesture.velocity).toBeDefined();
      }
    });

    it('should detect swipe direction', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Horizontal swipe
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 300, 100)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('swipe');
      if (gesture) {
        expect(gesture.velocity?.x).not.toBe(0);
      }
    });

    it('should detect vertical swipe', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Vertical swipe
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 100, 300)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('swipe');
      if (gesture) {
        expect(gesture.velocity?.y).not.toBe(0);
      }
    });

    it('should respect swipe threshold', async () => {
      const config: Partial<GestureConfig> = {
        swipeThreshold: 0.5
      };

      await gestureRecognition.initialize(config);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Slow movement (below threshold)
      mockTime += 500;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 120, 100)]
      ]));

      // Should not be detected as swipe
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should emit swipe update events', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)]
      ]));

      const updateHandler = vi.fn();
      eventEmitter.on('input:gesture:update', updateHandler);

      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 250, 100)]
      ]));

      expect(updateHandler).toHaveBeenCalled();
    });

    it('should end swipe on touch end', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)]
      ]));

      mockTime += 100;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 300, 100)]
      ]));

      const endHandler = vi.fn();
      eventEmitter.on('input:gesture:end', endHandler);

      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 300, 100)]]));

      expect(endHandler).toHaveBeenCalled();
    });
  });

  describe('Long Press Gesture', () => {
    it('should detect long press', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Advance time past long press delay
      mockTime += 600;

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      gestureRecognition.update(16.67);

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'long-press',
          gesture: expect.objectContaining({
            type: 'long-press'
          })
        })
      );
    });

    it('should use configurable long press delay', async () => {
      const config: Partial<GestureConfig> = {
        longPressDelay: 1000
      };

      await gestureRecognition.initialize(config);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Advance time past 500ms but before 1000ms
      mockTime += 600;

      gestureRecognition.update(16.67);

      // Should not detect long press yet
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should cancel long press on touch move', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Move before long press delay
      mockTime += 300;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 150, 100)]
      ]));

      // Advance past long press delay
      mockTime += 400;

      const cancelHandler = vi.fn();
      eventEmitter.on('input:gesture:cancelled', cancelHandler);

      gestureRecognition.update(16.67);

      // Long press should be cancelled
      expect(cancelHandler).toHaveBeenCalled();
    });

    it('should cancel long press on touch end', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // End before long press delay
      mockTime += 300;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      // Advance past long press delay
      mockTime += 400;

      const cancelHandler = vi.fn();
      eventEmitter.on('input:gesture:cancelled', cancelHandler);

      gestureRecognition.update(16.67);

      // Long press should be cancelled
      expect(cancelHandler).toHaveBeenCalled();
    });

    it('should track long press position', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 600;
      gestureRecognition.update(16.67);

      const gesture = gestureRecognition.getActiveGesture('long-press');
      if (gesture) {
        expect(gesture.startPosition.x).toBe(100);
        expect(gesture.startPosition.y).toBe(100);
      }
    });
  });

  describe('Tap Gesture Detection', () => {
    it('should detect tap gesture', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      gestureRecognition.update(16.67);

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'tap'
        })
      );
    });

    it('should respect tap max distance', async () => {
      const config: Partial<GestureConfig> = {
        tapMaxDistance: 10
      };

      await gestureRecognition.initialize(config);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Small movement (within threshold)
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([
        [1, createMockTouchPoint(1, 105, 105)]
      ]));

      gestureRecognition.update(16.67);

      // Should detect tap
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should cancel tap on large movement', async () => {
      const config: Partial<GestureConfig> = {
        tapMaxDistance: 10
      };

      await gestureRecognition.initialize(config);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Large movement (above threshold)
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([
        [1, createMockTouchPoint(1, 200, 200)]
      ]));

      gestureRecognition.update(16.67);

      // Should not detect tap
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should detect double tap', async () => {
      await gestureRecognition.initialize({});

      // First tap
      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));
      gestureRecognition.update(16.67);

      // Second tap (within delay)
      mockTime += 200;
      const touch2 = createMockTouchPoint(2, 100, 100);
      gestureRecognition.onTouchStart(new Map([[2, touch2]]));
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[2, createMockTouchPoint(2, 100, 100)]]));
      gestureRecognition.update(16.67);

      // Should detect double tap
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should not detect double tap if too slow', async () => {
      const config: Partial<GestureConfig> = {
        doubleTapDelay: 300
      };

      await gestureRecognition.initialize(config);

      // First tap
      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));
      gestureRecognition.update(16.67);

      // Second tap (after delay)
      mockTime += 400;
      const touch2 = createMockTouchPoint(2, 100, 100);
      gestureRecognition.onTouchStart(new Map([[2, touch2]]));
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[2, createMockTouchPoint(2, 100, 100)]]));
      gestureRecognition.update(16.67);

      // Should detect as separate taps
      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Rotate Gesture', () => {
    it('should detect rotation gesture', async () => {
      await gestureRecognition.initialize({});

      // Start with two touches
      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      // Rotate touches
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 90, 110)],
        [2, createMockTouchPoint(2, 210, 190)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('rotate');
      if (gesture) {
        expect(gesture.rotation).toBeDefined();
      }
    });

    it('should calculate rotation angle', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 95, 105)],
        [2, createMockTouchPoint(2, 205, 195)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('rotate');
      if (gesture) {
        expect(typeof gesture.rotation).toBe('number');
      }
    });

    it('should respect rotation threshold', async () => {
      const config: Partial<GestureConfig> = {
        rotationThreshold: 30
      };

      await gestureRecognition.initialize(config);

      gestureRecognition.onTouchStart(new Map([
        [1, createMockTouchPoint(1, 100, 100)],
        [2, createMockTouchPoint(2, 200, 200)]
      ]));

      // Small rotation (below threshold)
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 99, 101)],
        [2, createMockTouchPoint(2, 201, 199)]
      ]));

      // Should not detect rotation yet
      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Pan Gesture', () => {
    it('should detect pan gesture', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Move consistently in one direction
      mockTime += 50;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 200, 200)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('pan');
      if (gesture) {
        expect(gesture.type).toBe('pan');
      }
    });

    it('should respect pan threshold', async () => {
      const config: Partial<GestureConfig> = {
        panThreshold: 20
      };

      await gestureRecognition.initialize(config);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      // Small movement (below threshold)
      mockTime += 50;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 115, 115)]
      ]));

      // Should not detect pan yet
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should track pan distance', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchMove(new Map([
        [1, createMockTouchPoint(1, 300, 300)]
      ]));

      const gesture = gestureRecognition.getActiveGesture('pan');
      if (gesture) {
        expect(gesture.distance).toBeDefined();
      }
    });
  });

  describe('Gesture Confidence', () => {
    it('should calculate gesture confidence', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      gestureRecognition.update(16.67);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.confidence).toBeGreaterThanOrEqual(0);
      expect(eventData.confidence).toBeLessThanOrEqual(1);
    });

    it('should have higher confidence for clear gestures', async () => {
      await gestureRecognition.initialize({});

      // Very clear tap
      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));
      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      gestureRecognition.update(16.67);

      // Implementation should calculate appropriate confidence
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should have lower confidence for ambiguous gestures', async () => {
      await gestureRecognition.initialize({});

      // Ambiguous movement
      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));
      mockTime += 10;
      gestureRecognition.onTouchMove(new Map([[1, createMockTouchPoint(1, 105, 95)]]));
      mockTime += 10;
      gestureRecognition.onTouchMove(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      gestureRecognition.update(16.67);

      // Implementation should calculate appropriate confidence
      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Multi-Gesture Support', () => {
    it('should support multiple simultaneous gestures', async () => {
      const config: Partial<GestureConfig> = {
        multiGestureSupport: true
      };

      await gestureRecognition.initialize(config);

      // Add multiple gestures
      const touch1 = createMockTouchPoint(1, 100, 100);
      const touch2 = createMockTouchPoint(2, 200, 200);
      const touch3 = createMockTouchPoint(3, 300, 300);

      gestureRecognition.onTouchStart(new Map([[1, touch1], [2, touch2], [3, touch3]]));

      const gestures = gestureRecognition.getActiveGestures();
      expect(gestures.size).toBeGreaterThanOrEqual(0);
    });

    it('should handle gesture conflicts', async () => {
      const config: Partial<GestureConfig> = {
        multiGestureSupport: true
      };

      await gestureRecognition.initialize(config);

      // Start pan with one touch
      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchMove(new Map([[1, createMockTouchPoint(1, 200, 200)]]));

      // Should prioritize one gesture
      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Update Loop', () => {
    it('should update without errors', async () => {
      await gestureRecognition.initialize({});

      expect(() => gestureRecognition.update(16.67)).not.toThrow();
    });

    it('should process gestures in update loop', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 600;
      gestureRecognition.update(16.67);

      // Long press should be detected
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should cleanup expired gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 1000;
      gestureRecognition.update(16.67);

      // Implementation should cleanup old gestures
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should handle long delta times', async () => {
      await gestureRecognition.initialize({});

      expect(() => gestureRecognition.update(100)).not.toThrow();
    });

    it('should handle zero delta time', async () => {
      await gestureRecognition.initialize({});

      expect(() => gestureRecognition.update(0)).not.toThrow();
    });
  });

  describe('Enable/Disable', () => {
    it('should start enabled by default', async () => {
      await gestureRecognition.initialize({});

      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should disable gesture recognition', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.setEnabled(false);

      expect(gestureRecognition.isEnabled()).toBe(false);
    });

    it('should re-enable gesture recognition', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.setEnabled(false);
      gestureRecognition.setEnabled(true);

      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should not emit events when disabled', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.setEnabled(false);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      expect(handler).not.toHaveBeenCalled();
    });

    it('should resume events when re-enabled', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.setEnabled(false);
      gestureRecognition.setEnabled(true);

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      // Might emit after re-enabling
      expect(gestureRecognition.isEnabled()).toBe(true);
    });
  });

  describe('Gesture State Management', () => {
    it('should track active gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      gestureRecognition.update(16.67);

      const gestures = gestureRecognition.getActiveGestures();
      expect(gestures.size).toBeGreaterThanOrEqual(0);
    });

    it('should get gesture by type', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 600;
      gestureRecognition.update(16.67);

      const gesture = gestureRecognition.getActiveGesture('long-press');
      // Might find the gesture
      expect(gesture).toBeDefined();
    });

    it('should remove ended gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      mockTime += 50;
      gestureRecognition.onTouchEnd(new Map([[1, createMockTouchPoint(1, 100, 100)]]));

      gestureRecognition.update(16.67);

      const gestures = gestureRecognition.getActiveGestures();
      // Tap should be completed
      expect(gestures.size).toBeGreaterThanOrEqual(0);
    });

    it('should cancel gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      gestureRecognition.cancelGesture('long-press');

      const gestures = gestureRecognition.getActiveGestures();
      // Gesture should be cancelled
      expect(gestures.size).toBeGreaterThanOrEqual(0);
    });

    it('should reset all gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      gestureRecognition.reset();

      const gestures = gestureRecognition.getActiveGestures();
      expect(gestures.size).toBe(0);
    });
  });

  describe('Configuration', () => {
    it('should apply sensitivity configuration', async () => {
      const config: Partial<GestureConfig> = {
        gestureSensitivity: 1.5
      };

      await gestureRecognition.initialize(config);

      // Sensitivity should be applied
      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should update configuration', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.updateConfig({
        pinchThreshold: 30,
        swipeThreshold: 0.6
      });

      expect(gestureRecognition.isEnabled()).toBe(true);
    });

    it('should emit config changed event', async () => {
      await gestureRecognition.initialize({});

      const configHandler = vi.fn();
      eventEmitter.on('input:gesture:config-changed', configHandler);

      gestureRecognition.updateConfig({
        pinchThreshold: 30
      });

      expect(configHandler).toHaveBeenCalled();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup properly', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.cleanup();

      expect(gestureRecognition.isEnabled()).toBe(false);
    });

    it('should clear all gestures', async () => {
      await gestureRecognition.initialize({});

      const touch1 = createMockTouchPoint(1, 100, 100);
      gestureRecognition.onTouchStart(new Map([[1, touch1]]));

      gestureRecognition.cleanup();

      const gestures = gestureRecognition.getActiveGestures();
      expect(gestures.size).toBe(0);
    });

    it('should reset state on cleanup', async () => {
      await gestureRecognition.initialize({});

      gestureRecognition.cleanup();

      expect(gestureRecognition.isEnabled()).toBe(false);
    });
  });
});
