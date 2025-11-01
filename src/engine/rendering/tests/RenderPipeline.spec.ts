/**
 * RenderPipeline Tests
 * Test-first approach: Verifying complete rendering pipeline integration
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { RenderPipeline } from '../core/RenderPipeline.js';
import { RenderConfig, RenderStats } from '../types.js';

// Mock all dependencies
vi.mock('../core/Renderer.js', () => {
  return {
    Renderer: vi.fn().mockImplementation(() => ({
      initialize: vi.fn().mockResolvedValue(undefined),
      beginFrame: vi.fn(),
      endFrame: vi.fn(),
      clear: vi.fn(),
      renderBatch: vi.fn(),
      applyCameraTransform: vi.fn(),
      getRendererInfo: vi.fn().mockReturnValue({
        type: 'canvas',
        name: 'HTML5 Canvas 2D',
        maxTextureSize: 4096,
        features: ['Alpha blending']
      }),
      getCurrentStats: vi.fn().mockReturnValue(null),
      getIsInitialized: vi.fn().mockReturnValue(true),
      getConfig: vi.fn().mockReturnValue({}),
      getEventEmitter: vi.fn().mockReturnValue(new EventEmitter()),
      dispose: vi.fn()
    }))
  };
});

vi.mock('../core/Camera2D.js', () => {
  return {
    Camera2D: vi.fn().mockImplementation(() => ({
      setViewportSize: vi.fn(),
      getViewBounds: vi.fn().mockReturnValue({ x: 0, y: 0, width: 100, height: 100 }),
      isRectVisible: vi.fn().mockReturnValue(true),
      position: { x: 0, y: 0 },
      zoom: 1,
      viewportSize: { x: 1920, y: 1080 },
      viewportOffset: { x: 0, y: 0 },
      isDirty: false,
      viewMatrix: new Float32Array(9)
    }))
  };
});

vi.mock('../core/SpriteManager.js', () => {
  return {
    SpriteManager: vi.fn().mockImplementation(() => ({
      getVisibleSprites: vi.fn().mockReturnValue({
        visible: [],
        culledCount: 0,
        efficiency: 0
      }),
      getSpriteCount: vi.fn().mockReturnValue(0),
      incrementFrame: vi.fn(),
      clear: vi.fn()
    }))
  };
});

vi.mock('../core/RenderQueue.js', () => {
  return {
    RenderQueue: vi.fn().mockImplementation(() => ({
      process: vi.fn().mockReturnValue({
        items: [],
        batchingStats: {
          originalCount: 0,
          batchedCount: 0,
          drawCalls: 0,
          reductionPercent: 0,
          efficiency: 0
        }
      }),
      incrementFrame: vi.fn(),
      clear: vi.fn()
    }))
  };
});

describe('RenderPipeline', () => {
  let eventEmitter: EventEmitter;
  let renderPipeline: RenderPipeline;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    mockCanvas = document.createElement('canvas');
    mockCanvas.width = 1920;
    mockCanvas.height = 1080;

    // Mock GameLoopManager
    const mockGameLoopManager = {
      getUpdateOrchestrator: vi.fn().mockReturnValue({
        addSystem: vi.fn()
      }),
      getFrameNumber: vi.fn().mockReturnValue(1)
    };

    renderPipeline = new RenderPipeline(eventEmitter, mockGameLoopManager as any);
  });

  afterEach(() => {
    renderPipeline.dispose();
  });

  describe('Initialization', () => {
    it('should initialize with render config', async () => {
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

    it('should set viewport size on camera', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);

      const camera = renderPipeline.getCamera();
      expect(camera.setViewportSize).toHaveBeenCalledWith(1920, 1080);
    });

    it('should throw error if already initialized', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderPipeline.initialize(config);
      await expect(renderPipeline.initialize(config)).rejects.toThrow('RenderPipeline already initialized');
    });
  });

  describe('Rendering', () => {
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

    it('should render a frame', () => {
      renderPipeline.render(1);

      // Verify renderer methods were called
      expect(renderPipeline.getRenderer().beginFrame).toHaveBeenCalled();
      expect(renderPipeline.getRenderer().clear).toHaveBeenCalled();
      expect(renderPipeline.getRenderer().renderBatch).toHaveBeenCalled();
      expect(renderPipeline.getRenderer().endFrame).toHaveBeenCalled();
    });

    it('should process render queue', () => {
      renderPipeline.render(1);

      expect(renderPipeline.getRenderQueue().process).toHaveBeenCalledWith(
        expect.any(Object)
      );
    });

    it('should increment frame numbers', () => {
      renderPipeline.render(1);

      expect(renderPipeline.getSpriteManager().incrementFrame).toHaveBeenCalled();
      expect(renderPipeline.getRenderQueue().incrementFrame).toHaveBeenCalled();
    });

    it('should track current stats', () => {
      const stats: RenderStats = {
        spritesRendered: 10,
        drawCalls: 5,
        batching: {
          originalCount: 10,
          batchedCount: 10,
          drawCalls: 5,
          reductionPercent: 50,
          efficiency: 0.5
        },
        renderTime: 16.67,
        culling: {
          visible: [],
          culledCount: 0,
          efficiency: 0
        },
        fps: 60,
        timestamp: performance.now()
      };

      renderPipeline.render(1);

      const currentStats = renderPipeline.getCurrentStats();
      expect(currentStats).toBeDefined();
    });

    it('should emit render stats event', () => {
      const statsHandler = vi.fn();
      eventEmitter.on('render:stats', statsHandler);

      renderPipeline.render(1);

      expect(statsHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          spritesRendered: expect.any(Number),
          drawCalls: expect.any(Number),
          fps: expect.any(Number)
        })
      );
    });

    it('should handle empty queue', () => {
      renderPipeline.render(1);

      // Should handle empty sprites gracefully
      expect(renderPipeline.getRenderer().renderBatch).toHaveBeenCalledWith([], expect.any(Object));
    });

    it('should calculate culling efficiency', () => {
      // Setup: Sprite manager has 5 sprites, all visible
      const spriteManager = renderPipeline.getSpriteManager();
      (spriteManager.getSpriteCount as any).mockReturnValue(5);

      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.culling.efficiency).toBeDefined();
    });

    it('should calculate render time', () => {
      const startRender = performance.now();
      renderPipeline.render(1);
      const endRender = performance.now();

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.renderTime).toBeLessThanOrEqual(endRender - startRender + 10); // Allow small margin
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

    it('should provide access to camera', () => {
      const camera = renderPipeline.getCamera();
      expect(camera).toBeDefined();
    });

    it('should provide access to sprite manager', () => {
      const spriteManager = renderPipeline.getSpriteManager();
      expect(spriteManager).toBeDefined();
    });

    it('should provide access to render queue', () => {
      const renderQueue = renderPipeline.getRenderQueue();
      expect(renderQueue).toBeDefined();
    });

    it('should provide access to renderer', () => {
      const renderer = renderPipeline.getRenderer();
      expect(renderer).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    it('should throw error if not initialized', () => {
      expect(() => renderPipeline.render(1)).toThrow('RenderPipeline not initialized');
    });

    it('should handle null stats gracefully', () => {
      const renderer = renderPipeline.getRenderer();
      (renderer.getCurrentStats as any).mockReturnValue(null);

      renderPipeline.render(1);

      // Should not throw
      expect(renderPipeline.render(1)).not.toThrow();
    });
  });

  describe('Cleanup', () => {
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

    it('should dispose all components', () => {
      renderPipeline.dispose();

      expect(renderPipeline.getRenderer().dispose).toHaveBeenCalled();
      expect(renderPipeline.getSpriteManager().clear).toHaveBeenCalled();
      expect(renderPipeline.getRenderQueue().clear).toHaveBeenCalled();
    });

    it('should mark as not initialized', () => {
      renderPipeline.dispose();

      expect(renderPipeline.getIsInitialized()).toBe(false);
    });
  });

  describe('Integration without GameLoopManager', () => {
    it('should work without game loop manager', async () => {
      const pipeline = new RenderPipeline(eventEmitter);

      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await pipeline.initialize(config);

      expect(pipeline.getIsInitialized()).toBe(true);
      pipeline.dispose();
    });
  });

  describe('Frame Number Tracking', () => {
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

    it('should pass frame number to render', () => {
      const frameNumber = 42;

      renderPipeline.render(frameNumber);

      // Render was called with frame number
      expect(renderPipeline.getRenderQueue().process).toHaveBeenCalledWith(
        expect.any(Object)
      );
    });
  });

  describe('Performance Monitoring', () => {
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

    it('should track FPS', () => {
      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.fps).toBeGreaterThan(0);
    });

    it('should track render time', () => {
      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.renderTime).toBeGreaterThanOrEqual(0);
    });

    it('should track draw calls', () => {
      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.drawCalls).toBeGreaterThanOrEqual(0);
    });

    it('should track sprites rendered', () => {
      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.spritesRendered).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Batching Statistics', () => {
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

    it('should calculate batching reduction', () => {
      const renderQueue = renderPipeline.getRenderQueue();
      (renderQueue.process as any).mockReturnValue({
        items: Array(10).fill({ sprite: { id: 'test' } }),
        batchingStats: {
          originalCount: 10,
          batchedCount: 10,
          drawCalls: 5,
          reductionPercent: 50,
          efficiency: 0.5
        }
      });

      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.batching.reductionPercent).toBe(50);
    });

    it('should track batching efficiency', () => {
      const renderQueue = renderPipeline.getRenderQueue();
      (renderQueue.process as any).mockReturnValue({
        items: [],
        batchingStats: {
          originalCount: 0,
          batchedCount: 0,
          drawCalls: 0,
          reductionPercent: 0,
          efficiency: 0
        }
      });

      renderPipeline.render(1);

      const stats = renderPipeline.getCurrentStats();
      expect(stats?.batching.efficiency).toBeGreaterThanOrEqual(0);
    });
  });
});
