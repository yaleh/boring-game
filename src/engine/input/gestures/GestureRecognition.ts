/**
 * GestureRecognition - Advanced gesture detection system
 * Handles pinch-to-zoom, swipe, tap, long press, rotation, and pan gestures
 */

import type { EventEmitter } from '../../core/EventEmitter';
import type {
  GestureConfig,
  Gesture,
  GestureEventData,
  InputHandler,
  TouchPoint,
  GestureType
} from '../types';
import { DEFAULT_GESTURE_CONFIG } from '../types';

export class GestureRecognition implements InputHandler {
  private eventEmitter: EventEmitter;
  private config: GestureConfig;
  private initialized: boolean = false;
  private enabled: boolean = true;

  // Active gestures
  private activeGestures: Map<string, Gesture> = new Map();

  // Gesture tracking data
  private gestureStartTime: Map<string, number> = new Map();
  private gestureStartPoints: Map<string, TouchPoint[]> = new Map();
  private gestureHistory: Map<string, TouchPoint[]> = new Map();

  // Tap tracking (for double-tap detection)
  private lastTapTime: number = 0;
  private lastTapPosition: { x: number; y: number } | null = null;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
    this.config = { ...DEFAULT_GESTURE_CONFIG };
  }

  async initialize(overrideConfig: Partial<GestureConfig> = {}): Promise<void> {
    if (this.initialized) {
      console.warn('GestureRecognition already initialized');
      return;
    }

    // Merge configuration
    this.config = { ...DEFAULT_GESTURE_CONFIG, ...overrideConfig };

    // Mark as initialized
    this.initialized = true;
    this.enabled = this.config.enabled;

    console.log('GestureRecognition initialized');
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  isEnabled(): boolean {
    return this.enabled && this.initialized;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled && this.config.enabled;

    if (!this.enabled) {
      this.reset();
    }
  }

  update(deltaTime: number): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const now = performance.now();

    // Update gesture lifecycle
    this.updateGestureLifecycle(now);

    // Check for gesture completion
    this.checkGestureCompletion(now);
  }

  cleanup(): void {
    if (!this.initialized) {
      return;
    }

    // Clear all data
    this.reset();

    this.initialized = false;
    this.enabled = false;
  }

  // ========================================================================
  // Touch Event Handling
  // ========================================================================

  onTouchStart(touches: Map<number, TouchPoint>): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const touchArray = Array.from(touches.values());
    const touchCount = touchArray.length;

    // Detect pinch gesture (2 touches)
    if (touchCount === 2 && this.config.multiGestureSupport) {
      this.startPinchGesture(touchArray);
    }

    // Detect tap/long press (1 touch)
    if (touchCount === 1) {
      this.startTapGesture(touchArray[0]);
    }

    // Detect swipe (1 touch)
    if (touchCount === 1) {
      this.startSwipeGesture(touchArray[0]);
    }

    // Detect pan gesture (1+ touches)
    if (touchCount >= 1) {
      this.startPanGesture(touchArray);
    }
  }

  onTouchMove(touches: Map<number, TouchPoint>): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const touchArray = Array.from(touches.values());
    const touchCount = touchArray.length;

    // Update pinch gesture
    if (touchCount === 2 && this.config.multiGestureSupport) {
      this.updatePinchGesture(touchArray);
    }

    // Update pan gesture
    if (touchCount >= 1) {
      this.updatePanGesture(touchArray);
    }

    // Update swipe gesture
    if (touchCount === 1) {
      this.updateSwipeGesture(touchArray[0]);
    }
  }

  onTouchEnd(touches: Map<number, TouchPoint>): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    const touchCount = touches.size;

    // Don't immediately complete tap - let update handle it to allow long-press detection
    // Complete swipe gesture
    this.completeSwipeGesture();

    // Complete pan gesture
    this.completePanGesture();

    // For pinch, only complete if less than 2 touches remain
    if (touchCount < 2) {
      this.completePinchGesture();
    }
  }

  onTouchCancel(touches: Map<number, TouchPoint>): void {
    if (!this.initialized || !this.enabled) {
      return;
    }

    // Cancel all active gestures
    const gestureIds = Array.from(this.activeGestures.keys());
    gestureIds.forEach((id) => {
      this.cancelGesture(id);
    });
  }

  // ========================================================================
  // Pinch Gesture
  // ========================================================================

  private startPinchGesture(touches: TouchPoint[]): void {
    const [touch1, touch2] = touches;

    const gestureId = 'pinch';
    const now = performance.now();

    const gesture: Gesture = {
      type: 'pinch',
      id: now,
      startTime: now,
      startPosition: {
        x: (touch1.x + touch2.x) / 2,
        y: (touch1.y + touch2.y) / 2
      },
      points: [touch1, touch2],
      scale: 1.0,
      active: true
    };

    this.activeGestures.set(gestureId, gesture);
    this.gestureStartTime.set(gestureId, now);

    this.emitGestureStart(gesture, 1.0);
  }

  private updatePinchGesture(touches: TouchPoint[]): void {
    const gesture = this.activeGestures.get('pinch');
    if (!gesture || !gesture.active || touches.length !== 2) {
      return;
    }

    const [touch1, touch2] = touches;
    const [start1, start2] = gesture.points || [];

    if (!start1 || !start2) {
      return;
    }

    // Calculate current distance
    const currentDistance = Math.sqrt(
      Math.pow(touch2.x - touch1.x, 2) + Math.pow(touch2.y - touch1.y, 2)
    );

    // Calculate initial distance
    const initialDistance = Math.sqrt(
      Math.pow(start2.x - start1.x, 2) + Math.pow(start2.y - start1.y, 2)
    );

    // Calculate scale
    gesture.scale = currentDistance / initialDistance;
    gesture.points = [touch1, touch2];

    this.emitGestureUpdate(gesture, this.calculatePinchConfidence(gesture));
  }

  private completePinchGesture(): void {
    const gesture = this.activeGestures.get('pinch');
    if (!gesture || !gesture.active) {
      return;
    }

    gesture.active = false;
    this.emitGestureEnd(gesture, this.calculatePinchConfidence(gesture));
  }

  private calculatePinchConfidence(gesture: Gesture): number {
    const scale = gesture.scale || 1.0;
    const deviation = Math.abs(scale - 1.0);

    // Higher confidence when scale is further from 1.0
    return Math.min(deviation / 0.5, 1.0);
  }

  // ========================================================================
  // Swipe Gesture
  // ========================================================================

  private startSwipeGesture(touch: TouchPoint): void {
    const gestureId = 'swipe';
    const now = performance.now();

    const gesture: Gesture = {
      type: 'swipe',
      id: touch.id,
      startTime: now,
      startPosition: { x: touch.x, y: touch.y },
      points: [touch],
      velocity: { x: 0, y: 0 },
      active: true
    };

    this.activeGestures.set(gestureId, gesture);
    this.gestureStartTime.set(gestureId, now);
    this.gestureStartPoints.set(gestureId, [touch]);
    this.gestureHistory.set(gestureId, [touch]);
  }

  private updateSwipeGesture(touch: TouchPoint): void {
    const gestureId = 'swipe';
    const gesture = this.activeGestures.get(gestureId);
    if (!gesture || !gesture.active) {
      return;
    }

    const history = this.gestureHistory.get(gestureId) || [];
    history.push(touch);

    // Keep only last 5 points for velocity calculation
    if (history.length > 5) {
      history.shift();
    }

    this.gestureHistory.set(gestureId, history);

    // Calculate velocity
    if (history.length >= 2) {
      const recent = history.slice(-3);
      const velocity = this.calculateVelocity(recent);
      gesture.velocity = velocity;
    }

    gesture.points = [touch];

    // Check if swipe threshold is met
    const distance = this.getDistance(gesture.startPosition, { x: touch.x, y: touch.y });
    const duration = performance.now() - gesture.startTime;
    const speed = distance / duration;

    if (speed > this.config.swipeThreshold) {
      this.emitGestureUpdate(gesture, this.calculateSwipeConfidence(gesture, speed));
    }
  }

  private completeSwipeGesture(): void {
    const gestureId = 'swipe';
    const gesture = this.activeGestures.get(gestureId);
    if (!gesture || !gesture.active) {
      return;
    }

    const history = this.gestureHistory.get(gestureId) || [];
    if (history.length >= 2) {
      const velocity = this.calculateVelocity(history);
      gesture.velocity = velocity;

      const distance = this.getDistance(
        gesture.startPosition,
        history[history.length - 1]
      );

      gesture.distance = distance;

      this.emitGestureStart(gesture, this.calculateSwipeConfidence(gesture, velocity.x + velocity.y));
    }

    gesture.active = false;
    this.emitGestureEnd(gesture, this.calculateSwipeConfidence(gesture, 0));

    // Cleanup
    this.activeGestures.delete(gestureId);
    this.gestureStartTime.delete(gestureId);
    this.gestureStartPoints.delete(gestureId);
    this.gestureHistory.delete(gestureId);
  }

  private calculateSwipeConfidence(gesture: Gesture, speed: number): number {
    return Math.min(speed / 1.0, 1.0);
  }

  // ========================================================================
  // Tap Gesture
  // ========================================================================

  private startTapGesture(touch: TouchPoint): void {
    const now = performance.now();

    // Check for double tap
    if (
      this.lastTapTime > 0 &&
      now - this.lastTapTime < this.config.doubleTapDelay &&
      this.lastTapPosition &&
      this.getDistance(this.lastTapPosition, { x: touch.x, y: touch.y }) <
        this.config.tapMaxDistance
    ) {
      const gesture: Gesture = {
        type: 'double-tap',
        id: touch.id,
        startTime: this.lastTapTime,
        endTime: now,
        startPosition: this.lastTapPosition,
        endPosition: { x: touch.x, y: touch.y },
        points: [touch],
        duration: now - this.lastTapTime,
        active: true
      };

      this.emitGestureStart(gesture, 1.0);
      this.lastTapTime = 0;
      return;
    }

    this.lastTapTime = now;
    this.lastTapPosition = { x: touch.x, y: touch.y };

    const gesture: Gesture = {
      type: 'tap',
      id: touch.id,
      startTime: now,
      startPosition: { x: touch.x, y: touch.y },
      points: [touch],
      active: true
    };

    this.activeGestures.set('tap', gesture);
  }

  private completeTapGesture(): void {
    const gesture = this.activeGestures.get('tap');
    if (!gesture || !gesture.active) {
      return;
    }

    const endTime = performance.now();
    const duration = endTime - gesture.startTime;
    const lastPoint = gesture.points?.[0];

    if (lastPoint) {
      const distance = this.getDistance(gesture.startPosition, {
        x: lastPoint.x,
        y: lastPoint.y
      });

      // Check if it's still a tap (not moved too far)
      if (distance <= this.config.tapMaxDistance && duration < 200) {
        gesture.endTime = endTime;
        gesture.endPosition = { x: lastPoint.x, y: lastPoint.y };
        gesture.duration = duration;
        gesture.distance = distance;

        this.emitGestureStart(gesture, this.calculateTapConfidence(gesture));
      }
    }

    gesture.active = false;
    this.emitGestureEnd(gesture, this.calculateTapConfidence(gesture));

    this.activeGestures.delete('tap');
  }

  private calculateTapConfidence(gesture: Gesture): number {
    const distance = gesture.distance || 0;
    const duration = gesture.duration || 0;

    // Higher confidence for shorter distance and appropriate duration
    const distanceScore = 1 - distance / this.config.tapMaxDistance;
    const durationScore = duration < 200 ? 1 : 0.5;

    return (distanceScore + durationScore) / 2;
  }

  // ========================================================================
  // Pan Gesture
  // ========================================================================

  private startPanGesture(touches: TouchPoint[]): void {
    const gestureId = 'pan';
    const now = performance.now();

    const gesture: Gesture = {
      type: 'pan',
      id: touches[0].id,
      startTime: now,
      startPosition: {
        x: touches.reduce((sum, t) => sum + t.x, 0) / touches.length,
        y: touches.reduce((sum, t) => sum + t.y, 0) / touches.length
      },
      points: touches,
      active: true
    };

    this.activeGestures.set(gestureId, gesture);
    this.gestureStartTime.set(gestureId, now);
  }

  private updatePanGesture(touches: TouchPoint[]): void {
    const gesture = this.activeGestures.get('pan');
    if (!gesture || !gesture.active) {
      return;
    }

    const currentPosition = {
      x: touches.reduce((sum, t) => sum + t.x, 0) / touches.length,
      y: touches.reduce((sum, t) => sum + t.y, 0) / touches.length
    };

    gesture.endPosition = currentPosition;
    gesture.points = touches;

    // Check if pan threshold is met
    const distance = this.getDistance(gesture.startPosition, currentPosition);
    if (distance >= this.config.panThreshold) {
      this.emitGestureUpdate(gesture, this.calculatePanConfidence(gesture, distance));
    }
  }

  private completePanGesture(): void {
    const gesture = this.activeGestures.get('pan');
    if (!gesture || !gesture.active) {
      return;
    }

    gesture.active = false;

    // Calculate distance
    if (gesture.endPosition && gesture.startPosition) {
      gesture.distance = this.getDistance(gesture.startPosition, gesture.endPosition);
    }

    this.emitGestureEnd(gesture, this.calculatePanConfidence(gesture, gesture.distance || 0));
  }

  private calculatePanConfidence(gesture: Gesture, distance: number): number {
    return Math.min(distance / 100, 1.0);
  }

  // ========================================================================
  // Gesture Lifecycle
  // ========================================================================

  private updateGestureLifecycle(now: number): void {
    // Check for long press
    this.activeGestures.forEach((gesture, id) => {
      if (gesture.type === 'tap') {
        const duration = now - gesture.startTime;
        if (duration >= this.config.longPressDelay) {
          // Convert tap to long press
          gesture.type = 'long-press';
          gesture.active = true;
          this.emitGestureStart(gesture, 1.0);
        } else if (duration >= 200) {
          // Complete tap if it's been at least 200ms and didn't become long-press
          this.completeTapGesture();
        }
      }
    });
  }

  private checkGestureCompletion(now: number): void {
    // Gesture completion is handled in onTouchEnd
  }

  // ========================================================================
  // Event Emission
  // ========================================================================

  private emitGestureStart(gesture: Gesture, confidence: number): void {
    const eventData: GestureEventData = {
      type: gesture.type,
      gesture,
      confidence,
      timestamp: performance.now()
    };

    this.eventEmitter.emit('input:gesture:start', eventData);
  }

  private emitGestureUpdate(gesture: Gesture, confidence: number): void {
    const eventData: GestureEventData = {
      type: gesture.type,
      gesture,
      confidence,
      timestamp: performance.now()
    };

    this.eventEmitter.emit('input:gesture:update', eventData);
  }

  private emitGestureEnd(gesture: Gesture, confidence: number): void {
    const eventData: GestureEventData = {
      type: gesture.type,
      gesture,
      confidence,
      timestamp: performance.now()
    };

    this.eventEmitter.emit('input:gesture:end', eventData);
  }

  // ========================================================================
  // Utility Methods
  // ========================================================================

  private calculateVelocity(points: TouchPoint[]): { x: number; y: number } {
    if (points.length < 2) {
      return { x: 0, y: 0 };
    }

    const first = points[0];
    const last = points[points.length - 1];
    const duration = last.timestamp - first.timestamp;

    return {
      x: (last.x - first.x) / duration,
      y: (last.y - first.y) / duration
    };
  }

  private getDistance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  }

  // ========================================================================
  // Public API
  // ========================================================================

  getActiveGestures(): Map<string, Gesture> {
    return new Map(this.activeGestures);
  }

  getActiveGesture(type: GestureType): Gesture | undefined {
    return this.activeGestures.get(type);
  }

  cancelGesture(id: string): void {
    const gesture = this.activeGestures.get(id);
    if (gesture) {
      gesture.active = false;
      this.emitGestureEnd(gesture, 0);
      this.activeGestures.delete(id);
    }
  }

  reset(): void {
    this.activeGestures.clear();
    this.gestureStartTime.clear();
    this.gestureStartPoints.clear();
    this.gestureHistory.clear();
    this.lastTapTime = 0;
    this.lastTapPosition = null;
  }

  // ========================================================================
  // Configuration
  // ========================================================================

  updateConfig(updates: Partial<GestureConfig>): void {
    this.config = { ...this.config, ...updates };

    this.eventEmitter.emit('input:gesture:config-changed', {
      config: this.config,
      timestamp: performance.now()
    });
  }

  getConfig(): GestureConfig {
    return { ...this.config };
  }
}
