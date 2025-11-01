/**
 * KeyboardHandler - Comprehensive keyboard input management
 * Handles key press/release, modifiers, key repeat, and mappings
 */

import type { EventEmitter } from '../../core/EventEmitter';
import type {
  KeyboardConfig,
  KeyState,
  KeyboardEventData,
  KeyModifiers,
  InputHandler
} from '../types';
import { DEFAULT_KEYBOARD_CONFIG } from '../types';

export class KeyboardHandler implements InputHandler {
  private eventEmitter: EventEmitter;
  private config: KeyboardConfig;
  private initialized: boolean = false;
  private enabled: boolean = true;

  // Key state tracking
  private keyStates: Map<string, KeyState> = new Map();

  // Event listeners
  private keyDownListener: (event: KeyboardEvent) => void;
  private keyUpListener: (event: KeyboardEvent) => void;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
    this.config = { ...DEFAULT_KEYBOARD_CONFIG };

    // Bind event handlers
    this.keyDownListener = this.handleKeyDown.bind(this);
    this.keyUpListener = this.handleKeyUp.bind(this);
  }

  async initialize(overrideConfig: Partial<KeyboardConfig> = {}): Promise<void> {
    if (this.initialized) {
      console.warn('KeyboardHandler already initialized');
      return;
    }

    // Merge configuration
    this.config = { ...DEFAULT_KEYBOARD_CONFIG, ...overrideConfig };

    // Add event listeners
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this.keyDownListener, { passive: false });
      document.addEventListener('keyup', this.keyUpListener, { passive: false });
    }

    // Mark as initialized
    this.initialized = true;
    this.enabled = true;

    console.log('KeyboardHandler initialized');
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  isEnabled(): boolean {
    return this.enabled && this.initialized;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  update(deltaTime: number): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Handle key repeat timing
    if (this.config.enableKeyRepeat) {
      this.handleKeyRepeat(deltaTime);
    }
  }

  cleanup(): void {
    if (!this.initialized) {
      return;
    }

    // Remove event listeners
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.keyDownListener);
      document.removeEventListener('keyup', this.keyUpListener);
    }

    // Clear state
    this.keyStates.clear();

    this.initialized = false;
    this.enabled = false;
  }

  // ========================================================================
  // Event Handlers
  // ========================================================================

  handleKeyDown(event: KeyboardEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent default if configured
    if (this.config.blockDefaults) {
      event.preventDefault();
    }

    // Create event data
    const eventData = this.createKeyboardEventData('keydown', event);

    // Get input manager reference and dispatch
    // This would typically be injected or accessed through a manager
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchKeyboardEvent(eventData);
    }

    // Update repeat count
    const keyState = this.keyStates.get(event.code) || {
      pressed: false,
      timestamp: performance.now(),
      repeatCount: 0
    };

    if (keyState.pressed && event.repeat) {
      keyState.repeatCount++;
      this.eventEmitter.emit('input:keyboard:repeat', eventData);
    } else if (!keyState.pressed) {
      keyState.pressed = true;
      keyState.repeatCount = 0;
    }

    keyState.timestamp = eventData.timestamp;
    this.keyStates.set(event.code, keyState);
  }

  handleKeyUp(event: KeyboardEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent default if configured
    if (this.config.blockDefaults) {
      event.preventDefault();
    }

    // Create event data
    const eventData = this.createKeyboardEventData('keyup', event);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchKeyboardEvent(eventData);
    }

    // Update state
    const keyState = this.keyStates.get(event.code) || {
      pressed: false,
      timestamp: performance.now(),
      repeatCount: 0
    };

    keyState.pressed = false;
    keyState.repeatCount = 0;
    keyState.timestamp = eventData.timestamp;
    this.keyStates.set(event.code, keyState);
  }

  private createKeyboardEventData(
    type: 'keydown' | 'keyup',
    event: KeyboardEvent
  ): KeyboardEventData {
    return {
      type,
      key: event.key,
      code: event.code,
      keyCode: event.keyCode || 0,
      modifiers: this.getModifiers(event),
      repeat: event.repeat || false,
      timestamp: performance.now(),
      originalEvent: event
    };
  }

  private getModifiers(event: KeyboardEvent): KeyModifiers {
    return {
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey
    };
  }

  private handleKeyRepeat(deltaTime: number): void {
    // Implementation would track repeat timing per key
    // This is a simplified version
    const now = performance.now();

    this.keyStates.forEach((keyState, keyCode) => {
      if (keyState.pressed && keyState.repeatCount > 0) {
        // Check if it's time for another repeat
        if (now - keyState.timestamp >= this.config.repeatRate) {
          // Emit repeat event
          // (This would need the original event data)
        }
      }
    });
  }

  // ========================================================================
  // Key Mapping
  // ========================================================================

  getKeysForAction(action: string): string[] {
    const keys = this.config.mappings[action];
    return Array.isArray(keys) ? keys : keys ? [keys] : [];
  }

  isActionMapped(action: string, keyCode: string): boolean {
    const keys = this.getKeysForAction(action);
    return keys.includes(keyCode);
  }

  updateMapping(action: string, keyCodes: string[]): void {
    this.config.mappings[action] = keyCodes;
  }

  removeMapping(action: string): void {
    delete this.config.mappings[action];
  }

  // ========================================================================
  // Key State Queries
  // ========================================================================

  getKeyState(keyCode: string): KeyState {
    return (
      this.keyStates.get(keyCode) || {
        pressed: false,
        timestamp: 0,
        repeatCount: 0
      }
    );
  }

  isKeyPressed(keyCode: string): boolean {
    const state = this.getKeyState(keyCode);
    return state.pressed;
  }

  isAnyKeyPressed(): boolean {
    return Array.from(this.keyStates.values()).some((state) => state.pressed);
  }

  getPressedKeys(): string[] {
    return Array.from(this.keyStates.entries())
      .filter(([_, state]) => state.pressed)
      .map(([keyCode, _]) => keyCode);
  }

  // ========================================================================
  // Configuration
  // ========================================================================

  isKeyRepeatEnabled(): boolean {
    return this.config.enableKeyRepeat;
  }

  updateConfig(updates: Partial<KeyboardConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  getConfig(): KeyboardConfig {
    return { ...this.config };
  }

  // ========================================================================
  // State Management
  // ========================================================================

  reset(): void {
    this.keyStates.clear();
  }

  // ========================================================================
  // Helper Methods
  // ========================================================================

  private getInputManager(): any {
    // This would typically be injected or accessed through dependency injection
    // For now, we'll emit events directly
    return null;
  }
}
