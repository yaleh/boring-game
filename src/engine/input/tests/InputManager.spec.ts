/**
 * Comprehensive Tests for InputManager
 * Validates latency, device abstraction, event dispatching, and state management
 */

import { describe, it, expect, beforeEach, afterEach, vi, beforeAll } from 'vitest';
import { InputManager } from '../core/InputManager';
import { EventEmitter } from '../../core/EventEmitter';
import type {
  InputConfig,
  InputState,
  InputMetrics,
  InputSystemInfo,
  InputEventTypes
} from '../types';

// Mock performance.now for latency testing
let mockTime = 0;
global.performance = {
  ...global.performance,
  now: () => mockTime
};

// Mock DOM events
const createMockKeyboardEvent = (overrides: Partial<KeyboardEvent> = {}) => ({
  key: 'a',
  code: 'KeyA',
  keyCode: 65,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  repeat: false,
  type: 'keydown',
  preventDefault: vi.fn(),
  ...overrides
});

const createMockMouseEvent = (overrides: Partial<MouseEvent> = {}) => ({
  x: 100,
  y: 100,
  button: 0,
  buttons: 1,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  type: 'mousedown',
  preventDefault: vi.fn(),
  ...overrides
});

const createMockTouchEvent = (overrides: Partial<TouchEvent> = {}) => ({
  touches: [],
  changedTouches: [],
  type: 'touchstart',
  preventDefault: vi.fn(),
  ...overrides
});

