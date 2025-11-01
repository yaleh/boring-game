/**
 * Type definitions for Game Loop System
 * Core types for fixed timestep game loop, timing, and orchestration
 */

export interface GameLoopConfig {
  /** Target frames per second (default: 60) */
  targetFPS: number;

  /** Fixed timestep in seconds (default: 1/60) */
  fixedDeltaTime: number;

  /** Maximum frame time in ms before considering dropped (default: 50ms) */
  maxFrameTime: number;

  /** Maximum frame time in ms to prevent spiral of death (default: 250ms) */
  maxUpdateFrameTime: number;

  /** Maximum updates per frame to prevent spiral of death (default: 5) */
  maxUpdatesPerFrame: number;

  /** Whether to use fixed timestep (default: true) */
  useFixedTimestep: boolean;
}

/**
 * Performance metrics collected during game loop execution
 */
export interface PerformanceMetrics {
  /** Current FPS */
  fps: number;

  /** Average FPS over recent frames */
  averageFPS: number;

  /** Frame render time in milliseconds */
  frameTime: number;

  /** Delta time in milliseconds */
  deltaTime: number;

  /** Maximum frame time recorded */
  maxFrameTime: number;

  /** Minimum frame time recorded */
  minFrameTime: number;

  /** Number of dropped frames */
  droppedFrames: number;

  /** Total frames processed */
  frameCount: number;

  /** Timestamp of last frame */
  timestamp: number;
}

/**
 * Frame update event data
 */
export interface FrameUpdateData {
  /** Delta time in milliseconds */
  deltaTime: number;

  /** Current frame number */
  frameNumber: number;

  /** Current FPS */
  currentFPS: number;

  /** Whether this frame was dropped (>16.67ms at 60fps) */
  hasDroppedFrame: boolean;

  /** Performance metrics snapshot */
  metrics: PerformanceMetrics;
}

/**
 * System update function
 */
export type SystemUpdateFn = (deltaTime: number) => void;

/**
 * Registered system in the update orchestrator
 */
export interface RegisteredSystem {
  /** Unique system identifier */
  id: string;

  /** Update priority (lower numbers = higher priority) */
  priority: number;

  /** Update function */
  updateFn: SystemUpdateFn;

  /** Whether system is enabled */
  enabled: boolean;

  /** Whether to run on paused game loop */
  runWhenPaused: boolean;
}

/**
 * System update event data
 */
export interface SystemUpdateData {
  /** System ID */
  systemId: string;

  /** Delta time passed to system */
  deltaTime: number;

  /** Whether game loop is paused */
  isPaused: boolean;

  /** Frame number */
  frameNumber: number;
}

/**
 * Timing system state
 */
export interface TimingState {
  /** Current high-resolution timestamp */
  currentTime: number;

  /** Previous timestamp */
  previousTime: number;

  /** Delta time accumulator for fixed timestep */
  accumulator: number;

  /** Current frame number */
  frameNumber: number;

  /** Whether timing is active */
  isActive: boolean;
}

/**
 * FPS statistics
 */
export interface FPSStats {
  /** Current FPS */
  current: number;

  /** Average FPS */
  average: number;

  /** Minimum FPS */
  minimum: number;

  /** Maximum FPS */
  maximum: number;

  /** Number of samples used for statistics */
  sampleCount: number;
}

/**
 * Game loop events
 */
export type GameLoopEvent =
  | 'game:loop:init'
  | 'game:loop:start'
  | 'game:loop:stop'
  | 'game:loop:pause'
  | 'game:loop:resume'
  | 'game:loop:update'
  | 'game:loop:frame'
  | 'game:loop:metrics'
  | 'game:loop:missedFrame'
  | 'game:loop:error'
  | 'game:loop:system:update'
  | 'game:loop:system:error';

/**
 * Event data for game loop events
 */
export interface GameLoopEventData {
  'game:loop:init': {
    targetFPS: number;
    timestamp: number;
  };

  'game:loop:start': {
    frameNumber: number;
    timestamp: number;
  };

  'game:loop:stop': {
    frameNumber: number;
    timestamp: number;
    totalFrames: number;
  };

  'game:loop:pause': {
    frameNumber: number;
    timestamp: number;
  };

  'game:loop:resume': {
    frameNumber: number;
    timestamp: number;
  };

  'game:loop:update': FrameUpdateData;

  'game:loop:frame': {
    frameNumber: number;
    timestamp: number;
  };

  'game:loop:metrics': PerformanceMetrics;

  'game:loop:missedFrame': {
    frameNumber: number;
    frameTime: number;
    threshold: number;
  };

  'game:loop:error': {
    frameNumber: number;
    error: Error;
    context: string;
  };

  'game:loop:system:update': SystemUpdateData;

  'game:loop:system:error': {
    frameNumber: number;
    systemId: string;
    error: Error;
  };
}

/**
 * Default configuration
 */
export const DEFAULT_GAME_LOOP_CONFIG: GameLoopConfig = {
  targetFPS: 60,
  fixedDeltaTime: 1 / 60,
  maxFrameTime: 50,
  maxUpdateFrameTime: 250,
  maxUpdatesPerFrame: 5,
  useFixedTimestep: true
};

/**
 * Timing precision for high-resolution timing
 */
export const TIMING_PRECISION = {
  /** Nanosecond conversion factor */
  NS_TO_MS: 1 / 1000000,

  /** Microsecond conversion factor */
  US_TO_MS: 1 / 1000,

  /** Second conversion factor */
  S_TO_MS: 1000,

  /** Frame time at 60fps */
  FRAME_60FPS: 16.67,

  /** Frame time at 120fps */
  FRAME_120FPS: 8.33
};

/**
 * Performance thresholds
 */
export const PERFORMANCE_THRESHOLDS = {
  /** Good FPS threshold */
  GOOD_FPS: 55,

  /** Target FPS for 60fps (with tolerance) */
  TARGET_FPS_MIN: 58,

  /** Target FPS for 60fps (with tolerance) */
  TARGET_FPS_MAX: 62,

  /** Dropped frame threshold in ms */
  DROPPED_FRAME_THRESHOLD: 16.67,

  /** Warning FPS threshold */
  WARNING_FPS: 30,

  /** Critical FPS threshold */
  CRITICAL_FPS: 15
};
