/**
 * Comprehensive Input System Type Definitions
 * Defines all types for keyboard, mouse, touch, and gesture handling
 */

import type { EventListener } from '../core/EventEmitter';

// ============================================================================
// Core Types
// ============================================================================

export interface InputConfig {
  targetLatency: number; // Target latency in milliseconds (default: <50ms)
  enableKeyboard: boolean;
  enableMouse: boolean;
  enableTouch: boolean;
  enableGestures: boolean;
  maxTouchPoints: number; // Maximum simultaneous touch points (default: 10)
  gestureSensitivity: number; // 0.1 to 2.0 (default: 1.0)
  keyRepeatDelay: number; // Delay before key repeat in ms (default: 500)
  keyRepeatRate: number; // Repeat rate in ms (default: 50)
  mouseWheelSensitivity: number; // Wheel event sensitivity (default: 1.0)
  touchLongPressDelay: number; // Long press delay in ms (default: 500)
  gestureDetectionInterval: number; // Gesture detection interval in ms (default: 16)
}

export interface InputLatencyMetrics {
  averageLatency: number;
  minLatency: number;
  maxLatency: number;
  samples: number;
  lastMeasurement: number;
}

// ============================================================================
// Keyboard Types
// ============================================================================

export interface KeyState {
  pressed: boolean;
  timestamp: number;
  repeatCount: number;
}

export interface KeyboardEventData {
  type: 'keydown' | 'keyup';
  key: string;
  code: string;
  keyCode: number;
  modifiers: KeyModifiers;
  repeat: boolean;
  timestamp: number;
  originalEvent: KeyboardEvent;
}

export interface KeyModifiers {
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean; // Command/Windows key
}

export interface KeyMapping {
  [action: string]: string | string[]; // Action -> key code(s)
}

export interface KeyboardConfig {
  mappings: KeyMapping;
  enableKeyRepeat: boolean;
  repeatDelay: number;
  repeatRate: number;
  blockDefaults: boolean; // Block default browser behavior
}

// ============================================================================
// Mouse Types
// ============================================================================

export interface MousePosition {
  x: number;
  y: number;
  deltaX: number;
  deltaY: number;
}

export interface MouseButtonState {
  left: boolean;
  middle: boolean;
  right: boolean;
  timestamp: number;
}

export interface MouseEventData {
  type: 'mousedown' | 'mouseup' | 'mousemove' | 'wheel';
  position: MousePosition;
  button?: 'left' | 'middle' | 'right';
  buttonState: MouseButtonState;
  wheelDelta: { x: number; y: number };
  modifiers: KeyModifiers;
  timestamp: number;
  originalEvent: MouseEvent | WheelEvent;
}

export interface MouseConfig {
  enablePointerLock: boolean;
  sensitivity: number;
  wheelSensitivity: number;
  enableRightClick: boolean;
  captureAllClicks: boolean;
  trackOutsideCanvas: boolean;
}

// ============================================================================
// Touch Types
// ============================================================================

export interface TouchPoint {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  deltaX: number;
  deltaY: number;
  pressure?: number;
  radiusX?: number;
  radiusY?: number;
  timestamp: number;
}

export interface TouchEventData {
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel';
  touches: Map<number, TouchPoint>;
  changedTouches: Map<number, TouchPoint>;
  touchCount: number;
  modifiers: KeyModifiers;
  timestamp: number;
  originalEvent: TouchEvent;
}

export interface TouchConfig {
  maxTouchPoints: number;
  enablePressure: boolean;
  enableMultiTouch: boolean;
  minDistanceForMove: number; // Minimum distance to register as move
  longPressDelay: number;
  enableStylus: boolean; // Support for stylus input
}

// ============================================================================
// Gesture Types
// ============================================================================

export type GestureType =
  | 'pinch'
  | 'swipe'
  | 'long-press'
  | 'tap'
  | 'double-tap'
  | 'rotate'
  | 'pan';

export interface Gesture {
  type: GestureType;
  id?: number;
  startTime: number;
  endTime?: number;
  startPosition: { x: number; y: number };
  endPosition?: { x: number; y: number };
  points?: TouchPoint[];
  velocity?: { x: number; y: number };
  scale?: number; // For pinch gestures
  rotation?: number; // For rotate gestures
  duration?: number;
  distance?: number; // Total distance moved
  active: boolean;
}

export interface GestureEventData {
  type: GestureType;
  gesture: Gesture;
  confidence: number; // 0.0 to 1.0
  timestamp: number;
  originalEvent?: TouchEvent;
}

