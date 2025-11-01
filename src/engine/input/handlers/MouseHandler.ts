/**
 * MouseHandler - Comprehensive mouse input management
 * Handles position tracking, button states, wheel events, and cursor behavior
 */

import type { EventEmitter } from '../../core/EventEmitter';
import type {
  MouseConfig,
  MousePosition,
  MouseButtonState,
  MouseEventData,
  InputHandler
} from '../types';
import { DEFAULT_MOUSE_CONFIG } from '../types';

export class MouseHandler implements InputHandler {
  private eventEmitter: EventEmitter;
  private config: MouseConfig;
  private initialized: boolean = false;
  private enabled: boolean = true;

  // Mouse state
  private position: MousePosition = { x: 0, y: 0, deltaX: 0, deltaY: 0 };
  private buttonState: MouseButtonState = {
    left: false,
    middle: false,
    right: false,
    timestamp: 0
  };

  // Event listeners
  private mouseDownListener: (event: MouseEvent) => void;
  private mouseUpListener: (event: MouseEvent) => void;
  private mouseMoveListener: (event: MouseEvent) => void;
  private wheelListener: (event: WheelEvent) => void;
  private mouseEnterListener: (event: MouseEvent) => void;
  private mouseLeaveListener: (event: MouseEvent) => void;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
    this.config = { ...DEFAULT_MOUSE_CONFIG };

