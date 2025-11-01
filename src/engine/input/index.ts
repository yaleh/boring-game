/**
 * Input System - Unified input handling for keyboard, mouse, touch, and gestures
 * Exports all input-related components and types
 */

// Core
export { InputManager } from './core/InputManager';
export { KeyboardHandler } from './handlers/KeyboardHandler';
export { MouseHandler } from './handlers/MouseHandler';
export { TouchHandler } from './handlers/TouchHandler';
export { GestureRecognition } from './gestures/GestureRecognition';

// Types
export type {
  InputConfig,
  InputLatencyMetrics,
  InputState,
  InputMetrics,
  InputSystemInfo,
  KeyboardConfig,
  KeyboardEventData,
  KeyModifiers,
  MouseConfig,
  MousePosition,
  MouseButtonState,
  MouseEventData,
  TouchConfig,
  TouchPoint,
  TouchEventData,
  GestureConfig,
  Gesture,
  GestureEventData,
  GestureType,
  InputHandler,
  InputEventTypes
} from './types';

// Constants
export {
  DEFAULT_INPUT_CONFIG,
  DEFAULT_KEYBOARD_CONFIG,
  DEFAULT_MOUSE_CONFIG,
  DEFAULT_TOUCH_CONFIG,
  DEFAULT_GESTURE_CONFIG
} from './types';