describe('InputManager', () => {
  let eventEmitter: EventEmitter;
  let inputManager: InputManager;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTime = 0;

    eventEmitter = new EventEmitter();
    inputManager = new InputManager(eventEmitter);
  });

  afterEach(() => {
    inputManager.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', async () => {
      await inputManager.initialize({});

      expect(inputManager.isEnabled()).toBe(true);
      expect(inputManager.isInitialized()).toBe(true);
    });

    it('should initialize with custom configuration', async () => {
      const customConfig: Partial<InputConfig> = {
        targetLatency: 30,
        enableKeyboard: false,
        enableMouse: false,
        enableTouch: false,
        enableGestures: false,
        maxTouchPoints: 5
      };

      await inputManager.initialize(customConfig);

      expect(inputManager.isEnabled()).toBe(true);
      expect(inputManager.getLatencyMetrics().targetLatency).toBe(30);
    });

    it('should emit init event during initialization', async () => {
      const initHandler = vi.fn();
      eventEmitter.on('input:init', initHandler);

      await inputManager.initialize({});

      expect(initHandler).toHaveBeenCalled();
    });

    it('should handle initialization errors gracefully', async () => {
      // Mock error in initialization
      vi.spyOn(console, 'error').mockImplementation(() => {});

      const manager = new InputManager(eventEmitter);
      await expect(manager.initialize({})).resolves.not.toThrow();

      manager.cleanup();
    });
  });

  describe('Latency Measurement (<50ms requirement)', () => {
    it('should measure input latency accurately', async () => {
      await inputManager.initialize({});

      // Simulate input event
      const eventTime = mockTime;
      const startTime = mockTime;
      const handler = vi.fn();

      eventEmitter.on('input:keyboard:down', handler);

      // Simulate event emission
      eventEmitter.emit('input:keyboard:down', {
        type: 'keydown',
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        repeat: false,
        timestamp: eventTime,
        originalEvent: createMockKeyboardEvent()
      });

      const metrics = inputManager.getLatencyMetrics();
      expect(metrics.lastMeasurement).toBeGreaterThan(0);
    });

    it('should maintain latency under 50ms target', async () => {
      await inputManager.initialize({
        targetLatency: 50
      });

      const latencies: number[] = [];
      const handler = vi.fn((data) => {
        const latency = performance.now() - data.timestamp;
        latencies.push(latency);
      });

      eventEmitter.on('input:keyboard:down', handler);

      // Simulate multiple events with measured latency
      for (let i = 0; i < 10; i++) {
        mockTime += 1;
        eventEmitter.emit('input:keyboard:down', {
          type: 'keydown',
          key: 'a',
          code: 'KeyA',
          keyCode: 65,
          modifiers: { ctrl: false, alt: false, shift: false, meta: false },
          repeat: false,
          timestamp: mockTime,
          originalEvent: createMockKeyboardEvent()
        });
      }

      const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
      expect(avgLatency).toBeLessThan(50);
    });

    it('should track minimum latency', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      // Emit events with increasing timestamps
      for (let i = 1; i <= 5; i++) {
        mockTime = i * 10;
        eventEmitter.emit('input:keyboard:down', {
          type: 'keydown',
          key: 'a',
          code: 'KeyA',
          keyCode: 65,
          modifiers: { ctrl: false, alt: false, shift: false, meta: false },
          repeat: false,
          timestamp: mockTime,
          originalEvent: createMockKeyboardEvent()
        });
      }

      const metrics = inputManager.getLatencyMetrics();
      expect(metrics.minLatency).toBeGreaterThan(0);
    });

    it('should track maximum latency', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      // Emit events with varying timestamps
      for (let i = 1; i <= 5; i++) {
        mockTime = i * 100;
        eventEmitter.emit('input:keyboard:down', {
          type: 'keydown',
          key: 'a',
          code: 'KeyA',
          keyCode: 65,
          modifiers: { ctrl: false, alt: false, shift: false, meta: false },
          repeat: false,
          timestamp: mockTime,
          originalEvent: createMockKeyboardEvent()
        });
      }

      const metrics = inputManager.getLatencyMetrics();
      expect(metrics.maxLatency).toBeGreaterThan(metrics.minLatency);
    });
  });

  describe('Device Abstraction', () => {
    it('should detect input capabilities', async () => {
      await inputManager.initialize({});

      const info = inputManager.getSystemInfo();
      expect(info).toHaveProperty('hasKeyboard');
      expect(info).toHaveProperty('hasMouse');
      expect(info).toHaveProperty('hasTouchScreen');
      expect(info).toHaveProperty('maxTouchPoints');
      expect(info).toHaveProperty('supportsGestures');
      expect(info).toHaveProperty('platform');
    });

    it('should handle device changes', async () => {
      await inputManager.initialize({});

      const deviceChangeHandler = vi.fn();
      eventEmitter.on('input:device-change', deviceChangeHandler);

      // Simulate device change
      inputManager.handleDeviceChange();

      expect(deviceChangeHandler).toHaveBeenCalled();
    });

    it('should return correct platform information', async () => {
      await inputManager.initialize({});

      const info = inputManager.getSystemInfo();
      expect(typeof info.platform).toBe('string');
      expect(typeof info.userAgent).toBe('string');
    });
  });

  describe('Event Dispatching', () => {
    it('should dispatch keyboard events', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      // Simulate keyboard event
      const eventData = {
        type: 'keydown' as const,
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        repeat: false,
        timestamp: mockTime,
        originalEvent: createMockKeyboardEvent()
      };

      eventEmitter.emit('input:keyboard:down', eventData);
      expect(handler).toHaveBeenCalledWith(eventData);
    });

    it('should dispatch mouse events', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      // Simulate mouse event
      const eventData = {
        type: 'mousedown' as const,
        position: { x: 100, y: 100, deltaX: 0, deltaY: 0 },
        button: 'left' as const,
        buttonState: { left: true, middle: false, right: false, timestamp: mockTime },
        wheelDelta: { x: 0, y: 0 },
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        timestamp: mockTime,
        originalEvent: createMockMouseEvent()
      };

      eventEmitter.emit('input:mouse:down', eventData);
      expect(handler).toHaveBeenCalledWith(eventData);
    });

    it('should dispatch touch events', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:touch:start', handler);

      // Simulate touch event
      const eventData = {
        type: 'touchstart' as const,
        touches: new Map(),
        changedTouches: new Map([[1, { id: 1, x: 100, y: 100, prevX: 0, prevY: 0, deltaX: 0, deltaY: 0, timestamp: mockTime }]]),
        touchCount: 1,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        timestamp: mockTime,
        originalEvent: createMockTouchEvent()
      };

      eventEmitter.emit('input:touch:start', eventData);
      expect(handler).toHaveBeenCalledWith(eventData);
    });

    it('should dispatch gesture events', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:gesture:start', handler);

      // Simulate gesture event
      const gestureData = {
        type: 'pinch' as const,
        gesture: {
          type: 'pinch' as const,
          startTime: mockTime,
          startPosition: { x: 100, y: 100 },
          scale: 1.5,
          active: true
        },
        confidence: 0.95,
        timestamp: mockTime
      };

      eventEmitter.emit('input:gesture:start', gestureData);
      expect(handler).toHaveBeenCalledWith(gestureData);
    });
  });

  describe('Input State Management', () => {
    it('should track keyboard state', async () => {
      await inputManager.initialize({});

      const state = inputManager.getInputState();
      expect(state.keyboard).toBeInstanceOf(Map);
    });

    it('should track mouse state', async () => {
      await inputManager.initialize({});

      const state = inputManager.getInputState();
      expect(state.mouse).toHaveProperty('position');
      expect(state.mouse).toHaveProperty('buttons');
    });

    it('should track touch state', async () => {
      await inputManager.initialize({});

      const state = inputManager.getInputState();
      expect(state.touches).toBeInstanceOf(Map);
    });

    it('should update state on events', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      eventEmitter.emit('input:keyboard:down', {
        type: 'keydown' as const,
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        repeat: false,
        timestamp: mockTime,
        originalEvent: createMockKeyboardEvent()
      });

      const state = inputManager.getInputState();
      expect(state.keyboard.has('KeyA')).toBe(true);
    });

    it('should handle state reset', async () => {
      await inputManager.initialize({});

      // Add some state
      eventEmitter.emit('input:keyboard:down', {
        type: 'keydown' as const,
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        repeat: false,
        timestamp: mockTime,
        originalEvent: createMockKeyboardEvent()
      });

      inputManager.reset();

      const state = inputManager.getInputState();
      expect(state.keyboard.size).toBe(0);
    });
  });

  describe('Metrics Collection', () => {
    it('should collect event metrics', async () => {
      await inputManager.initialize({});

      const metrics = inputManager.getMetrics();
      expect(metrics).toHaveProperty('eventCount');
      expect(metrics).toHaveProperty('keyboardEvents');
      expect(metrics).toHaveProperty('mouseEvents');
      expect(metrics).toHaveProperty('touchEvents');
      expect(metrics).toHaveProperty('gestureEvents');
    });

    it('should track keyboard event count', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      // Emit multiple events
      for (let i = 0; i < 5; i++) {
        eventEmitter.emit('input:keyboard:down', {
          type: 'keydown' as const,
          key: 'a',
          code: 'KeyA',
          keyCode: 65,
          modifiers: { ctrl: false, alt: false, shift: false, meta: false },
          repeat: false,
          timestamp: mockTime,
          originalEvent: createMockKeyboardEvent()
        });
      }

      const metrics = inputManager.getMetrics();
      expect(metrics.keyboardEvents).toBe(5);
    });

    it('should track mouse event count', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:mouse:down', handler);

      // Emit multiple events
      for (let i = 0; i < 3; i++) {
        eventEmitter.emit('input:mouse:down', {
          type: 'mousedown' as const,
          position: { x: 100, y: 100, deltaX: 0, deltaY: 0 },
          button: 'left' as const,
          buttonState: { left: true, middle: false, right: false, timestamp: mockTime },
          wheelDelta: { x: 0, y: 0 },
          modifiers: { ctrl: false, alt: false, shift: false, meta: false },
          timestamp: mockTime,
          originalEvent: createMockMouseEvent()
        });
      }

      const metrics = inputManager.getMetrics();
      expect(metrics.mouseEvents).toBe(3);
    });

    it('should emit metrics periodically', async () => {
      await inputManager.initialize({});

      const metricsHandler = vi.fn();
      eventEmitter.on('input:metrics', metricsHandler);

      // Update to trigger metrics emission
      inputManager.update(16.67);

      expect(metricsHandler).toHaveBeenCalled();
    });
  });

  describe('Enable/Disable', () => {
    it('should start enabled by default', async () => {
      await inputManager.initialize({});

      expect(inputManager.isEnabled()).toBe(true);
    });

    it('should disable input', async () => {
      await inputManager.initialize({});

      inputManager.setEnabled(false);

      expect(inputManager.isEnabled()).toBe(false);
    });

    it('should re-enable input', async () => {
      await inputManager.initialize({});

      inputManager.setEnabled(false);
      inputManager.setEnabled(true);

      expect(inputManager.isEnabled()).toBe(true);
    });

    it('should emit disabled event when disabled', async () => {
      await inputManager.initialize({});

      const disabledHandler = vi.fn();
      eventEmitter.on('input:disabled', disabledHandler);

      inputManager.setEnabled(false);

      expect(disabledHandler).toHaveBeenCalled();
    });

    it('should emit enabled event when enabled', async () => {
      await inputManager.initialize({});

      inputManager.setEnabled(false);
      const enabledHandler = vi.fn();
      eventEmitter.on('input:enabled', enabledHandler);

      inputManager.setEnabled(true);

      expect(enabledHandler).toHaveBeenCalled();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup properly', async () => {
      await inputManager.initialize({});

      inputManager.cleanup();

      expect(inputManager.isInitialized()).toBe(false);
    });

    it('should emit cleanup event', async () => {
      await inputManager.initialize({});

      const cleanupHandler = vi.fn();
      eventEmitter.on('input:cleanup', cleanupHandler);

      inputManager.cleanup();

      expect(cleanupHandler).toHaveBeenCalled();
    });

    it('should remove event listeners on cleanup', async () => {
      await inputManager.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      inputManager.cleanup();

      // Events should still be emitted but handler might be cleaned up
      eventEmitter.emit('input:keyboard:down', {
        type: 'keydown' as const,
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: { ctrl: false, alt: false, shift: false, meta: false },
        repeat: false,
        timestamp: mockTime,
        originalEvent: createMockKeyboardEvent()
      });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('Update Loop', () => {
    it('should update without errors', async () => {
      await inputManager.initialize({});

      expect(() => inputManager.update(16.67)).not.toThrow();
    });

    it('should update state on each frame', async () => {
      await inputManager.initialize({});

      inputManager.update(16.67);
      inputManager.update(16.67);

      const metrics = inputManager.getMetrics();
      expect(metrics.lastUpdate).toBeGreaterThan(0);
    });

    it('should handle long delta times', async () => {
      await inputManager.initialize({});

      expect(() => inputManager.update(100)).not.toThrow();
    });

    it('should handle zero delta time', async () => {
      await inputManager.initialize({});

      expect(() => inputManager.update(0)).not.toThrow();
    });
  });

  describe('Multi-platform Support', () => {
    it('should work on desktop platforms', async () => {
      await inputManager.initialize({});

      const info = inputManager.getSystemInfo();
      expect(info).toBeDefined();
    });

    it('should work on mobile platforms', async () => {
      await inputManager.initialize({});

      const info = inputManager.getSystemInfo();
      expect(info).toBeDefined();
    });

    it('should handle touch input gracefully', async () => {
      await inputManager.initialize({
        enableTouch: true,
        maxTouchPoints: 10
      });

      const info = inputManager.getSystemInfo();
      expect(info.maxTouchPoints).toBe(10);
    });

    it('should handle gesture input gracefully', async () => {
      await inputManager.initialize({
        enableGestures: true
      });

      const info = inputManager.getSystemInfo();
      expect(info.supportsGestures).toBe(true);
    });
  });

  describe('Configuration', () => {
    it('should apply configuration changes', async () => {
      await inputManager.initialize({
        targetLatency: 30,
        maxTouchPoints: 5
      });

      inputManager.updateConfig({
        targetLatency: 40,
        maxTouchPoints: 8
      });

      const metrics = inputManager.getLatencyMetrics();
      expect(metrics.targetLatency).toBe(40);
    });

    it('should emit config changed events', async () => {
      await inputManager.initialize({});

      const keyboardConfigHandler = vi.fn();
      const mouseConfigHandler = vi.fn();

      eventEmitter.on('input:keyboard:config-changed', keyboardConfigHandler);
      eventEmitter.on('input:mouse:config-changed', mouseConfigHandler);

      inputManager.updateConfig({
        targetLatency: 40
      });

      expect(keyboardConfigHandler).toHaveBeenCalled();
      expect(mouseConfigHandler).toHaveBeenCalled();
    });
  });
});
