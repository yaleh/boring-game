/**
 * GameLoopManager - Main loop orchestrator with fixed timestep
 * Maintains 60fps performance and integrates with existing animation system
 */

import type {
  GameLoopConfig,
  FrameUpdateData,
  PerformanceMetrics,
  GameLoopEventData,
  DEFAULT_GAME_LOOP_CONFIG
} from './GameLoopTypes';
import { DEFAULT_GAME_LOOP_CONFIG, PERFORMANCE_THRESHOLDS } from './GameLoopTypes';
import type { EventEmitter } from './EventEmitter';
import { TimingSystem } from './TimingSystem';
import { UpdateOrchestrator } from './UpdateOrchestrator';

export class GameLoopManager {
  private animationFrameId: number | null = null;
  private _isRunning = false;
  private _isPaused = false;
  private config: GameLoopConfig;
  private frameCount = 0;

  private maxFrameTime = 0;

  constructor(
    private dependencies: {
      eventEmitter: EventEmitter;
      timingSystem: TimingSystem;
      updateOrchestrator: UpdateOrchestrator;
      targetFPS?: number;
      fixedDeltaTime?: number;
      maxFrameTime?: number;
      maxUpdateFrameTime?: number;
      maxUpdatesPerFrame?: number;
      useFixedTimestep?: boolean;
    }
  ) {
    this.config = {
      targetFPS: dependencies.targetFPS ?? DEFAULT_GAME_LOOP_CONFIG.targetFPS,
      fixedDeltaTime:
        dependencies.fixedDeltaTime ?? DEFAULT_GAME_LOOP_CONFIG.fixedDeltaTime,
      maxFrameTime: dependencies.maxFrameTime ?? DEFAULT_GAME_LOOP_CONFIG.maxFrameTime,
      maxUpdateFrameTime:
        dependencies.maxUpdateFrameTime ?? DEFAULT_GAME_LOOP_CONFIG.maxUpdateFrameTime,
      maxUpdatesPerFrame:
        dependencies.maxUpdatesPerFrame ?? DEFAULT_GAME_LOOP_CONFIG.maxUpdatesPerFrame,
      useFixedTimestep: dependencies.useFixedTimestep ?? DEFAULT_GAME_LOOP_CONFIG.useFixedTimestep
    };

    // Calculate fixed timestep from target FPS
    this.config.fixedDeltaTime = 1000 / this.config.targetFPS;

    // Initialize timing system
    this.dependencies.timingSystem.initialize();
  }

  /**
   * Initialize the game loop
   */
  initialize(): void {
    // Emit initialization event
    this.dependencies.eventEmitter.emit('game:loop:init', {
      targetFPS: this.config.targetFPS,
      timestamp: this.dependencies.timingSystem.getCurrentTime()
    } as GameLoopEventData['game:loop:init']);
  }

  /**
   * Start the game loop
   */
  start(): void {
    if (this._isRunning) {
      return; // Already running
    }

    this._isRunning = true;
    this._isPaused = false;
    this.frameCount = 0;
    this.maxFrameTime = 0;

    // Initialize timing if not already done
    if (!this.dependencies.timingSystem.isActive()) {
      this.dependencies.timingSystem.initialize();
    }

    // Emit start event
    this.dependencies.eventEmitter.emit('game:loop:start', {
      frameNumber: this.frameCount,
      timestamp: this.dependencies.timingSystem.getCurrentTime()
    } as GameLoopEventData['game:loop:start']);

    // Start the render loop
    this.startRenderLoop();
  }

  /**
   * Stop the game loop
   */
  stop(): void {
    if (!this._isRunning) {
      return;
    }

    this._isRunning = false;
    this._isPaused = false;

    // Cancel animation frame
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Emit stop event
    this.dependencies.eventEmitter.emit('game:loop:stop', {
      frameNumber: this.frameCount,
      timestamp: this.dependencies.timingSystem.getCurrentTime(),
      totalFrames: this.frameCount
    } as GameLoopEventData['game:loop:stop']);
  }

  /**
   * Pause the game loop
   */
  pause(): void {
    if (!this._isRunning || this._isPaused) {
      return;
    }

    this._isPaused = true;
    this._isRunning = false;

    // Cancel animation frame
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Emit pause event
    this.dependencies.eventEmitter.emit('game:loop:pause', {
      frameNumber: this.frameCount,
      timestamp: this.dependencies.timingSystem.getCurrentTime()
    } as GameLoopEventData['game:loop:pause']);
  }

  /**
   * Resume the game loop
   */
  resume(): void {
    if (!this._isPaused) {
      return;
    }

    this._isPaused = false;
    this._isRunning = true;

    // Emit resume event
    this.dependencies.eventEmitter.emit('game:loop:resume', {
      frameNumber: this.frameCount,
      timestamp: this.dependencies.timingSystem.getCurrentTime()
    } as GameLoopEventData['game:loop:resume']);

    // Restart render loop
    this.startRenderLoop();
  }

  /**
   * Reset the game loop state
   */
  reset(): void {
    this.stop();
    this.dependencies.timingSystem.reset();
    this.frameCount = 0;
    this.maxFrameTime = 0;
  }

  /**
   * Check if game loop is running
   */
  isRunning(): boolean {
    return this._isRunning;
  }

  /**
   * Check if game loop is paused
   */
  isPaused(): boolean {
    return this._isPaused;
  }

  /**
   * Get current FPS
   */
  getCurrentFPS(): number {
    return this.dependencies.timingSystem.getCurrentFPS();
  }

  /**
   * Get average FPS
   */
  getAverageFPS(): number {
    return this.dependencies.timingSystem.getAverageFPS();
  }

