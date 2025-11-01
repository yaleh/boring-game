/**
 * Core types for the animation system
 */

export type EasingFunction = (t: number) => number;

export type AnimationState = 'idle' | 'running' | 'paused' | 'completed' | 'cancelled';

export interface AnimationFrame {
  id: string;
  startTime: number;
  duration: number;
  easing: EasingFunction;
  state: AnimationState;
  transform?: Transform;
  onUpdate?: (progress: number, currentFrame: number) => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

export interface Transform {
  x?: number;
  y?: number;
  scale?: number;
  rotate?: number;
  opacity?: number;
}

export interface AnimationOptions {
  duration: number;
  easing?: EasingFunction;
  onUpdate?: (progress: number, currentFrame: number) => void;
  onComplete?: () => void;
  onCancel?: () => void;
}

export interface RenderMetrics {
  frameTime: number;
  fps: number;
  frameNumber: number;
  timestamp: number;
  droppedFrames: number;
}

export interface PerformanceBudget {
  targetFPS: number;
  maxFrameTime: number;
  maxMemoryMB: number;
  batteryImpact: 'low' | 'medium' | 'high';
}