export interface GestureConfig {
  enabled: boolean;
  pinchThreshold: number; // Distance threshold for pinch
  swipeThreshold: number; // Velocity threshold for swipe
  tapMaxDistance: number; // Max distance for tap
  doubleTapDelay: number; // Time between taps for double-tap
  longPressDelay: number; // Time for long press
  rotationThreshold: number; // Angle threshold for rotation
  panThreshold: number; // Distance threshold for pan
  multiGestureSupport: boolean; // Support multiple simultaneous gestures
}

// ============================================================================
// Input Manager Types
// ============================================================================

export interface InputState {
  keyboard: Map<string, KeyState>;
  mouse: {
    position: MousePosition;
    buttons: MouseButtonState;
  };
  touches: Map<number, TouchPoint>;
  activeGestures: Map<string, Gesture>;
}

export interface InputMetrics {
  eventCount: number;
  keyboardEvents: number;
  mouseEvents: number;
  touchEvents: number;
  gestureEvents: number;
  averageLatency: number;
  lastUpdate: number;
}

export interface InputSystemInfo {
  hasKeyboard: boolean;
  hasMouse: boolean;
  hasTouchScreen: boolean;
  maxTouchPoints: number;
  supportsGestures: boolean;
  platform: string;
  userAgent: string;
}

// ============================================================================
// Event Types
// ============================================================================

export type InputEventTypes =
  // Keyboard events
  | 'input:keyboard:down'
  | 'input:keyboard:up'
  | 'input:keyboard:repeat'
  | 'input:keyboard:config-changed'

  // Mouse events
  | 'input:mouse:down'
  | 'input:mouse:up'
  | 'input:mouse:move'
  | 'input:mouse:wheel'
  | 'input:mouse:enter'
  | 'input:mouse:leave'
  | 'input:mouse:config-changed'

  // Touch events
  | 'input:touch:start'
  | 'input:touch:move'
  | 'input:touch:end'
  | 'input:touch:cancel'
  | 'input:touch:config-changed'

  // Gesture events
  | 'input:gesture:start'
  | 'input:gesture:update'
  | 'input:gesture:end'
  | 'input:gesture:cancelled'
  | 'input:gesture:config-changed'

  // System events
  | 'input:init'
  | 'input:enabled'
  | 'input:disabled'
  | 'input:device-change'
  | 'input:metrics'
  | 'input:latency-measurement'
  | 'input:cleanup';

// ============================================================================
// Factory and Utility Types
// ============================================================================

export interface InputHandler<TConfig = any> {
  initialize(config?: Partial<TConfig>): Promise<void>;
  update(deltaTime: number): void;
  cleanup(): void;
  isEnabled(): boolean;
  setEnabled(enabled: boolean): void;
}

export interface DeviceDetector {
  detectInputCapabilities(): InputSystemInfo;
  isTouchDevice(): boolean;
  isMobileDevice(): boolean;
  getPlatform(): string;
}

// ============================================================================
// Constants
// ============================================================================

export const DEFAULT_INPUT_CONFIG: InputConfig = {
  targetLatency: 50,
  enableKeyboard: true,
  enableMouse: true,
  enableTouch: true,
  enableGestures: true,
  maxTouchPoints: 10,
  gestureSensitivity: 1.0,
  keyRepeatDelay: 500,
  keyRepeatRate: 50,
  mouseWheelSensitivity: 1.0,
  touchLongPressDelay: 500,
  gestureDetectionInterval: 16
};

export const DEFAULT_KEYBOARD_CONFIG: KeyboardConfig = {
  mappings: {},
  enableKeyRepeat: true,
  repeatDelay: 500,
  repeatRate: 50,
  blockDefaults: false
};

export const DEFAULT_MOUSE_CONFIG: MouseConfig = {
  enablePointerLock: false,
  sensitivity: 1.0,
  wheelSensitivity: 1.0,
  enableRightClick: true,
  captureAllClicks: true,
  trackOutsideCanvas: false
};

export const DEFAULT_TOUCH_CONFIG: TouchConfig = {
  maxTouchPoints: 10,
  enablePressure: true,
  enableMultiTouch: true,
  minDistanceForMove: 5,
  longPressDelay: 500,
  enableStylus: false
};

export const DEFAULT_GESTURE_CONFIG: GestureConfig = {
  enabled: true,
  pinchThreshold: 10,
  swipeThreshold: 0.3,
  tapMaxDistance: 10,
  doubleTapDelay: 300,
  longPressDelay: 500,
  rotationThreshold: 15,
  panThreshold: 10,
  multiGestureSupport: true
};
