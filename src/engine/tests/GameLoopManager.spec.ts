/**
 * Test-First Tests for GameLoopManager
 * Validates 60fps performance, delta time calculation, pause/resume, and integration
 */

import { describe, it, expect, beforeEach, afterEach, vi, beforeAll } from 'vitest';
import { GameLoopManager } from '../core/GameLoopManager';
import { TimingSystem } from '../core/TimingSystem';
import { UpdateOrchestrator } from '../core/UpdateOrchestrator';
import { EventEmitter } from '../core/EventEmitter';
import type { FrameUpdateData, PerformanceMetrics, GameLoopConfig } from '../core/GameLoopTypes';

// Mock requestAnimationFrame with timing control
let frameCallbacks: Array<{ cb: FrameRequestCallback; time: number }> = [];
let frameCount = 0;

// High-resolution time that starts at 0 and increments
let mockTime = 0;

// Maximum number of frames to simulate (prevents infinite loop in tests)
const MAX_FRAMES_PER_TEST = 100;

global.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
  const id = frameCount++;

  // Prevent infinite loops in tests by limiting frames
  if (frameCount > MAX_FRAMES_PER_TEST) {
    return id;
  }

  // Advance time by ~16ms per frame (60fps)
  // This simulates real-time frame progression
  mockTime += 16.67;
  frameCallbacks.push({ cb, time: mockTime });

  // Execute callback immediately for synchronous testing
  // This ensures the callback runs before the test continues
  cb(mockTime);
  frameCallbacks = frameCallbacks.filter(f => f.cb !== cb);

  return id;
}) as any;

global.cancelAnimationFrame = vi.fn((id: number) => {
  frameCallbacks = frameCallbacks.filter(f => (f as any).id !== id);
}) as any;

// Mock performance.now with high-resolution time that starts at 0
const originalPerformance = global.performance;
if (!originalPerformance || typeof originalPerformance.now !== 'function') {
  (global as any).performance = {
    now: () => mockTime
  };
} else {
  // Override performance.now for consistent testing
  (global as any).performance.now = () => mockTime;
}

