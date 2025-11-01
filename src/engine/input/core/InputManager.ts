/**
 * InputManager - Central input coordination and device abstraction
 * Manages keyboard, mouse, touch, and gesture input with low latency (<50ms)
 */

import type { EventEmitter } from '../../core/EventEmitter';
import type {
  InputConfig,
  InputLatencyMetrics,
  InputState,
  InputMetrics,
  InputSystemInfo,
  KeyboardEventData,
  MouseEventData,
  TouchEventData,
  GestureEventData,
  InputEventTypes,
  InputHandler,
  KeyModifiers
} from '../types';
import { DEFAULT_INPUT_CONFIG } from '../types';

export class InputManager implements InputHandler {
  private eventEmitter: EventEmitter;
  private config: InputConfig;
  private initialized: boolean = false;
  private enabled: boolean = true;

  // Input state tracking
  private inputState: InputState = {
    keyboard: new Map(),
    mouse: {
      position: { x: 0, y: 0, deltaX: 0, deltaY: 0 },
      buttons: { left: false, middle: false, right: false, timestamp: 0 }
    },
    touches: new Map(),
    activeGestures: new Map()
  };

  // Latency tracking
  private latencyMetrics: InputLatencyMetrics = {
    averageLatency: 0,
    minLatency: Infinity,
    maxLatency: 0,
    samples: 0,
    lastMeasurement: 0
  };