  /**
   * Get target FPS
   */
  getTargetFPS(): number {
    return this.config.targetFPS;
  }

  /**
   * Set target FPS
   */
  setTargetFPS(fps: number): void {
    this.config.targetFPS = fps;
    this.config.fixedDeltaTime = 1000 / fps;

    // Emit event
    this.dependencies.eventEmitter.emit('game:loop:targetFPSChanged', {
      targetFPS: fps
    });
  }

  /**
   * Get frame count
   */
  getFrameCount(): number {
    return this.frameCount;
  }

  /**
   * Get max frame time
   */
  getMaxFrameTime(): number {
    return this.maxFrameTime;
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): PerformanceMetrics {
    return this.dependencies.timingSystem.getPerformanceMetrics();
  }

  /**
   * Get timing system
   */
  getTimingSystem(): TimingSystem {
    return this.dependencies.timingSystem;
  }

  /**
   * Get update orchestrator
   */
  getUpdateOrchestrator(): UpdateOrchestrator {
    return this.dependencies.updateOrchestrator;
  }

  /**
   * Get configuration
   */
  getConfig(): Readonly<GameLoopConfig> {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(partialConfig: Partial<GameLoopConfig>): void {
    this.config = {
      ...this.config,
      ...partialConfig
    };
  }

  /**
   * Start the render loop using requestAnimationFrame
   */
  private startRenderLoop(): void {
    const render = (currentTime: number) => {
      // Check if we should continue BEFORE processing the frame
      if (!this._isRunning || this._isPaused) {
        return;
      }

      try {
        // Update timing and get delta time
        const deltaTime = this.dependencies.timingSystem.update();

        // Process frame with fixed timestep
        this.processFrame(deltaTime);

        // Schedule next frame only if still running
        if (this._isRunning && !this._isPaused) {
          this.animationFrameId = requestAnimationFrame(render);
        }
      } catch (error) {
        // Emit error event
        this.dependencies.eventEmitter.emit('game:loop:error', {
          frameNumber: this.frameCount,
          error: error as Error,
          context: 'render loop'
        } as GameLoopEventData['game:loop:error']);

        console.error('Error in game loop:', error);

        // Schedule next frame even after error (if still running)
        if (this._isRunning && !this._isPaused) {
          this.animationFrameId = requestAnimationFrame(render);
        }
      }
    };

    this.animationFrameId = requestAnimationFrame(render);
  }

  /**
   * Process a single frame
   */
  private processFrame(deltaTime: number): void {
    this.frameCount++;
    this.maxFrameTime = Math.max(this.maxFrameTime, deltaTime);

    // Check for dropped frame
    const hasDroppedFrame = deltaTime > PERFORMANCE_THRESHOLDS.DROPPED_FRAME_THRESHOLD;

    if (hasDroppedFrame) {
      this.dependencies.eventEmitter.emit('game:loop:missedFrame', {
        frameNumber: this.frameCount,
        frameTime: deltaTime,
        threshold: PERFORMANCE_THRESHOLDS.DROPPED_FRAME_THRESHOLD
      } as GameLoopEventData['game:loop:missedFrame']);
    }

    // Update systems with fixed timestep if enabled
    if (this.config.useFixedTimestep) {
      let updates = 0;
      const fixedDeltaTime = this.config.fixedDeltaTime;

      while (
        this.dependencies.timingSystem.shouldUpdate(fixedDeltaTime) &&
        updates < this.config.maxUpdatesPerFrame
      ) {
        const updateDelta = this.dependencies.timingSystem.consumeFixedTimestep(fixedDeltaTime);

        // Update all systems
        this.dependencies.updateOrchestrator.update(
          updateDelta,
          this._isPaused,
          this.frameCount
        );

        updates++;
      }

      // Prevent spiral of death
      if (updates >= this.config.maxUpdatesPerFrame) {
        // Clear accumulator to catch up
        this.dependencies.timingSystem.update();
        console.warn('Max updates per frame reached, skipping updates');
      }
    } else {
      // Variable timestep update
      this.dependencies.updateOrchestrator.update(deltaTime, this._isPaused, this.frameCount);
    }

    // Emit frame event
    this.dependencies.eventEmitter.emit('game:loop:frame', {
      frameNumber: this.frameCount,
      timestamp: this.dependencies.timingSystem.getCurrentTime()
    } as GameLoopEventData['game:loop:frame']);

    // Emit update event
    const updateData: FrameUpdateData = {
      deltaTime,
      frameNumber: this.frameCount,
      currentFPS: this.getCurrentFPS(),
      hasDroppedFrame,
      metrics: this.getPerformanceMetrics()
    };
    this.dependencies.eventEmitter.emit('game:loop:update', updateData);

    // Emit metrics periodically (e.g., every 10 frames)
    if (this.frameCount % 10 === 0) {
      this.dependencies.eventEmitter.emit('game:loop:metrics', this.getPerformanceMetrics());
    }
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    this.stop();
    this.dependencies.timingSystem.cleanup();
    this.dependencies.updateOrchestrator.clear();
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    isRunning: boolean;
    isPaused: boolean;
    frameCount: number;
    currentFPS: number;
    averageFPS: number;
    maxFrameTime: number;
    targetFPS: number;
    systemCount: number;
  } {
    return {
      isRunning: this._isRunning,
      isPaused: this._isPaused,
      frameCount: this.frameCount,
      currentFPS: this.getCurrentFPS(),
      averageFPS: this.getAverageFPS(),
      maxFrameTime: this.maxFrameTime,
      targetFPS: this.config.targetFPS,
      systemCount: this.dependencies.updateOrchestrator.getSystemCount()
    };
  }
}