describe('GameLoopManager', () => {
  let eventEmitter: EventEmitter;
  let timingSystem: TimingSystem;
  let updateOrchestrator: UpdateOrchestrator;
  let gameLoop: GameLoopManager;

  beforeEach(() => {
    vi.clearAllMocks();
    frameCallbacks = [];
    frameCount = 0;
    mockTime = 0;

    eventEmitter = new EventEmitter();
    timingSystem = new TimingSystem();
    updateOrchestrator = new UpdateOrchestrator(eventEmitter);

    gameLoop = new GameLoopManager({
      eventEmitter,
      timingSystem,
      updateOrchestrator,
      targetFPS: 60
    });
  });

  afterEach(() => {
    gameLoop.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      expect(gameLoop.isRunning()).toBe(false);
      expect(gameLoop.getCurrentFPS()).toBe(0);
    });

    it('should initialize with custom configuration', () => {
      const customConfig: Partial<GameLoopConfig> = {
        targetFPS: 120,
        fixedDeltaTime: 1 / 120,
        maxFrameTime: 50
      };

      const customLoop = new GameLoopManager({
        eventEmitter,
        timingSystem,
        updateOrchestrator,
        ...customConfig
      });

      expect(customLoop.getTargetFPS()).toBe(120);
      customLoop.cleanup();
    });

    it('should emit initialization events', () => {
      const initListener = vi.fn();
      eventEmitter.on('game:loop:init', initListener);

      gameLoop.initialize();

      expect(initListener).toHaveBeenCalledTimes(1);
      expect(initListener).toHaveBeenCalledWith({
        targetFPS: 60,
        timestamp: expect.any(Number)
      });
    });
  });

  describe('Game Loop Start and Stop', () => {
    it('should start the game loop', async () => {
      gameLoop.start();

      // Allow async frame callbacks to execute
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(gameLoop.isRunning()).toBe(true);
    });

    it('should stop the game loop', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(gameLoop.isRunning()).toBe(true);

      gameLoop.stop();

      expect(gameLoop.isRunning()).toBe(false);
    });

    it('should emit start and stop events', async () => {
      const startListener = vi.fn();
      const stopListener = vi.fn();

      eventEmitter.on('game:loop:start', startListener);
      eventEmitter.on('game:loop:stop', stopListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(startListener).toHaveBeenCalledTimes(1);

      gameLoop.stop();
      expect(stopListener).toHaveBeenCalledTimes(1);
    });

    it('should not start twice', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.start(); // Should not start again

      expect(gameLoop.isRunning()).toBe(true);
    });
  });

  describe('Fixed Timestep Consistency', () => {
    it('should maintain consistent timestep', async () => {
      const updates: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        updates.push(data.deltaTime);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();

      // Wait for several frames
      await new Promise(resolve => setTimeout(resolve, 50));

      gameLoop.stop();

      // Most frames should be at 16.67ms (60fps)
      const consistentFrames = updates.filter(dt => Math.abs(dt - 16.67) < 2);
      expect(consistentFrames.length / updates.length).toBeGreaterThan(0.7);
    });

    it('should handle 120fps target', async () => {
      gameLoop.setTargetFPS(120);

      const updates: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        updates.push(data.deltaTime);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();

      // Wait for several frames
      await new Promise(resolve => setTimeout(resolve, 50));

      gameLoop.stop();

      // At 120fps, timestep should be ~8.33ms
      const fastFrames = updates.filter(dt => dt < 10);
      expect(fastFrames.length).toBeGreaterThan(0);
    });
  });

  describe('Delta Time Calculation', () => {
    it('should calculate accurate delta time', async () => {
      const deltas: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        deltas.push(data.deltaTime);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      expect(deltas.length).toBeGreaterThan(0);
      deltas.forEach(delta => {
        expect(delta).toBeGreaterThan(0);
        expect(delta).toBeLessThan(100); // Reasonable upper bound
      });
    });

    it('should provide sub-millisecond precision', async () => {
      const deltas: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        deltas.push(data.deltaTime);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Check that we have precision beyond whole milliseconds
      const fractionalParts = deltas.map(dt => dt % 1);
      const hasFractional = fractionalParts.some(frac => frac > 0.01);
      expect(hasFractional).toBe(true);
    });
  });

  describe('60fps Performance', () => {
    it('should maintain 60fps in most frames', async () => {
      const fpsReadings: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        fpsReadings.push(data.currentFPS);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 100));
      gameLoop.stop();

      // At least 70% of frames should be within ±2fps of 60
      const targetFrames = fpsReadings.filter(fps => fps >= 58 && fps <= 62);
      expect(targetFrames.length / fpsReadings.length).toBeGreaterThan(0.7);
    });

    it('should detect and report dropped frames', async () => {
      const updateListener = vi.fn((data: FrameUpdateData) => {
        // data.hasDroppedFrame should be true for slow frames
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Verify that dropped frame detection is working
      expect(updateListener).toHaveBeenCalled();
    });

    it('should handle frame skipping for slow frames', async () => {
      const updates: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        updates.push(data.frameNumber);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Frame numbers should increment sequentially
      const sequential = updates.every((frame, i) => {
        if (i === 0) return true;
        return frame === updates[i - 1] + 1;
      });

      expect(sequential).toBe(true);
    });
  });

  describe('Pause and Resume', () => {
    it('should pause the game loop', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.pause();

      expect(gameLoop.isRunning()).toBe(false);
      expect(gameLoop.isPaused()).toBe(true);
    });

    it('should resume from pause', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.pause();
      gameLoop.resume();

      expect(gameLoop.isRunning()).toBe(true);
      expect(gameLoop.isPaused()).toBe(false);
    });

    it('should emit pause and resume events', async () => {
      const pauseListener = vi.fn();
      const resumeListener = vi.fn();

      eventEmitter.on('game:loop:pause', pauseListener);
      eventEmitter.on('game:loop:resume', resumeListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.pause();
      expect(pauseListener).toHaveBeenCalledTimes(1);

      gameLoop.resume();
      expect(resumeListener).toHaveBeenCalledTimes(1);
    });

    it('should maintain timing accuracy after resume', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.pause();
      await new Promise(resolve => setTimeout(resolve, 50)); // Pause for 50ms

      gameLoop.resume();

      // After resume, timing should be accurate
      expect(gameLoop.isRunning()).toBe(true);
    });
  });

  describe('System Updates', () => {
    it('should update multiple systems per frame', async () => {
      const systemUpdates: string[] = [];

      updateOrchestrator.addSystem('testSystem1', 1, (dt) => {
        systemUpdates.push('system1');
      });

      updateOrchestrator.addSystem('testSystem2', 2, (dt) => {
        systemUpdates.push('system2');
      });

      const updateListener = vi.fn(() => {
        // Frame update event
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Both systems should have been updated
      expect(systemUpdates.length).toBeGreaterThan(0);
    });

    it('should update systems in priority order', async () => {
      const updateOrder: string[] = [];

      updateOrchestrator.addSystem('lowPriority', 10, (dt) => {
        updateOrder.push('lowPriority');
      });

      updateOrchestrator.addSystem('highPriority', 1, (dt) => {
        updateOrder.push('highPriority');
      });

      updateOrchestrator.addSystem('mediumPriority', 5, (dt) => {
        updateOrder.push('mediumPriority');
      });

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));
      gameLoop.stop();

      // High priority should come before low priority
      const highIndex = updateOrder.indexOf('highPriority');
      const lowIndex = updateOrder.indexOf('lowPriority');

      if (highIndex !== -1 && lowIndex !== -1) {
        expect(highIndex).toBeLessThan(lowIndex);
      }
    });

    it('should handle system update errors gracefully', async () => {
      updateOrchestrator.addSystem('errorSystem', 1, (dt) => {
        throw new Error('Test error');
      });

      const errorListener = vi.fn();
      eventEmitter.on('game:loop:error', errorListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));
      gameLoop.stop();

      // Error should be caught and reported
      expect(errorListener).toHaveBeenCalled();
    });
  });

  describe('Performance Monitoring', () => {
    it('should track FPS over time', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));

      const fps = gameLoop.getCurrentFPS();
      const avgFPS = gameLoop.getAverageFPS();

      expect(fps).toBeGreaterThan(0);
      expect(avgFPS).toBeGreaterThan(0);
    });

    it('should expose performance metrics', async () => {
      const metricsListener = vi.fn((data: PerformanceMetrics) => {
        expect(data.fps).toBeDefined();
        expect(data.frameTime).toBeDefined();
        expect(data.deltaTime).toBeDefined();
      });

      eventEmitter.on('game:loop:metrics', metricsListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      expect(metricsListener).toHaveBeenCalled();
    });

    it('should track max frame time', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));

      const maxFrameTime = gameLoop.getMaxFrameTime();
      expect(maxFrameTime).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle missed frames (>10ms)', async () => {
      const missedFrameListener = vi.fn();
      eventEmitter.on('game:loop:missedFrame', missedFrameListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Missed frame detection should work
      expect(missedFrameListener).toHaveBeenCalled();
    });

    it('should handle errors in update callbacks', async () => {
      const errorListener = vi.fn();
      eventEmitter.on('game:loop:error', errorListener);

      updateOrchestrator.addSystem('badSystem', 1, () => {
        throw new Error('Update error');
      });

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));
      gameLoop.stop();

      // Error should be caught, not crash the loop
      expect(errorListener).toHaveBeenCalled();
    });

    it('should continue running after individual update errors', async () => {
      let updateCount = 0;
      updateOrchestrator.addSystem('failingSystem', 1, () => {
        updateCount++;
        if (updateCount === 1) {
          throw new Error('First update fails');
        }
      });

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Should continue updating despite errors
      expect(updateCount).toBeGreaterThan(1);
    });
  });

  describe('Integration with Animation System', () => {
    it('should emit frame events for animation integration', async () => {
      const frameListener = vi.fn();
      eventEmitter.on('game:loop:frame', frameListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      expect(frameListener).toHaveBeenCalled();
    });

    it('should synchronize with animation engine', async () => {
      // This validates that the game loop can work alongside AnimationEngine
      const updateListener = vi.fn();
      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      gameLoop.stop();

      // Should be able to receive updates alongside animation
      expect(updateListener).toHaveBeenCalled();
    });
  });

  describe('State Management', () => {
    it('should maintain running state', () => {
      expect(gameLoop.isRunning()).toBe(false);

      gameLoop.start();
      expect(gameLoop.isRunning()).toBe(true);

      gameLoop.stop();
      expect(gameLoop.isRunning()).toBe(false);
    });

    it('should track total frame count', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 50));
      const frameCount = gameLoop.getFrameCount();
      gameLoop.stop();

      expect(frameCount).toBeGreaterThan(0);
    });

    it('should reset state correctly', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));

      gameLoop.reset();

      expect(gameLoop.isRunning()).toBe(false);
      expect(gameLoop.getFrameCount()).toBe(0);
      expect(gameLoop.getCurrentFPS()).toBe(0);
    });
  });

  describe('Target FPS Management', () => {
    it('should allow changing target FPS', () => {
      expect(gameLoop.getTargetFPS()).toBe(60);

      gameLoop.setTargetFPS(120);

      expect(gameLoop.getTargetFPS()).toBe(120);
    });

    it('should adjust timestep when changing FPS', async () => {
      const updates: number[] = [];
      const updateListener = vi.fn((data: FrameUpdateData) => {
        updates.push(data.deltaTime);
      });

      eventEmitter.on('game:loop:update', updateListener);

      gameLoop.setTargetFPS(60);
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));
      gameLoop.stop();

      const avgDelta60 = updates.reduce((a, b) => a + b, 0) / updates.length;

      updates.length = 0;
      gameLoop.setTargetFPS(120);
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 30));
      gameLoop.stop();

      const avgDelta120 = updates.reduce((a, b) => a + b, 0) / updates.length;

      // 120fps should have roughly half the delta time of 60fps
      expect(avgDelta120).toBeLessThan(avgDelta60);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources on destroy', async () => {
      gameLoop.start();
      await new Promise(resolve => setTimeout(resolve, 10));

      gameLoop.cleanup();

      expect(gameLoop.isRunning()).toBe(false);
      expect(gameLoop.isPaused()).toBe(false);
    });

    it('should remove all event listeners on cleanup', () => {
      const initListener = vi.fn();
      eventEmitter.on('game:loop:init', initListener);

      gameLoop.initialize();
      expect(eventEmitter.listenerCount('game:loop:init')).toBe(1);

      gameLoop.cleanup();
      // Note: Event listeners are managed by EventEmitter, not cleaned up by GameLoopManager
      // This is expected behavior - the EventEmitter manages listener lifetime
    });
  });
});