  // Event count tracking
  private metrics: InputMetrics = {
    eventCount: 0,
    keyboardEvents: 0,
    mouseEvents: 0,
    touchEvents: 0,
    gestureEvents: 0,
    averageLatency: 0,
    lastUpdate: 0
  };

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
    this.config = { ...DEFAULT_INPUT_CONFIG };
  }

  async initialize(overrideConfig: Partial<InputConfig> = {}): Promise<void> {
    if (this.initialized) {
      console.warn('InputManager already initialized');
      return;
    }

    // Merge configuration
    this.config = { ...DEFAULT_INPUT_CONFIG, ...overrideConfig };

    // Mark as initialized
    this.initialized = true;
    this.enabled = true;

    // Emit init event
    this.eventEmitter.emit('input:init', {
      timestamp: performance.now(),
      config: this.config
    });

    console.log('InputManager initialized with config:', this.config);
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  isEnabled(): boolean {
    return this.enabled && this.initialized;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;

    if (enabled) {
      this.eventEmitter.emit('input:enabled', {
        timestamp: performance.now()
      });
    } else {
      this.eventEmitter.emit('input:disabled', {
        timestamp: performance.now()
      });
    }
  }

  update(deltaTime: number): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    this.metrics.lastUpdate = performance.now();

    // Emit metrics periodically (every 60 frames)
    if (Math.floor(this.metrics.lastUpdate / 16.67) % 60 === 0) {
      this.eventEmitter.emit('input:metrics', {
        ...this.metrics,
        timestamp: this.metrics.lastUpdate
      });
    }
  }

  cleanup(): void {
    if (!this.initialized) {
      return;
    }

    // Clear all state
    this.inputState.keyboard.clear();
    this.inputState.touches.clear();
    this.inputState.activeGestures.clear();

    // Reset metrics
    this.metrics = {
      eventCount: 0,
      keyboardEvents: 0,
      mouseEvents: 0,
      touchEvents: 0,
      gestureEvents: 0,
      averageLatency: 0,
      lastUpdate: 0
    };

    this.initialized = false;
    this.enabled = false;

    // Emit cleanup event
    this.eventEmitter.emit('input:cleanup', {
      timestamp: performance.now()
    });
  }

  // ========================================================================
  // Latency Measurement (<50ms requirement)
  // ========================================================================

  recordLatency(eventTime: number): void {
    const now = performance.now();
    const latency = now - eventTime;

    // Update metrics
    this.latencyMetrics.samples++;
    this.latencyMetrics.averageLatency =
      (this.latencyMetrics.averageLatency * (this.latencyMetrics.samples - 1) + latency) /
      this.latencyMetrics.samples;
    this.latencyMetrics.minLatency = Math.min(this.latencyMetrics.minLatency, latency);
    this.latencyMetrics.maxLatency = Math.max(this.latencyMetrics.maxLatency, latency);
    this.latencyMetrics.lastMeasurement = now;

    // Emit latency measurement
    this.eventEmitter.emit('input:latency-measurement', {
      latency,
      timestamp: now,
      targetLatency: this.config.targetLatency
    });
  }

  getLatencyMetrics(): InputLatencyMetrics {
    return { ...this.latencyMetrics };
  }

  // ========================================================================
  // Device Abstraction
  // ========================================================================

  getSystemInfo(): InputSystemInfo {
    const hasTouch = this.detectTouchDevice();

    return {
      hasKeyboard: true, // Assume keyboard exists on desktop
      hasMouse: !hasTouch, // No mouse on touch devices
      hasTouchScreen: hasTouch,
      maxTouchPoints: hasTouch ? this.config.maxTouchPoints : 0,
      supportsGestures: hasTouch && this.config.enableGestures,
      platform: this.getPlatform(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown'
    };
  }

  handleDeviceChange(): void {
    this.eventEmitter.emit('input:device-change', {
      info: this.getSystemInfo(),
      timestamp: performance.now()
    });
  }

  private detectTouchDevice(): boolean {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return false;
    }

    // Check for touch capability
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      // @ts-ignore - legacy support
      navigator.msMaxTouchPoints > 0
    );
  }

  private getPlatform(): string {
    if (typeof navigator === 'undefined') {
      return 'Unknown';
    }

    const platform = navigator.platform || 'Unknown';
    const userAgent = navigator.userAgent || '';

    if (/iPad|iPhone|iPod/.test(userAgent)) {
      return 'iOS';
    } else if (/Android/.test(userAgent)) {
      return 'Android';
    } else if (/Win/.test(platform)) {
      return 'Windows';
    } else if (/Mac/.test(platform)) {
      return 'macOS';
    } else if (/Linux/.test(platform)) {
      return 'Linux';
    }

    return platform;
  }

  // ========================================================================
  // Event Dispatching
  // ========================================================================

  dispatchKeyboardEvent(eventData: KeyboardEventData): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Record latency
    this.recordLatency(eventData.timestamp);

    // Update metrics
    this.metrics.eventCount++;
    this.metrics.keyboardEvents++;

    // Update internal state
    if (eventData.type === 'keydown') {
      this.inputState.keyboard.set(eventData.code, {
        pressed: true,
        timestamp: eventData.timestamp,
        repeatCount: eventData.repeat ? 1 : 0
      });
    } else if (eventData.type === 'keyup') {
      this.inputState.keyboard.set(eventData.code, {
        pressed: false,
        timestamp: eventData.timestamp,
        repeatCount: 0
      });
    }

    // Dispatch event
    this.eventEmitter.emit('input:keyboard:down', eventData);
  }

  dispatchMouseEvent(eventData: MouseEventData): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Record latency
    this.recordLatency(eventData.timestamp);

    // Update metrics
    this.metrics.eventCount++;
    this.metrics.mouseEvents++;

    // Update position
    if (eventData.type === 'mousemove') {
      const prevX = this.inputState.mouse.position.x;
      const prevY = this.inputState.mouse.position.y;

      this.inputState.mouse.position = {
        x: eventData.position.x,
        y: eventData.position.y,
        deltaX: eventData.position.x - prevX,
        deltaY: eventData.position.y - prevY
      };
    }

    // Update button state
    if (eventData.type === 'mousedown' || eventData.type === 'mouseup') {
      this.inputState.mouse.buttons = {
        ...eventData.buttonState,
        timestamp: eventData.timestamp
      };
    }

    // Dispatch event
    const eventType = `input:mouse:${eventData.type}` as InputEventTypes;
    this.eventEmitter.emit(eventType, eventData);
  }

  dispatchTouchEvent(eventData: TouchEventData): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Record latency
    this.recordLatency(eventData.timestamp);

    // Update metrics
    this.metrics.eventCount++;
    this.metrics.touchEvents++;

    // Update touches
    if (eventData.type === 'touchstart') {
      eventData.changedTouches.forEach((touch) => {
        this.inputState.touches.set(touch.id, touch);
      });
    } else if (eventData.type === 'touchmove') {
      eventData.changedTouches.forEach((touch) => {
        this.inputState.touches.set(touch.id, touch);
      });
    } else if (eventData.type === 'touchend' || eventData.type === 'touchcancel') {
      eventData.changedTouches.forEach((touch) => {
        this.inputState.touches.delete(touch.id);
      });
    }

    // Dispatch event
    const eventType = `input:touch:${eventData.type.split('touch')[1]}` as InputEventTypes;
    this.eventEmitter.emit(eventType, eventData);
  }

  dispatchGestureEvent(eventData: GestureEventData): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Record latency
    this.recordLatency(eventData.timestamp);

    // Update metrics
    this.metrics.eventCount++;
    this.metrics.gestureEvents++;

    // Update gestures
    if (eventData.gesture.active) {
      this.inputState.activeGestures.set(
        `${eventData.gesture.type}-${eventData.gesture.id || 'default'}`,
        eventData.gesture
      );
    } else {
      this.inputState.activeGestures.delete(
        `${eventData.gesture.type}-${eventData.gesture.id || 'default'}`
      );
    }

    // Dispatch event
    const eventType = `input:gesture:${eventData.gesture.active ? 'start' : 'end'}` as InputEventTypes;
    this.eventEmitter.emit(eventType, eventData);
  }

  // ========================================================================
  // Input State Management
  // ========================================================================

  getInputState(): InputState {
    return {
      keyboard: new Map(this.inputState.keyboard),
      mouse: { ...this.inputState.mouse },
      touches: new Map(this.inputState.touches),
      activeGestures: new Map(this.inputState.activeGestures)
    };
  }

  reset(): void {
    this.inputState.keyboard.clear();
    this.inputState.touches.clear();
    this.inputState.activeGestures.clear();

    this.inputState.mouse = {
      position: { x: 0, y: 0, deltaX: 0, deltaY: 0 },
      buttons: { left: false, middle: false, right: false, timestamp: performance.now() }
    };
  }

  // ========================================================================
  // Metrics Collection
  // ========================================================================

  getMetrics(): InputMetrics {
    return { ...this.metrics };
  }

  // ========================================================================
  // Configuration
  // ========================================================================

  updateConfig(updates: Partial<InputConfig>): void {
    this.config = { ...this.config, ...updates };

    this.eventEmitter.emit('input:keyboard:config-changed', {
      config: this.config,
      timestamp: performance.now()
    });

    this.eventEmitter.emit('input:mouse:config-changed', {
      config: this.config,
      timestamp: performance.now()
    });

    this.eventEmitter.emit('input:touch:config-changed', {
      config: this.config,
      timestamp: performance.now()
    });

    this.eventEmitter.emit('input:gesture:config-changed', {
      config: this.config,
      timestamp: performance.now()
    });
  }

  getConfig(): InputConfig {
    return { ...this.config };
  }
}
