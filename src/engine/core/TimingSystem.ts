/**
 * Timing System - High-resolution timing and performance tracking
 * Provides sub-millisecond precision for delta time calculation and FPS monitoring
 */

import type {
  TimingState,
  PerformanceMetrics,
  FPSStats,
  TIMING_PRECISION
} from './GameLoopTypes';
import { TIMING_PRECISION, PERFORMANCE_THRESHOLDS } from './GameLoopTypes';

export class TimingSystem {
  private state: TimingState = {
    currentTime: 0,
    previousTime: 0,
    accumulator: 0,
    frameNumber: 0,
    isActive: false
  };

  private fpsStats: FPSStats = {
    current: 0,
    average: 0,
    minimum: Infinity,
    maximum: 0,
    sampleCount: 0
  };

  private frameTimes: number[] = [];
  private maxFrameSamples = 60;

  private droppedFrames = 0;
  private minFrameTime = Infinity;
  private maxFrameTime = 0;

  /**
   * Initialize timing system
   */
  initialize(): void {
    this.reset();
    this.state.currentTime = this.getHighResolutionTime();
    this.state.previousTime = this.state.currentTime;
    this.state.isActive = true;
  }

  /**
   * Reset timing system state
   */
  reset(): void {
    this.state = {
      currentTime: 0,
      previousTime: 0,
      accumulator: 0,
      frameNumber: 0,
      isActive: false
    };

    this.resetPerformanceMetrics();
  }

  /**
   * Update timing and calculate delta time
   * @returns Delta time in milliseconds
   */
  update(): number {
    if (!this.state.isActive) {
      this.initialize();
    }

    // Store previous time
    this.state.previousTime = this.state.currentTime;

    // Get current high-resolution time
    this.state.currentTime = this.getHighResolutionTime();

    // Calculate delta time in milliseconds
    const deltaTime = (this.state.currentTime - this.state.previousTime) * TIMING_PRECISION.NS_TO_MS;

    // Update accumulator for fixed timestep
    this.state.accumulator += deltaTime;

    // Update frame number
    this.state.frameNumber++;

    // Update performance metrics
    this.updatePerformanceMetrics(deltaTime);

    // Update FPS stats
    this.updateFPSStats(deltaTime);

    return deltaTime;
  }

  /**
   * Get current delta time in milliseconds
   */
  getDeltaTime(): number {
    return this.state.accumulator;
  }

  /**
   * Get fixed timestep from accumulator
   */
  consumeFixedTimestep(fixedDeltaTimeMS: number): number {
    if (this.state.accumulator >= fixedDeltaTimeMS) {
      const delta = fixedDeltaTimeMS;
      this.state.accumulator -= fixedDeltaTimeMS;
      return delta;
    }
    return 0;
  }

  /**
   * Check if we have enough accumulated time for an update
   */
  shouldUpdate(fixedDeltaTimeMS: number): boolean {
    return this.state.accumulator >= fixedDeltaTimeMS;
  }

  /**
   * Get current time in milliseconds
   */
  getCurrentTime(): number {
    return this.state.currentTime * TIMING_PRECISION.NS_TO_MS;
  }

