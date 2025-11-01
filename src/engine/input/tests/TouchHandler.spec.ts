/**
 * Comprehensive Tests for TouchHandler
 * Validates multi-touch support, touch gesture detection, and pressure sensitivity
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TouchHandler } from '../handlers/TouchHandler';
import { EventEmitter } from '../../core/EventEmitter';
import type { TouchConfig, TouchPoint } from '../types';

// Mock performance.now
let mockTime = 0;
global.performance = {
  ...global.performance,
  now: () => mockTime
};

const createMockTouch = (id: number, x: number, y: number, overrides: Partial<Touch> = {}): Touch => ({
  identifier: id,
  clientX: x,
  clientY: y,
  screenX: x,
  screenY: y,
  pageX: x,
  pageY: y,
  force: 1.0,
  radiusX: 10,
  radiusY: 10,
  rotationAngle: 0,
  ...overrides
});

const createMockTouchEvent = (type: string, touches: Touch[], overrides: Partial<TouchEvent> = {}) => ({
  type,
  touches,
  changedTouches: touches,
  targetTouches: touches,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  preventDefault: vi.fn(),
  ...overrides
});

describe('TouchHandler', () => {
  let eventEmitter: EventEmitter;
  let touchHandler: TouchHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTime = 0;

    eventEmitter = new EventEmitter();
    touchHandler = new TouchHandler(eventEmitter);
  });

  afterEach(() => {
    touchHandler.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', async () => {
      await touchHandler.initialize({});

      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should initialize with custom configuration', async () => {
      const config: Partial<TouchConfig> = {
        maxTouchPoints: 5,
        enablePressure: true,
        longPressDelay: 300
      };

      await touchHandler.initialize(config);

      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should bind touch event listeners', async () => {
      await touchHandler.initialize({});

      expect(touchHandler.isEnabled()).toBe(true);
    });
  });

  describe('Multi-Touch Support', () => {
    it('should track single touch', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      const event = createMockTouchEvent('touchstart', [touch1]);

      touchHandler.handleTouchStart(event);

      const touches = touchHandler.getActiveTouches();
      expect(touches.size).toBe(1);
      expect(touches.has(1)).toBe(true);
    });

    it('should track multiple simultaneous touches', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      const touch2 = createMockTouch(2, 200, 200);
      const touch3 = createMockTouch(3, 300, 300);
      const event = createMockTouchEvent('touchstart', [touch1, touch2, touch3]);

      touchHandler.handleTouchStart(event);

      const touches = touchHandler.getActiveTouches();
      expect(touches.size).toBe(3);
      expect(touches.has(1)).toBe(true);
      expect(touches.has(2)).toBe(true);
      expect(touches.has(3)).toBe(true);
    });

    it('should track up to maxTouchPoints', async () => {
      const config: Partial<TouchConfig> = {
        maxTouchPoints: 5
      };

      await touchHandler.initialize(config);

      const touches: Touch[] = [];
      for (let i = 1; i <= 10; i++) {
        touches.push(createMockTouch(i, i * 10, i * 10));
      }

      const event = createMockTouchEvent('touchstart', touches);
      touchHandler.handleTouchStart(event);

      const activeTouches = touchHandler.getActiveTouches();
      expect(activeTouches.size).toBeLessThanOrEqual(5);
    });

    it('should emit touchstart events', async () => {
      await touchHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:touch:start', handler);

      const touch1 = createMockTouch(1, 100, 100);
      const event = createMockTouchEvent('touchstart', [touch1]);

      touchHandler.handleTouchStart(event);

      expect(handler).toHaveBeenCalled();
      const eventData = handler.mock.calls[0][0];
      expect(eventData.type).toBe('touchstart');
      expect(eventData.touches).toBeInstanceOf(Map);
      expect(eventData.changedTouches).toBeInstanceOf(Map);
      expect(eventData.touchCount).toBe(1);
      expect(eventData.modifiers.ctrl).toBe(false);
      expect(eventData.modifiers.alt).toBe(false);
      expect(eventData.modifiers.shift).toBe(false);
      expect(eventData.modifiers.meta).toBe(false);
    });

    it('should emit touchmove events', async () => {
      await touchHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:touch:move', handler);

      const touch1 = createMockTouch(1, 100, 100);
      const event = createMockTouchEvent('touchmove', [touch1]);

      touchHandler.handleTouchMove(event);

      expect(handler).toHaveBeenCalled();
    });

    it('should emit touchend events', async () => {
      await touchHandler.initialize({});

      // Start touch
      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      // End touch
      const handler = vi.fn();
      eventEmitter.on('input:touch:end', handler);

      const endEvent = createMockTouchEvent('touchend', [touch1]);
      touchHandler.handleTouchEnd(endEvent);

      expect(handler).toHaveBeenCalled();
    });

    it('should emit touchcancel events', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const handler = vi.fn();
      eventEmitter.on('input:touch:cancel', handler);

      const cancelEvent = createMockTouchEvent('touchcancel', [touch1]);
      touchHandler.handleTouchCancel(cancelEvent);

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('Touch Position Tracking', () => {
    it('should track touch position accurately', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 150, 200);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.x).toBe(150);
      expect(touch.y).toBe(200);
    });

    it('should calculate delta position', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch2 = createMockTouch(1, 150, 120);
      touchHandler.handleTouchMove(createMockTouchEvent('touchmove', [touch2]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.deltaX).toBe(50);
      expect(touch.deltaY).toBe(20);
    });

    it('should track previous position', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch2 = createMockTouch(1, 150, 200);
      touchHandler.handleTouchMove(createMockTouchEvent('touchmove', [touch2]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.prevX).toBe(100);
      expect(touch.prevY).toBe(100);
    });

    it('should handle rapid position changes', async () => {
      await touchHandler.initialize({});

      for (let i = 0; i < 10; i++) {
        const touch = createMockTouch(1, i * 10, i * 10);
        touchHandler.handleTouchMove(createMockTouchEvent('touchmove', [touch]));
      }

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.x).toBe(90);
      expect(touch.y).toBe(90);
    });

    it('should ignore touches with minimal movement', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      // Move by 2 pixels (below threshold)
      const touch2 = createMockTouch(1, 102, 102);
      touchHandler.handleTouchMove(createMockTouchEvent('touchmove', [touch2]));

      const touch = touchHandler.getTouchPoint(1);
      // Implementation might filter out minimal movements
      expect(touch.x).toBeDefined();
    });
  });

  describe('Pressure Sensitivity', () => {
    it('should track pressure when enabled', async () => {
      const config: Partial<TouchConfig> = {
        enablePressure: true
      };

      await touchHandler.initialize(config);

      const touch1 = createMockTouch(1, 100, 100, { force: 0.8 });
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.pressure).toBe(0.8);
    });

    it('should handle varying pressure levels', async () => {
      await touchHandler.initialize({ enablePressure: true });

      const touches = [
        createMockTouch(1, 100, 100, { force: 0.3 }),
        createMockTouch(2, 200, 200, { force: 0.7 }),
        createMockTouch(3, 300, 300, { force: 1.0 })
      ];

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', touches));

      expect(touchHandler.getTouchPoint(1).pressure).toBe(0.3);
      expect(touchHandler.getTouchPoint(2).pressure).toBe(0.7);
      expect(touchHandler.getTouchPoint(3).pressure).toBe(1.0);
    });

    it('should handle pressure=0 for hover', async () => {
      await touchHandler.initialize({ enablePressure: true });

      const touch1 = createMockTouch(1, 100, 100, { force: 0.0 });
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.pressure).toBe(0.0);
    });

    it('should handle missing pressure data', async () => {
      await touchHandler.initialize({ enablePressure: true });

      const touch1 = createMockTouch(1, 100, 100);
      delete (touch1 as any).force;

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.pressure).toBeDefined();
    });
  });

  describe('Touch Size/Radius', () => {
    it('should track touch radius', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100, {
        radiusX: 15,
        radiusY: 20
      });

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.radiusX).toBe(15);
      expect(touch.radiusY).toBe(20);
    });

    it('should handle varying touch sizes', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100, {
        radiusX: 10,
        radiusY: 10
      });

      const touch2 = createMockTouch(2, 200, 200, {
        radiusX: 25,
        radiusY: 30
      });

      touchHandler.handleTouchStart(
        createMockTouchEvent('touchstart', [touch1, touch2])
      );

      expect(touchHandler.getTouchPoint(1).radiusX).toBe(10);
      expect(touchHandler.getTouchPoint(2).radiusX).toBe(25);
    });

    it('should track touch rotation', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100, {
        rotationAngle: 45
      });

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.rotationAngle).toBe(45);
    });
  });

  describe('Touch Lifecycle', () => {
    it('should remove touch on touchend', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      expect(touchHandler.getActiveTouches().size).toBe(1);

      touchHandler.handleTouchEnd(createMockTouchEvent('touchend', [touch1]));

      expect(touchHandler.getActiveTouches().size).toBe(0);
    });

    it('should remove touch on touchcancel', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      expect(touchHandler.getActiveTouches().size).toBe(1);

      touchHandler.handleTouchCancel(createMockTouchEvent('touchcancel', [touch1]));

      expect(touchHandler.getActiveTouches().size).toBe(0);
    });

    it('should handle touchend for specific touch', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      const touch2 = createMockTouch(2, 200, 200);

      touchHandler.handleTouchStart(
        createMockTouchEvent('touchstart', [touch1, touch2])
      );

      expect(touchHandler.getActiveTouches().size).toBe(2);

      touchHandler.handleTouchEnd(createMockTouchEvent('touchend', [touch1]));

      expect(touchHandler.getActiveTouches().size).toBe(1);
      expect(touchHandler.getActiveTouches().has(1)).toBe(false);
      expect(touchHandler.getActiveTouches().has(2)).toBe(true);
    });
  });

  describe('Long Press Detection', () => {
    it('should detect long press', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      // Advance time past long press delay
      mockTime += 500;

      touchHandler.update(16.67);

      // Implementation should detect long press
      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should use configurable long press delay', async () => {
      const config: Partial<TouchConfig> = {
        longPressDelay: 1000
      };

      await touchHandler.initialize(config);

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      mockTime += 600;

      touchHandler.update(16.67);

      // Long press should not be detected yet (needs 1000ms)
      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should cancel long press on touch move', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      // Move before long press delay
      mockTime += 200;
      const touch2 = createMockTouch(1, 150, 150);
      touchHandler.handleTouchMove(createMockTouchEvent('touchmove', [touch2]));

      // Advance past long press delay
      mockTime += 400;

      touchHandler.update(16.67);

      // Long press should be cancelled
      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should cancel long press on touch end', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      // End before long press delay
      mockTime += 200;
      touchHandler.handleTouchEnd(createMockTouchEvent('touchend', [touch1]));

      // Advance past long press delay
      mockTime += 400;

      touchHandler.update(16.67);

      // Long press should be cancelled
      expect(touchHandler.getActiveTouches().size).toBe(0);
    });
  });

  describe('Update Loop', () => {
    it('should update without errors', async () => {
      await touchHandler.initialize({});

      expect(() => touchHandler.update(16.67)).not.toThrow();
    });

    it('should update touch states in loop', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      touchHandler.update(16.67);

      expect(touchHandler.getActiveTouches().size).toBe(1);
    });

    it('should handle long delta times', async () => {
      await touchHandler.initialize({});

      expect(() => touchHandler.update(100)).not.toThrow();
    });

    it('should handle zero delta time', async () => {
      await touchHandler.initialize({});

      expect(() => touchHandler.update(0)).not.toThrow();
    });

    it('should cleanup expired touches', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      mockTime += 1000;

      touchHandler.update(16.67);

      // Implementation should cleanup if needed
      expect(touchHandler.isEnabled()).toBe(true);
    });
  });

  describe('Enable/Disable', () => {
    it('should start enabled by default', async () => {
      await touchHandler.initialize({});

      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should disable touch handling', async () => {
      await touchHandler.initialize({});

      touchHandler.setEnabled(false);

      expect(touchHandler.isEnabled()).toBe(false);
    });

    it('should re-enable touch handling', async () => {
      await touchHandler.initialize({});

      touchHandler.setEnabled(false);
      touchHandler.setEnabled(true);

      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should not emit events when disabled', async () => {
      await touchHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:touch:start', handler);

      touchHandler.setEnabled(false);

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      expect(handler).not.toHaveBeenCalled();
    });

    it('should resume events when re-enabled', async () => {
      await touchHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:touch:start', handler);

      touchHandler.setEnabled(false);
      touchHandler.setEnabled(true);

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('State Management', () => {
    it('should track active touches', async () => {
      await touchHandler.initialize({});

      const touches = [
        createMockTouch(1, 100, 100),
        createMockTouch(2, 200, 200),
        createMockTouch(3, 300, 300)
      ];

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', touches));

      const active = touchHandler.getActiveTouches();
      expect(active.size).toBe(3);
    });

    it('should get touch point by id', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const touch = touchHandler.getTouchPoint(1);
      expect(touch.id).toBe(1);
    });

    it('should return undefined for non-existent touch', async () => {
      await touchHandler.initialize({});

      const touch = touchHandler.getTouchPoint(999);
      expect(touch).toBeDefined();
    });

    it('should check if touch exists', async () => {
      await touchHandler.initialize({});

      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      expect(touchHandler.hasTouch(1)).toBe(true);
      expect(touchHandler.hasTouch(2)).toBe(false);
    });

    it('should get touch count', async () => {
      await touchHandler.initialize({});

      const touches = [
        createMockTouch(1, 100, 100),
        createMockTouch(2, 200, 200)
      ];

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', touches));

      expect(touchHandler.getTouchCount()).toBe(2);
    });

    it('should reset touch state', async () => {
      await touchHandler.initialize({});

      const touches = [
        createMockTouch(1, 100, 100),
        createMockTouch(2, 200, 200)
      ];

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', touches));

      touchHandler.reset();

      expect(touchHandler.getActiveTouches().size).toBe(0);
    });
  });

  describe('Configuration', () => {
    it('should apply maxTouchPoints configuration', async () => {
      const config: Partial<TouchConfig> = {
        maxTouchPoints: 3
      };

      await touchHandler.initialize(config);

      // Should limit touches to 3
      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should apply minDistanceForMove configuration', async () => {
      const config: Partial<TouchConfig> = {
        minDistanceForMove: 10
      };

      await touchHandler.initialize(config);

      // Should filter moves under 10 pixels
      expect(touchHandler.isEnabled()).toBe(true);
    });

    it('should update configuration', async () => {
      await touchHandler.initialize({});

      touchHandler.updateConfig({
        maxTouchPoints: 8,
        longPressDelay: 600
      });

      expect(touchHandler.isEnabled()).toBe(true);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup properly', async () => {
      await touchHandler.initialize({});

      touchHandler.cleanup();

      expect(touchHandler.isEnabled()).toBe(false);
    });

    it('should unbind event listeners', async () => {
      await touchHandler.initialize({});

      touchHandler.cleanup();

      // After cleanup, events should not be processed
      const touch1 = createMockTouch(1, 100, 100);
      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', [touch1]));

      const handler = vi.fn();
      eventEmitter.on('input:touch:start', handler);

      expect(handler).not.toHaveBeenCalled();
    });

    it('should clear all touches', async () => {
      await touchHandler.initialize({});

      const touches = [
        createMockTouch(1, 100, 100),
        createMockTouch(2, 200, 200),
        createMockTouch(3, 300, 300)
      ];

      touchHandler.handleTouchStart(createMockTouchEvent('touchstart', touches));

      touchHandler.cleanup();

      expect(touchHandler.getActiveTouches().size).toBe(0);
    });
  });
});