    // Bind event handlers
    this.mouseDownListener = this.handleMouseDown.bind(this);
    this.mouseUpListener = this.handleMouseUp.bind(this);
    this.mouseMoveListener = this.handleMouseMove.bind(this);
    this.wheelListener = this.handleWheel.bind(this);
    this.mouseEnterListener = this.handleMouseEnter.bind(this);
    this.mouseLeaveListener = this.handleMouseLeave.bind(this);
  }

  async initialize(overrideConfig: Partial<MouseConfig> = {}): Promise<void> {
    if (this.initialized) {
      console.warn('MouseHandler already initialized');
      return;
    }

    // Merge configuration
    this.config = { ...DEFAULT_MOUSE_CONFIG, ...overrideConfig };

    // Add event listeners to document
    if (typeof document !== 'undefined') {
      document.addEventListener('mousedown', this.mouseDownListener, { passive: false });
      document.addEventListener('mouseup', this.mouseUpListener, { passive: false });
      document.addEventListener('mousemove', this.mouseMoveListener, { passive: false });
      document.addEventListener('wheel', this.wheelListener, { passive: false });
      document.addEventListener('mouseenter', this.mouseEnterListener, { passive: false });
      document.addEventListener('mouseleave', this.mouseLeaveListener, { passive: false });
    }

    // Mark as initialized
    this.initialized = true;
    this.enabled = true;

    console.log('MouseHandler initialized');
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

    // Mouse update logic (button state handling, etc.)
    // Nothing needed here for now as events are processed immediately
  }

  cleanup(): void {
    if (!this.initialized) {
      return;
    }

    // Remove event listeners
    if (typeof document !== 'undefined') {
      document.removeEventListener('mousedown', this.mouseDownListener);
      document.removeEventListener('mouseup', this.mouseUpListener);
      document.removeEventListener('mousemove', this.mouseMoveListener);
      document.removeEventListener('wheel', this.wheelListener);
      document.removeEventListener('mouseenter', this.mouseEnterListener);
      document.removeEventListener('mouseleave', this.mouseLeaveListener);
    }

    // Reset state
    this.reset();

    this.initialized = false;
    this.enabled = false;
  }

  // ========================================================================
  // Event Handlers
  // ========================================================================

  handleMouseDown(event: MouseEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent context menu if right-click is disabled
    if (!this.config.enableRightClick && event.button === 2) {
      event.preventDefault();
    }

    // Update button state
    this.updateButtonState(event);

    // Create event data
    const eventData = this.createMouseEventData('mousedown', event);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchMouseEvent(eventData);
    }
  }

  handleMouseUp(event: MouseEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Update button state
    this.updateButtonState(event);

    // Create event data
    const eventData = this.createMouseEventData('mouseup', event);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchMouseEvent(eventData);
    }
  }

  handleMouseMove(event: MouseEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Calculate new position
    const prevX = this.position.x;
    const prevY = this.position.y;

    this.position.x = event.clientX;
    this.position.y = event.clientY;
    this.position.deltaX = this.position.x - prevX;
    this.position.deltaY = this.position.y - prevY;

    // Create event data
    const eventData = this.createMouseEventData('mousemove', event);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchMouseEvent(eventData);
    }
  }

  handleWheel(event: WheelEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent default scrolling
    event.preventDefault();

    // Create event data
    const eventData = this.createMouseEventData('wheel', event);

    // Apply wheel sensitivity
    eventData.wheelDelta.x *= this.config.wheelSensitivity;
    eventData.wheelDelta.y *= this.config.wheelSensitivity;

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchMouseEvent(eventData);
    }
  }

  handleMouseEnter(event: MouseEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const eventData = this.createMouseEventData('enter', event);
    this.eventEmitter.emit('input:mouse:enter', eventData);
  }

  handleMouseLeave(event: MouseEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const eventData = this.createMouseEventData('leave', event);
    this.eventEmitter.emit('input:mouse:leave', eventData);
  }

  private createMouseEventData(
    type: 'mousedown' | 'mouseup' | 'mousemove' | 'wheel' | 'enter' | 'leave',
    event: MouseEvent | WheelEvent
  ): MouseEventData {
    return {
      type,
      position: { ...this.position },
      button:
        type === 'mousedown' || type === 'mouseup'
          ? this.getButtonName((event as MouseEvent).button)
          : undefined,
      buttonState: { ...this.buttonState },
      wheelDelta: {
        x: type === 'wheel' ? (event as WheelEvent).deltaX : 0,
        y: type === 'wheel' ? (event as WheelEvent).deltaY : 0
      },
      modifiers: {
        ctrl: (event as MouseEvent).ctrlKey,
        alt: (event as MouseEvent).altKey,
        shift: (event as MouseEvent).shiftKey,
        meta: (event as MouseEvent).metaKey
      },
      timestamp: performance.now(),
      originalEvent: event
    };
  }

  private updateButtonState(event: MouseEvent): void {
    this.buttonState = {
      left: (event.buttons & 1) !== 0,
      middle: (event.buttons & 4) !== 0,
      right: (event.buttons & 2) !== 0,
      timestamp: performance.now()
    };
  }

  private getButtonName(button: number): 'left' | 'middle' | 'right' {
    switch (button) {
      case 0:
        return 'left';
      case 1:
        return 'middle';
      case 2:
        return 'right';
      default:
        return 'left';
    }
  }

  // ========================================================================
  // Position Tracking
  // ========================================================================

  getPosition(): MousePosition {
    return { ...this.position };
  }

  setPosition(x: number, y: number): void {
    this.position.x = x;
    this.position.y = y;
    this.position.deltaX = 0;
    this.position.deltaY = 0;
  }

  // ========================================================================
  // Button State
  // ========================================================================

  getButtonState(): MouseButtonState {
    return { ...this.buttonState };
  }

  isButtonPressed(button: 'left' | 'middle' | 'right'): boolean {
    return this.buttonState[button];
  }

  isAnyButtonPressed(): boolean {
    return this.buttonState.left || this.buttonState.middle || this.buttonState.right;
  }

  // ========================================================================
  // Cursor Management
  // ========================================================================

  hideCursor(): void {
    if (typeof document !== 'undefined' && typeof document.body !== 'undefined') {
      document.body.style.cursor = 'none';
    }
  }

  showCursor(): void {
    if (typeof document !== 'undefined' && typeof document.body !== 'undefined') {
      document.body.style.cursor = 'auto';
    }
  }

  lockCursor(): void {
    if (this.config.enablePointerLock && typeof document !== 'undefined') {
      // Request pointer lock
      // This would typically be done on a specific element
    }
  }

  unlockCursor(): void {
    if (typeof document !== 'undefined') {
      document.exitPointerLock?.();
    }
  }

  // ========================================================================
  // Configuration
  // ========================================================================

  updateConfig(updates: Partial<MouseConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  getConfig(): MouseConfig {
    return { ...this.config };
  }

  // ========================================================================
  // State Management
  // ========================================================================

  reset(): void {
    this.position = { x: 0, y: 0, deltaX: 0, deltaY: 0 };
    this.buttonState = {
      left: false,
      middle: false,
      right: false,
      timestamp: 0
    };
  }

  // ========================================================================
  // Helper Methods
  // ========================================================================

  private getInputManager(): any {
    // This would typically be injected or accessed through dependency injection
    return null;
  }
}
