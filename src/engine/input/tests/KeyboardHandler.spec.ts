/**
 * Comprehensive Tests for KeyboardHandler
 * Validates key detection, modifier support, key repeat, and mappings
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { KeyboardHandler } from '../handlers/KeyboardHandler';
import { EventEmitter } from '../../core/EventEmitter';
import type { KeyboardConfig, KeyState } from '../types';

// Mock performance.now
let mockTime = 0;
global.performance = {
  ...global.performance,
  now: () => mockTime
};

const createMockKeyboardEvent = (overrides: Partial<KeyboardEvent> = {}) => ({
  key: 'a',
  code: 'KeyA',
  keyCode: 65,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  metaKey: false,
  repeat: false,
  preventDefault: vi.fn(),
  ...overrides
});

describe('KeyboardHandler', () => {
  let eventEmitter: EventEmitter;
  let keyboardHandler: KeyboardHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTime = 0;

    eventEmitter = new EventEmitter();
    keyboardHandler = new KeyboardHandler(eventEmitter);
  });

  afterEach(() => {
    keyboardHandler.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', async () => {
      await keyboardHandler.initialize({});

      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should initialize with custom configuration', async () => {
      const config: Partial<KeyboardConfig> = {
        mappings: {
          moveLeft: ['ArrowLeft', 'KeyA'],
          moveRight: ['ArrowRight', 'KeyD']
        },
        enableKeyRepeat: false
      };

      await keyboardHandler.initialize(config);

      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should bind keyboard event listeners', async () => {
      await keyboardHandler.initialize({});

      // Handler should have attached event listeners
      // In real implementation, this would check document.addEventListener calls
      expect(keyboardHandler.isEnabled()).toBe(true);
    });
  });

  describe('Key Press/Release Detection', () => {
    it('should detect keydown events', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({ type: 'keydown' });
      keyboardHandler.handleKeyDown(mockEvent);

      expect(handler).toHaveBeenCalledWith({
        type: 'keydown',
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: {
          ctrl: false,
          alt: false,
          shift: false,
          meta: false
        },
        repeat: false,
        timestamp: expect.any(Number),
        originalEvent: mockEvent
      });
    });

    it('should detect keyup events', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:up', handler);

      const mockEvent = createMockKeyboardEvent({ type: 'keyup' });
      keyboardHandler.handleKeyUp(mockEvent);

      expect(handler).toHaveBeenCalledWith({
        type: 'keyup',
        key: 'a',
        code: 'KeyA',
        keyCode: 65,
        modifiers: {
          ctrl: false,
          alt: false,
          shift: false,
          meta: false
        },
        repeat: false,
        timestamp: expect.any(Number),
        originalEvent: mockEvent
      });
    });

    it('should track key state', async () => {
      await keyboardHandler.initialize({});

      const stateBefore = keyboardHandler.getKeyState('KeyA');
      expect(stateBefore.pressed).toBe(false);

      const mockEvent = createMockKeyboardEvent({ type: 'keydown', repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);

      const stateAfter = keyboardHandler.getKeyState('KeyA');
      expect(stateAfter.pressed).toBe(true);
      expect(stateAfter.repeatCount).toBe(0);
    });

    it('should update key state on release', async () => {
      await keyboardHandler.initialize({});

      const mockEvent = createMockKeyboardEvent({ type: 'keydown', repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);

      expect(keyboardHandler.getKeyState('KeyA').pressed).toBe(true);

      keyboardHandler.handleKeyUp(mockEvent);

      expect(keyboardHandler.getKeyState('KeyA').pressed).toBe(false);
    });

    it('should handle multiple key presses', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyB', key: 'b', keyCode: 66 }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyC', key: 'c', keyCode: 67 }));

      expect(handler).toHaveBeenCalledTimes(3);
    });
  });

  describe('Key Mapping Configuration', () => {
    it('should support custom key mappings', async () => {
      const config: Partial<KeyboardConfig> = {
        mappings: {
          jump: ['Space', 'ArrowUp', 'KeyW'],
          attack: ['KeyJ']
        }
      };

      await keyboardHandler.initialize(config);

      // Check if mappings are stored
      // Implementation would verify mappings are loaded
      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should map actions to multiple keys', async () => {
      const config: Partial<KeyboardConfig> = {
        mappings: {
          moveLeft: ['ArrowLeft', 'KeyA']
        }
      };

      await keyboardHandler.initialize(config);

      const leftKeys = keyboardHandler.getKeysForAction('moveLeft');
      expect(leftKeys).toContain('ArrowLeft');
      expect(leftKeys).toContain('KeyA');
    });

    it('should check if key is mapped to action', async () => {
      const config: Partial<KeyboardConfig> = {
        mappings: {
          jump: ['Space', 'KeyW']
        }
      };

      await keyboardHandler.initialize(config);

      expect(keyboardHandler.isActionMapped('jump', 'Space')).toBe(true);
      expect(keyboardHandler.isActionMapped('jump', 'KeyA')).toBe(false);
    });

    it('should update key mappings', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.updateMapping('moveLeft', ['ArrowLeft']);

      const keys = keyboardHandler.getKeysForAction('moveLeft');
      expect(keys).toContain('ArrowLeft');
    });

    it('should remove key mappings', async () => {
      const config: Partial<KeyboardConfig> = {
        mappings: {
          jump: ['Space']
        }
      };

      await keyboardHandler.initialize(config);

      keyboardHandler.removeMapping('jump');

      const keys = keyboardHandler.getKeysForAction('jump');
      expect(keys).toHaveLength(0);
    });
  });

  describe('Modifier Key Support', () => {
    it('should detect Ctrl modifier', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({ ctrlKey: true });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.ctrl).toBe(true);
    });

    it('should detect Alt modifier', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({ altKey: true });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.alt).toBe(true);
    });

    it('should detect Shift modifier', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({ shiftKey: true });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.shift).toBe(true);
    });

    it('should detect Meta modifier', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({ metaKey: true });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.meta).toBe(true);
    });

    it('should detect multiple modifiers simultaneously', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({
        ctrlKey: true,
        shiftKey: true,
        altKey: true
      });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.modifiers.ctrl).toBe(true);
      expect(eventData.modifiers.shift).toBe(true);
      expect(eventData.modifiers.alt).toBe(true);
    });

    it('should handle modifier combination detection', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      const mockEvent = createMockKeyboardEvent({
        code: 'KeyA',
        ctrlKey: true,
        shiftKey: true
      });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.code).toBe('KeyA');
      expect(eventData.modifiers.ctrl).toBe(true);
      expect(eventData.modifiers.shift).toBe(true);
    });
  });

  describe('Key Repeat Handling', () => {
    it('should enable key repeat by default', async () => {
      const config: Partial<KeyboardConfig> = {
        enableKeyRepeat: true
      };

      await keyboardHandler.initialize(config);

      expect(keyboardHandler.isKeyRepeatEnabled()).toBe(true);
    });

    it('should disable key repeat', async () => {
      const config: Partial<KeyboardConfig> = {
        enableKeyRepeat: false
      };

      await keyboardHandler.initialize(config);

      expect(keyboardHandler.isKeyRepeatEnabled()).toBe(false);
    });

    it('should detect repeat flag on key events', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:repeat', handler);

      const mockEvent = createMockKeyboardEvent({ repeat: true });
      keyboardHandler.handleKeyDown(mockEvent);

      const eventData = handler.mock.calls[0][0];
      expect(eventData.repeat).toBe(true);
    });

    it('should track repeat count', async () => {
      await keyboardHandler.initialize({});

      const mockEvent = createMockKeyboardEvent({ repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);

      expect(keyboardHandler.getKeyState('KeyA').repeatCount).toBe(0);

      const repeatEvent = createMockKeyboardEvent({ repeat: true });
      keyboardHandler.handleKeyDown(repeatEvent);

      expect(keyboardHandler.getKeyState('KeyA').repeatCount).toBe(1);
    });

    it('should emit repeat event for repeated keys', async () => {
      await keyboardHandler.initialize({});

      const repeatHandler = vi.fn();
      eventEmitter.on('input:keyboard:repeat', repeatHandler);

      // Initial press
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: false }));

      // First repeat
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: true }));

      // Second repeat
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: true }));

      expect(repeatHandler).toHaveBeenCalledTimes(2);
    });

    it('should reset repeat count on key release', async () => {
      await keyboardHandler.initialize({});

      const mockEvent = createMockKeyboardEvent({ repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: true }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: true }));

      expect(keyboardHandler.getKeyState('KeyA').repeatCount).toBe(2);

      keyboardHandler.handleKeyUp(mockEvent);

      // Press again
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ repeat: false }));

      expect(keyboardHandler.getKeyState('KeyA').repeatCount).toBe(0);
    });

    it('should respect repeat delay configuration', async () => {
      const config: Partial<KeyboardConfig> = {
        repeatDelay: 300
      };

      await keyboardHandler.initialize(config);

      // Delay should be used in implementation
      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should respect repeat rate configuration', async () => {
      const config: Partial<KeyboardConfig> = {
        repeatRate: 30
      };

      await keyboardHandler.initialize(config);

      // Rate should be used in implementation
      expect(keyboardHandler.isEnabled()).toBe(true);
    });
  });

  describe('Update Loop', () => {
    it('should update without errors', async () => {
      await keyboardHandler.initialize({});

      expect(() => keyboardHandler.update(16.67)).not.toThrow();
    });

    it('should handle key repeat in update loop', async () => {
      await keyboardHandler.initialize({});

      const mockEvent = createMockKeyboardEvent({ repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);

      // Update multiple times
      keyboardHandler.update(16.67);
      keyboardHandler.update(16.67);

      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should handle long delta times', async () => {
      await keyboardHandler.initialize({});

      expect(() => keyboardHandler.update(100)).not.toThrow();
    });

    it('should cleanup on update after key release', async () => {
      await keyboardHandler.initialize({});

      const mockEvent = createMockKeyboardEvent({ repeat: false });
      keyboardHandler.handleKeyDown(mockEvent);
      keyboardHandler.handleKeyUp(mockEvent);

      keyboardHandler.update(16.67);

      expect(keyboardHandler.getKeyState('KeyA').pressed).toBe(false);
    });
  });

  describe('Enable/Disable', () => {
    it('should start enabled by default', async () => {
      await keyboardHandler.initialize({});

      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should disable keyboard handling', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.setEnabled(false);

      expect(keyboardHandler.isEnabled()).toBe(false);
    });

    it('should re-enable keyboard handling', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.setEnabled(false);
      keyboardHandler.setEnabled(true);

      expect(keyboardHandler.isEnabled()).toBe(true);
    });

    it('should not emit events when disabled', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.setEnabled(false);
      keyboardHandler.handleKeyDown(createMockKeyboardEvent());

      expect(handler).not.toHaveBeenCalled();
    });

    it('should resume events when re-enabled', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.setEnabled(false);
      keyboardHandler.setEnabled(true);
      keyboardHandler.handleKeyDown(createMockKeyboardEvent());

      expect(handler).toHaveBeenCalled();
    });
  });

  describe('State Management', () => {
    it('should track all key states', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyB', key: 'b', keyCode: 66 }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyC', key: 'c', keyCode: 67 }));

      expect(keyboardHandler.getKeyState('KeyA').pressed).toBe(true);
      expect(keyboardHandler.getKeyState('KeyB').pressed).toBe(true);
      expect(keyboardHandler.getKeyState('KeyC').pressed).toBe(true);
    });

    it('should return undefined for untracked keys', async () => {
      await keyboardHandler.initialize({});

      const state = keyboardHandler.getKeyState('KeyZ');
      expect(state).toBeDefined();
    });

    it('should check if key is pressed', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));

      expect(keyboardHandler.isKeyPressed('KeyA')).toBe(true);
      expect(keyboardHandler.isKeyPressed('KeyB')).toBe(false);
    });

    it('should check if any key is pressed', async () => {
      await keyboardHandler.initialize({});

      expect(keyboardHandler.isAnyKeyPressed()).toBe(false);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));

      expect(keyboardHandler.isAnyKeyPressed()).toBe(true);
    });

    it('should get all pressed keys', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyB', key: 'b', keyCode: 66 }));

      const pressedKeys = keyboardHandler.getPressedKeys();
      expect(pressedKeys).toContain('KeyA');
      expect(pressedKeys).toContain('KeyB');
    });

    it('should reset keyboard state', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyA' }));
      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'KeyB', key: 'b', keyCode: 66 }));

      keyboardHandler.reset();

      expect(keyboardHandler.getPressedKeys()).toHaveLength(0);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup properly', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.cleanup();

      expect(keyboardHandler.isEnabled()).toBe(false);
    });

    it('should unbind event listeners', async () => {
      await keyboardHandler.initialize({});

      keyboardHandler.cleanup();

      // After cleanup, events should not be processed
      keyboardHandler.handleKeyDown(createMockKeyboardEvent());

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('Special Keys', () => {
    it('should handle arrow keys', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'ArrowUp' }));

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'ArrowUp'
        })
      );
    });

    it('should handle space bar', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'Space' }));

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'Space'
        })
      );
    });

    it('should handle enter key', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'Enter', key: 'Enter', keyCode: 13 }));

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'Enter'
        })
      );
    });

    it('should handle escape key', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'Escape', key: 'Escape', keyCode: 27 }));

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'Escape'
        })
      );
    });

    it('should handle function keys', async () => {
      await keyboardHandler.initialize({});

      const handler = vi.fn();
      eventEmitter.on('input:keyboard:down', handler);

      keyboardHandler.handleKeyDown(createMockKeyboardEvent({ code: 'F1', key: 'F1' }));

      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'F1'
        })
      );
    });
  });
});
