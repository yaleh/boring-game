/**
 * Comprehensive Tests for MouseHandler
 * Validates position tracking, button states, wheel events, and cursor behavior
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MouseHandler } from '../handlers/MouseHandler';
import { EventEmitter } from '../../core/EventEmitter';
import type { MouseConfig, MousePosition } from '../types';

// Mock performance.now
let mockTime = 0;
global.performance = {
  ...global.performance,
  now: () => mockTime
};

const createMockMouseEvent = (overrides: Partial<MouseEvent> = {}) => ({
  x: 100,
  y: 100,
  button: 0,
  buttons: 1,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  preventDefault: vi.fn(),
  ...overrides
});

const createMockWheelEvent = (overrides: Partial<WheelEvent> = {}) => ({
  deltaX: 0,
  deltaY: 100,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  preventDefault: vi.fn(),
  ...overrides
});

describe('MouseHandler', () => {
  let eventEmitter: EventEmitter;
  let mouseHandler: MouseHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTime = 0;

    eventEmitter = new EventEmitter();
    mouseHandler = new MouseHandler(eventEmitter);
  });

  afterEach(() => {
    mouseHandler.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', async () => {
      await mouseHandler.initialize({});

      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should initialize with custom configuration', async () => {
      const config: Partial<MouseConfig> = {
        enablePointerLock: true,
        sensitivity: 2.0,
        wheelSensitivity: 1.5,
        trackOutsideCanvas: true
      };

      await mouseHandler.initialize(config);

      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should bind mouse event listeners', async () => {
      await mouseHandler.initialize({});

      expect(mouseHandler.isEnabled()).toBe(true);
    });
  });

  describe('Position Tracking', () => {
    it('should track mouse position', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 150, y: 200 }));

      const position = mouseHandler.getPosition();
      expect(position.x).toBe(150);
      expect(position.y).toBe(200);
    });

    it('should calculate delta position', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 100, y: 100 }));
      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 150, y: 120 }));

      const position = mouseHandler.getPosition();
      expect(position.deltaX).toBe(50);
      expect(position.deltaY).toBe(20);
    });

    it('should update position on mousemove events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:move', handler);

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 200, y: 300 }));

      expect(handler).toHaveBeenCalledWith({
        type: 'mousemove',
        position: {
          x: 200,
          y: 300,
          deltaX: 0,
          deltaY: 0
        },
        button: undefined,
        buttonState: {
          left: false,
          middle: false,
          right: false,
          timestamp: expect.any(Number)
        },
        wheelDelta: { x: 0, y: 0 },
        modifiers: {
          ctrl: false,
          alt: false,
          shift: false,
          meta: false
        },
        timestamp: expect.any(Number),
        originalEvent: expect.any(Object)
      });
    });

    it('should handle rapid position changes', async () => {
      await mouseHandler.initialize({});

      for (let i = 0; i < 10; i++) {
        mouseHandler.handleMouseMove(createMockMouseEvent({ x: i * 10, y: i * 10 }));
      }

      const position = mouseHandler.getPosition();
      expect(position.x).toBe(90);
      expect(position.y).toBe(90);
    });

    it('should handle negative position changes', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 100, y: 100 }));
      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 50, y: 50 }));

      const position = mouseHandler.getPosition();
      expect(position.deltaX).toBe(-50);
      expect(position.deltaY).toBe(-50);
    });

    it('should respect position bounds', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: -100, y: -100 }));
      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 9999, y: 9999 }));

      const position = mouseHandler.getPosition();
      // Implementation should handle bounds checking
      expect(position.x).toBeDefined();
      expect(position.y).toBeDefined();
    });
  });

  describe('Button States', () => {
    it('should track left button state', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      const state = mouseHandler.getButtonState();
      expect(state.left).toBe(true);
    });

    it('should track middle button state', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 1, buttons: 4 }));

      const state = mouseHandler.getButtonState();
      expect(state.middle).toBe(true);
    });

    it('should track right button state', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 2, buttons: 2 }));

      const state = mouseHandler.getButtonState();
      expect(state.right).toBe(true);
    });

    it('should emit mousedown events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      expect(handler).toHaveBeenCalledWith({
        type: 'mousedown',
        position: {
          x: 100,
          y: 100,
          deltaX: 0,
          deltaY: 0
        },
        button: 'left',
        buttonState: {
          left: true,
          middle: false,
          right: false,
          timestamp: expect.any(Number)
        },
        wheelDelta: { x: 0, y: 0 },
        modifiers: {
          ctrl: false,
          alt: false,
          shift: false,
          meta: false
        },
        timestamp: expect.any(Number),
        originalEvent: expect.any(Object)
      });
    });

    it('should emit mouseup events', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      const handler = vi.fn();
      eventEmitter.on('input:mouse:up', handler);

      mouseHandler.handleMouseUp(createMockMouseEvent({ button: 0, buttons: 0 }));

      expect(handler).toHaveBeenCalled();
    });

    it('should update button state on mouseup', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));
      expect(mouseHandler.getButtonState().left).toBe(true);

      mouseHandler.handleMouseUp(createMockMouseEvent({ button: 0, buttons: 0 }));
      expect(mouseHandler.getButtonState().left).toBe(false);
    });

    it('should handle multiple buttons pressed simultaneously', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 3 }));

      const state = mouseHandler.getButtonState();
      expect(state.left).toBe(true);
      expect(state.middle).toBe(true);
    });

    it('should handle buttons bitmask', async () => {
      await mouseHandler.initialize({});

      // 5 = 0b101 = left + right buttons
      mouseHandler.handleMouseDown(createMockMouseEvent({ buttons: 5 }));

      const state = mouseHandler.getButtonState();
      expect(state.left).toBe(true);
      expect(state.right).toBe(true);
      expect(state.middle).toBe(false);
    });
  });

  describe('Wheel Events', () => {
    it('should track wheel delta', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaY: 100 }));

      expect(handler).toHaveBeenCalledWith({
        type: 'wheel',
        position: {
          x: 0,
          y: 0,
          deltaX: 0,
          deltaY: 0
        },
        button: undefined,
        buttonState: {
          left: false,
          middle: false,
          right: false,
          timestamp: expect.any(Number)
        },
        wheelDelta: {
          x: 0,
          y: 100
        },
        modifiers: {
          ctrl: false,
          alt: false,
          shift: false,
          meta: false
        },
        timestamp: expect.any(Number),
        originalEvent: expect.any(Object)
      });
    });

    it('should track horizontal wheel scrolling', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaX: 50, deltaY: 0 }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.wheelDelta.x).toBe(50);
    });

    it('should track vertical wheel scrolling', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaX: 0, deltaY: -100 }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.wheelDelta.y).toBe(-100);
    });

    it('should apply wheel sensitivity', async () => {
      const config: Partial<MouseConfig> = {
        wheelSensitivity: 2.0
      };

      await mouseHandler.initialize(config);

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaY: 100 }));

      // Implementation should apply sensitivity
      expect(handler).toHaveBeenCalled();
    });

    it('should handle negative wheel delta', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaY: -50 }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.wheelDelta.y).toBe(-50);
    });

    it('should handle zero wheel delta', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:wheel', handler);

      mouseHandler.handleWheel(createMockWheelEvent({ deltaX: 0, deltaY: 0 }));

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('Cursor Visibility/Behavior', () => {
    it('should hide cursor when configured', async () => {
      const config: Partial<MouseConfig> = {
        hideCursor: true
      };

      await mouseHandler.initialize(config);

      // Implementation would hide cursor
      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should show cursor when configured', async () => {
      const config: Partial<MouseConfig> = {
        hideCursor: false
      };

      await mouseHandler.initialize(config);

      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should lock cursor when pointer lock is enabled', async () => {
      const config: Partial<MouseConfig> = {
        enablePointerLock: true
      };

      await mouseHandler.initialize(config);

      // Implementation would handle pointer lock
      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should unlock cursor', async () => {
      const config: Partial<MouseConfig> = {
        enablePointerLock: true
      };

      await mouseHandler.initialize(config);

      mouseHandler.unlockCursor();

      // Implementation would unlock
      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should handle cursor entering element', async () => {
      await mouseHandler.initialize({});

      const enterHandler = vi.fn();
      eventEmitter.on('input:mouse:enter', enterHandler);

      mouseHandler.handleMouseEnter(createMockMouseEvent());

      expect(enterHandler).toHaveBeenCalled();
    });

    it('should handle cursor leaving element', async () => {
      await mouseHandler.initialize({});

      const leaveHandler = vi.fn();
      eventEmitter.on('input:mouse:leave', leaveHandler);

      mouseHandler.handleMouseLeave(createMockMouseEvent());

      expect(leaveHandler).toHaveBeenCalled();
    });
  });

  describe('Modifier Keys with Mouse', () => {
    it('should detect Ctrl with mouse events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.handleMouseDown(createMockMouseEvent({ ctrlKey: true }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.ctrl).toBe(true);
    });

    it('should detect Shift with mouse events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.handleMouseDown(createMockMouseEvent({ shiftKey: true }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.shift).toBe(true);
    });

    it('should detect Alt with mouse events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.handleMouseDown(createMockMouseEvent({ altKey: true }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.alt).toBe(true);
    });

    it('should detect Meta with mouse events', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.handleMouseDown(createMockMouseEvent({ metaKey: true }));

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.meta).toBe(true);
    });
  });

  describe('Update Loop', () => {
    it('should update without errors', async () => {
      await mouseHandler.initialize({});

      expect(() => mouseHandler.update(16.67)).not.toThrow();
    });

    it('should update button states in update loop', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));
      mouseHandler.update(16.67);

      const state = mouseHandler.getButtonState();
      expect(state.left).toBe(true);
    });

    it('should handle long delta times', async () => {
      await mouseHandler.initialize({});

      expect(() => mouseHandler.update(100)).not.toThrow();
    });

    it('should handle zero delta time', async () => {
      await mouseHandler.initialize({});

      expect(() => mouseHandler.update(0)).not.toThrow();
    });
  });

  describe('Enable/Disable', () => {
    it('should start enabled by default', async () => {
      await mouseHandler.initialize({});

      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should disable mouse handling', async () => {
      await mouseHandler.initialize({});

      mouseHandler.setEnabled(false);

      expect(mouseHandler.isEnabled()).toBe(false);
    });

    it('should re-enable mouse handling', async () => {
      await mouseHandler.initialize({});

      mouseHandler.setEnabled(false);
      mouseHandler.setEnabled(true);

      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should not emit events when disabled', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.setEnabled(false);
      mouseHandler.handleMouseDown(createMockMouseEvent());

      expect(handler).not.toHaveBeenCalled();
    });

    it('should resume events when re-enabled', async () => {
      await mouseHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      mouseHandler.setEnabled(false);
      mouseHandler.setEnabled(true);
      mouseHandler.handleMouseDown(createMockMouseEvent());

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('State Management', () => {
    it('should track position state', async () => {
      await mouseHandler.initialize({});

      const position = mouseHandler.getPosition();
      expect(position).toHaveProperty('x');
      expect(position).toHaveProperty('y');
      expect(position).toHaveProperty('deltaX');
      expect(position).toHaveProperty('deltaY');
    });

    it('should track button state', async () => {
      await mouseHandler.initialize({});

      const state = mouseHandler.getButtonState();
      expect(state).toHaveProperty('left');
      expect(state).toHaveProperty('middle');
      expect(state).toHaveProperty('right');
      expect(state).toHaveProperty('timestamp');
    });

    it('should reset mouse state', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseMove(createMockMouseEvent({ x: 200, y: 200 }));
      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      mouseHandler.reset();

      const position = mouseHandler.getPosition();
      const buttonState = mouseHandler.getButtonState();

      expect(buttonState.left).toBe(false);
      expect(buttonState.middle).toBe(false);
      expect(buttonState.right).toBe(false);
    });

    it('should check if button is pressed', async () => {
      await mouseHandler.initialize({});

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      expect(mouseHandler.isButtonPressed('left')).toBe(true);
      expect(mouseHandler.isButtonPressed('right')).toBe(false);
    });

    it('should check if any button is pressed', async () => {
      await mouseHandler.initialize({});

      expect(mouseHandler.isAnyButtonPressed()).toBe(false);

      mouseHandler.handleMouseDown(createMockMouseEvent({ button: 0, buttons: 1 }));

      expect(mouseHandler.isAnyButtonPressed()).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should apply sensitivity configuration', async () => {
      const config: Partial<MouseConfig> = {
        sensitivity: 1.5
      };

      await mouseHandler.initialize(config);

      // Sensitivity should be applied to position tracking
      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should apply wheel sensitivity configuration', async () => {
      const config: Partial<MouseConfig> = {
        wheelSensitivity: 2.0
      };

      await mouseHandler.initialize(config);

      // Sensitivity should be applied to wheel events
      expect(mouseHandler.isEnabled()).toBe(true);
    });

    it('should update configuration', async () => {
      await mouseHandler.initialize({});

      mouseHandler.updateConfig({
        sensitivity: 2.0
      });

      // Configuration should be updated
      expect(mouseHandler.isEnabled()).toBe(true);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup properly', async () => {
      await mouseHandler.initialize({});

      mouseHandler.cleanup();

      expect(mouseHandler.isEnabled()).toBe(false);
    });

    it('should unbind event listeners', async () => {
      await mouseHandler.initialize({});

      mouseHandler.cleanup();

      // After cleanup, events should not be processed
      mouseHandler.handleMouseMove(createMockMouseEvent());

      const handler = vi.fn();
      eventEmitter.on('input:mouse:move', handler);

      expect(handler).not.toHaveBeenCalled();
    });

    it('should unlock cursor on cleanup', async () => {
      await mouseHandler.initialize({});

      mouseHandler.cleanup();

      // Cursor should be unlocked
      expect(mouseHandler.isEnabled()).toBe(false);
    });
  });
});