  /**
   * Get high-resolution timestamp in nanoseconds
   */
  private getHighResolutionTime(): number {
    // Use performance.now() if available, otherwise use Date.now()
    if (typeof performance !== 'undefined' && performance.now) {
      return performance.now() * 1000000; // Convert to nanoseconds
    }
    return Date.now() * 1000000;
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(deltaTime: number): void {
    // Update min/max frame times
    if (deltaTime < this.minFrameTime) {
      this.minFrameTime = deltaTime;
    }
    if (deltaTime > this.maxFrameTime) {
      this.maxFrameTime = deltaTime;

      // Check for dropped frame
      if (deltaTime > PERFORMANCE_THRESHOLDS.DROPPED_FRAME_THRESHOLD) {
        this.droppedFrames++;
      }
    }

    // Store frame time in circular buffer
    this.frameTimes.push(deltaTime);
    if (this.frameTimes.length > this.maxFrameSamples) {
      this.frameTimes.shift();
    }
  }

  /**
   * Update FPS statistics
   */
  private updateFPSStats(deltaTime: number): void {
    if (deltaTime <= 0) return;

    const fps = 1000 / deltaTime;

    // Update current FPS
    this.fpsStats.current = fps;

    // Update running average
    if (this.fpsStats.sampleCount === 0) {
      this.fpsStats.average = fps;
    } else {
      this.fpsStats.average = (this.fpsStats.average * this.fpsStats.sampleCount + fps) /
        (this.fpsStats.sampleCount + 1);
    }

    // Update min/max
    if (fps < this.fpsStats.minimum) {
      this.fpsStats.minimum = fps;
    }
    if (fps > this.fpsStats.maximum) {
      this.fpsStats.maximum = fps;
    }

    this.fpsStats.sampleCount++;
  }

  /**
   * Get current FPS
   */
  getCurrentFPS(): number {
    return this.fpsStats.current;
  }

  /**
   * Get average FPS
   */
  getAverageFPS(): number {
    return this.fpsStats.average;
  }

  /**
   * Get minimum FPS
   */
  getMinFPS(): number {
    return this.fpsStats.minimum === Infinity ? 0 : this.fpsStats.minimum;
  }

  /**
   * Get maximum FPS
   */
  getMaxFPS(): number {
    return this.fpsStats.maximum;
  }

  /**
   * Get frame time statistics
   */
  getFrameTimeStats(): { min: number; max: number; average: number } {
    if (this.frameTimes.length === 0) {
      return { min: 0, max: 0, average: 0 };
    }

    const sum = this.frameTimes.reduce((a, b) => a + b, 0);
    return {
      min: this.minFrameTime,
      max: this.maxFrameTime,
      average: sum / this.frameTimes.length
    };
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    return {
      fps: this.fpsStats.current,
      averageFPS: this.fpsStats.average,
      frameTime: this.frameTimes.length > 0 ? this.frameTimes[this.frameTimes.length - 1] : 0,
      deltaTime: this.state.accumulator,
      maxFrameTime: this.maxFrameTime,
      minFrameTime: this.minFrameTime === Infinity ? 0 : this.minFrameTime,
      droppedFrames: this.droppedFrames,
      frameCount: this.state.frameNumber,
      timestamp: this.getCurrentTime()
    };
  }

  /**
   * Get frame number
   */
  getFrameNumber(): number {
    return this.state.frameNumber;
  }

  /**
   * Get number of dropped frames
   */
  getDroppedFrames(): number {
    return this.droppedFrames;
  }

  /**
   * Get drop rate as percentage
   */
  getDropRate(): number {
    if (this.state.frameNumber === 0) return 0;
    return (this.droppedFrames / this.state.frameNumber) * 100;
  }

  /**
   * Reset performance metrics
   */
  resetPerformanceMetrics(): void {
    this.frameTimes = [];
    this.droppedFrames = 0;
    this.minFrameTime = Infinity;
    this.maxFrameTime = 0;

    this.fpsStats = {
      current: 0,
      average: 0,
      minimum: Infinity,
      maximum: 0,
      sampleCount: 0
    };
  }

  /**
   * Check if performance is within acceptable range
   */
  isPerformanceGood(): boolean {
    return this.fpsStats.current >= PERFORMANCE_THRESHOLDS.GOOD_FPS;
  }

  /**
   * Check if frame was dropped
   */
  isFrameDropped(deltaTime: number): boolean {
    return deltaTime > PERFORMANCE_THRESHOLDS.DROPPED_FRAME_THRESHOLD;
  }

  /**
   * Get timing precision info
   */
  getTimingPrecision(): { hasHighResolution: boolean; source: string } {
    if (typeof performance !== 'undefined' && performance.now) {
      return {
        hasHighResolution: true,
        source: 'performance.now()'
      };
    }
    return {
      hasHighResolution: false,
      source: 'Date.now()'
    };
  }

  /**
   * Activate timing system
   */
  activate(): void {
    this.state.isActive = true;
  }

  /**
   * Deactivate timing system
   */
  deactivate(): void {
    this.state.isActive = false;
  }

  /**
   * Check if timing system is active
   */
  isActive(): boolean {
    return this.state.isActive;
  }

  /**
   * Get timing state snapshot
   */
  getState(): Readonly<TimingState> {
    return { ...this.state };
  }

  /**
   * Get timing constants
   */
  getConstants(): typeof TIMING_PRECISION {
    return { ...TIMING_PRECISION };
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.reset();
  }
}
