/**
 * TouchHandler - Multi-touch input management
 * Handles multi-touch, pressure sensitivity, and device orientation
 */

import type { EventEmitter } from '../../core/EventEmitter';
import type {
  TouchConfig,
  TouchPoint,
  TouchEventData,
  InputHandler
} from '../types';
import { DEFAULT_TOUCH_CONFIG } from '../types';

export class TouchHandler implements InputHandler {
  private eventEmitter: EventEmitter;
  private config: TouchConfig;
  private initialized: boolean = false;
  private enabled: boolean = true;

  // Active touch points
  private activeTouches: Map<number, TouchPoint> = new Map();

  // Long press tracking
  private longPressTimeout: NodeJS.Timeout | null = null;
  private longPressTouchId: number | null = null;

  // Event listeners
  private touchStartListener: (event: TouchEvent) => void;
  private touchMoveListener: (event: TouchEvent) => void;
  private touchEndListener: (event: TouchEvent) => void;
  private touchCancelListener: (event: TouchEvent) => void;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
    this.config = { ...DEFAULT_TOUCH_CONFIG };

    // Bind event handlers
    this.touchStartListener = this.handleTouchStart.bind(this);
    this.touchMoveListener = this.handleTouchMove.bind(this);
    this.touchEndListener = this.handleTouchEnd.bind(this);
    this.touchCancelListener = this.handleTouchCancel.bind(this);
  }

  async initialize(overrideConfig: Partial<TouchConfig> = {}): Promise<void> {
    if (this.initialized) {
      console.warn('TouchHandler already initialized');
      return;
    }

    // Merge configuration
    this.config = { ...DEFAULT_TOUCH_CONFIG, ...overrideConfig };

    // Add event listeners to document
    if (typeof document !== 'undefined') {
      document.addEventListener('touchstart', this.touchStartListener, { passive: false });
      document.addEventListener('touchmove', this.touchMoveListener, { passive: false });
      document.addEventListener('touchend', this.touchEndListener, { passive: false });
      document.addEventListener('touchcancel', this.touchCancelListener, { passive: false });
    }

    // Mark as initialized
    this.initialized = true;
    this.enabled = true;

    console.log('TouchHandler initialized');
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  isEnabled(): boolean {
    return this.enabled && this.initialized;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.cancelLongPress();
    }
  }

  update(deltaTime: number): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Update long press detection
    this.updateLongPress();
  }

  cleanup(): void {
    if (!this.initialized) {
      return;
    }

    // Remove event listeners
    if (typeof document !== 'undefined') {
      document.removeEventListener('touchstart', this.touchStartListener);
      document.removeEventListener('touchmove', this.touchMoveListener);
      document.removeEventListener('touchend', this.touchEndListener);
      document.removeEventListener('touchcancel', this.touchCancelListener);
    }

    // Clear state
    this.reset();

    this.initialized = false;
    this.enabled = false;
  }

  // ========================================================================
  // Event Handlers
  // ========================================================================

  handleTouchStart(event: TouchEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent scrolling/zooming
    event.preventDefault();

    // Limit number of touches
    const touchesToProcess = Array.from(event.touches).slice(0, this.config.maxTouchPoints);

    // Convert touches to TouchPoint format
    const changedTouches = this.convertTouches(touchesToProcess);

    // Update active touches
    changedTouches.forEach((touch) => {
      this.activeTouches.set(touch.id, touch);
    });

    // Check for long press (single touch only)
    if (touchesToProcess.length === 1) {
      this.scheduleLongPress(changedTouches[0]);
    } else {
      this.cancelLongPress();
    }

    // Create event data
    const eventData = this.createTouchEventData('touchstart', event, changedTouches);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchTouchEvent(eventData);
    }
  }

  handleTouchMove(event: TouchEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent scrolling/zooming
    event.preventDefault();

    // Convert touches to TouchPoint format
    const changedTouches = this.convertTouches(Array.from(event.touches));

    // Update active touches
    changedTouches.forEach((touch) => {
      const prevTouch = this.activeTouches.get(touch.id);
      if (prevTouch) {
        // Update delta
        touch.deltaX = touch.x - prevTouch.x;
        touch.deltaY = touch.y - prevTouch.y;
        touch.prevX = prevTouch.x;
        touch.prevY = prevTouch.y;
      }

      this.activeTouches.set(touch.id, touch);
    });

    // Cancel long press on move
    if (this.longPressTouchId && changedTouches.some((t) => t.id === this.longPressTouchId)) {
      this.cancelLongPress();
    }

    // Create event data
    const eventData = this.createTouchEventData('touchmove', event, changedTouches);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchTouchEvent(eventData);
    }
  }

  handleTouchEnd(event: TouchEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Prevent scrolling/zooming
    event.preventDefault();

    // Convert touches to TouchPoint format
    const changedTouches = this.convertTouches(Array.from(event.changedTouches));

    // Remove from active touches
    changedTouches.forEach((touch) => {
      this.activeTouches.delete(touch.id);
    });

    // Cancel long press if needed
    if (changedTouches.some((t) => t.id === this.longPressTouchId)) {
      this.cancelLongPress();
    }

    // Create event data
    const eventData = this.createTouchEventData('touchend', event, changedTouches);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchTouchEvent(eventData);
    }
  }

  handleTouchCancel(event: TouchEvent): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Convert touches to TouchPoint format
    const changedTouches = this.convertTouches(Array.from(event.changedTouches));

    // Remove from active touches
    changedTouches.forEach((touch) => {
      this.activeTouches.delete(touch.id);
    });

    // Cancel long press
    this.cancelLongPress();

    // Create event data
    const eventData = this.createTouchEventData('touchcancel', event, changedTouches);

    // Get input manager reference and dispatch
    const inputManager = this.getInputManager();
    if (inputManager) {
      inputManager.dispatchTouchEvent(eventData);
    }
  }

  private convertTouches(touches: Touch[]): TouchPoint[] {
    return touches.map((touch) => ({
      id: touch.identifier,
      x: touch.clientX,
      y: touch.clientY,
      prevX: touch.clientX,
      prevY: touch.clientY,
      deltaX: 0,
      deltaY: 0,
      pressure: this.config.enablePressure ? touch.force : undefined,
      radiusX: touch.radiusX,
      radiusY: touch.radiusY,
      timestamp: performance.now()
    }));
  }

  private createTouchEventData(
    type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
    event: TouchEvent,
    changedTouches: Map<number, TouchPoint>
  ): TouchEventData {
    // Convert Map to object for event data
    const touchesObj = new Map<number, TouchPoint>();
    this.activeTouches.forEach((touch, id) => {
      touchesObj.set(id, touch);
    });

    const changedObj = new Map<number, TouchPoint>();
    changedTouches.forEach((touch) => {
      changedObj.set(touch.id, touch);
    });

    return {
      type,
      touches: touchesObj,
      changedTouches: changedObj,
      touchCount: this.activeTouches.size,
      modifiers: {
        ctrl: event.ctrlKey,
        alt: event.altKey,
        shift: event.shiftKey,
        meta: event.metaKey
      },
      timestamp: performance.now(),
      originalEvent: event
    };
  }

  // ========================================================================
  // Long Press Detection
  // ========================================================================

  private scheduleLongPress(touch: TouchPoint): void {
    this.cancelLongPress();

    this.longPressTouchId = touch.id;
    this.longPressTimeout = setTimeout(() => {
      const longPressTouch = this.activeTouches.get(this.longPressTouchId!);
      if (longPressTouch) {
        this.eventEmitter.emit('input:gesture:start', {
          type: 'long-press',
          gesture: {
            type: 'long-press',
            id: longPressTouch.id,
            startTime: longPressTouch.timestamp,
            startPosition: { x: longPressTouch.x, y: longPressTouch.y },
            points: [longPressTouch],
            active: true
          },
          confidence: 1.0,
          timestamp: performance.now()
        });
      }
      this.longPressTimeout = null;
      this.longPressTouchId = null;
    }, this.config.longPressDelay);
  }

  private cancelLongPress(): void {
    if (this.longPressTimeout) {
      clearTimeout(this.longPressTimeout);
      this.longPressTimeout = null;
      this.longPressTouchId = null;
    }
  }

  private updateLongPress(): void {
    // Long press is handled via setTimeout, so nothing needed here
    // This method is for future expansion if needed
  }

  // ========================================================================
  // Touch State Queries
  // ========================================================================

  getActiveTouches(): Map<number, TouchPoint> {
    return new Map(this.activeTouches);
  }

  getTouchPoint(id: number): TouchPoint | undefined {
    return this.activeTouches.get(id);
  }

  hasTouch(id: number): boolean {
    return this.activeTouches.has(id);
  }

  getTouchCount(): number {
    return this.activeTouches.size;
  }

  // ========================================================================
  // Configuration
  // ========================================================================

  updateConfig(updates: Partial<TouchConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  getConfig(): TouchConfig {
    return { ...this.config };
  }

  // ========================================================================
  // State Management
  // ========================================================================

  reset(): void {
    this.activeTouches.clear();
    this.cancelLongPress();
  }

  // ========================================================================
  // Helper Methods
  // ========================================================================

  private getInputManager(): any {
    // This would typically be injected or accessed through dependency injection
    return null;
  }
}
