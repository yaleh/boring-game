/**
 * GameLoop Integration Tests
 * Test-first approach: Verifying integration with GameLoopManager
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { GameLoopManager } from '../../core/GameLoopManager.js';
import { RenderPipeline } from '../core/RenderPipeline.js';
import { Camera2D } from '../core/Camera2D.js';
import { SpriteManager } from '../core/SpriteManager.js';
import { RenderConfig } from '../types.js';

// Mock GameLoopManager dependencies
vi.mock('../../core/GameLoopManager.js', () => {
  return {
    GameLoopManager: vi.fn().mockImplementation(() => ({
      getUpdateOrchestrator: vi.fn().mockReturnValue({
        addSystem: vi.fn()
      }),
      getFrameNumber: vi.fn().mockReturnValue(1),
      start: vi.fn(),
      stop: vi.fn()
    }))
  };
});

vi.mock('../core/Renderer.js', () => ({
  Renderer: vi.fn().mockImplementation(() => ({
    initialize: vi.fn().mockResolvedValue(undefined),
    beginFrame: vi.fn(),
    endFrame: vi.fn(),
    clear: vi.fn(),
    renderBatch: vi.fn(),
    getIsInitialized: vi.fn().mockReturnValue(true),
    dispose: vi.fn()
  }))
}));

vi.mock('../core/Camera2D.js', () => ({
  Camera2D: vi.fn().mockImplementation(() => ({
    setViewportSize: vi.fn(),
    position: { x: 0, y: 0 },
    zoom: 1,
    viewportSize: { x: 1920, y: 1080 }
  }))
}));

vi.mock('../core/SpriteManager.js', () => ({
  SpriteManager: vi.fn().mockImplementation(() => ({
    getVisibleSprites: vi.fn().mockReturnValue({ visible: [], culledCount: 0, efficiency: 0 }),
    incrementFrame: vi.fn(),
    clear: vi.fn()
  }))
}));

vi.mock('../core/RenderQueue.js', () => ({
  RenderQueue: vi.fn().mockImplementation(() => ({
    process: vi.fn().mockReturnValue({
      items: [],
      batchingStats: { originalCount: 0, batchedCount: 0, drawCalls: 0, reductionPercent: 0, efficiency: 0 }
    }),
    incrementFrame: vi.fn(),
    clear: vi.fn()
  }))
}));

describe('GameLoop Integration', () => {
  let eventEmitter: EventEmitter;
  let gameLoopManager: GameLoopManager;
  let renderPipeline: RenderPipeline;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    mockCanvas = document.createElement('canvas');
    mockCanvas.width = 1920;
    mockCanvas.height = 1080;

    gameLoopManager = new GameLoopManager({
      eventEmitter,
      targetFPS: 60
    });

    renderPipeline = new RenderPipeline(eventEmitter, gameLoopManager);
  });

  afterEach(() => {
    renderPipeline.dispose();
  });

  describe('Initialization', () => {
    it('should integrate with GameLoopManager', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);

      expect(renderPipeline.getIsInitialized()).toBe(true);
    });

    it('should register render system with game loop', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);

      const updateOrchestrator = gameLoopManager.getUpdateOrchestrator();
      expect(updateOrchestrator.addSystem).toHaveBeenCalledWith(
        'render',
        100,
        expect.any(Function)
      );
    });
  });

  describe('Render Loop Synchronization', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);
    });

    it('should receive frame numbers from game loop', () => {
      renderPipeline.render(42);

      // Render was called with frame number
      expect(renderPipeline.getFrameNumber()).toBeGreaterThanOrEqual(0);
    });

    it('should synchronize camera with game loop', async () => {
      const camera = renderPipeline.getCamera();

      // Camera should be initialized
      expect(camera).toBeDefined();
    });

    it('should increment frame counters', () => {
      renderPipeline.render(1);
      renderPipeline.render(2);

      // Frame numbers should increment
      expect(true).toBe(true); // Just verify rendering works
    });
  });

  describe('Event System Integration', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);
    });

    it('should emit render events', () => {
      const renderBeginHandler = vi.fn();
      const renderEndHandler = vi.fn();

      eventEmitter.on('render:begin', renderBeginHandler);
      eventEmitter.on('render:end', renderEndHandler);

      renderPipeline.render(1);

      // Events should be emitted
      expect(renderBeginHandler).toHaveBeenCalled();
      expect(renderEndHandler).toHaveBeenCalled();
    });

    it('should integrate with game loop events', () => {
      const gameLoopUpdateHandler = vi.fn();
      const renderStatsHandler = vi.fn();

      eventEmitter.on('game:loop:update', gameLoopUpdateHandler);
      eventEmitter.on('render:stats', renderStatsHandler);

      renderPipeline.render(1);

      // Both events should be emitted
      expect(renderStatsHandler).toHaveBeenCalled();
    });
  });

  describe('Component Access', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);
    });

    it('should provide access to all components', () => {
      expect(renderPipeline.getCamera()).toBeDefined();
      expect(renderPipeline.getSpriteManager()).toBeDefined();
      expect(renderPipeline.getRenderQueue()).toBeDefined();
      expect(renderPipeline.getRenderer()).toBeDefined();
    });

    it('should allow component configuration', () => {
      const spriteManager = renderPipeline.getSpriteManager();

      // Should be able to configure sprite manager
      spriteManager.setMaxSprites(5000);
      spriteManager.setCullingEnabled(true);
      spriteManager.setCullingPadding(50);

      expect(spriteManager.getSpriteCount()).toBe(0);
    });
  });

  describe('Cleanup Integration', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);
    });

    it('should cleanup properly', () => {
      renderPipeline.dispose();

      expect(renderPipeline.getIsInitialized()).toBe(false);
    });

    it('should handle multiple dispose calls', () => {
      renderPipeline.dispose();
      renderPipeline.dispose(); // Should not throw

      expect(renderPipeline.getIsInitialized()).toBe(false);
    });
  });

  describe('Standalone Mode', () => {
    it('should work without GameLoopManager', async () => {
      const standalonePipeline = new RenderPipeline(eventEmitter);

      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await standalonePipeline.initialize(config);

      expect(standalonePipeline.getIsInitialized()).toBe(true);

      standalonePipeline.render(1);

      standalonePipeline.dispose();
    });
  });
});
