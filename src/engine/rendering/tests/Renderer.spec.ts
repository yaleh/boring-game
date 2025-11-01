/**
 * Renderer Tests
 * Test-first approach: Writing tests before implementation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { Renderer } from '../core/Renderer.js';
import { RenderConfig } from '../types.js';

// Mock CanvasRenderStrategy
vi.mock('../strategies/CanvasRenderStrategy.js', () => ({
  CanvasRenderStrategy: vi.fn().mockImplementation(() => ({
    initialize: vi.fn().mockResolvedValue(undefined),
    beginFrame: vi.fn(),
    endFrame: vi.fn(),
    clear: vi.fn(),
    renderSprite: vi.fn(),
    renderBatch: vi.fn(),
    applyCameraTransform: vi.fn(),
    resetTransforms: vi.fn(),
    getRendererInfo: vi.fn().mockReturnValue({
      type: 'canvas',
      name: 'HTML5 Canvas 2D',
      maxTextureSize: 4096,
      features: ['Alpha blending', 'Image smoothing']
    }),
    dispose: vi.fn()
  }))
}));

describe('Renderer', () => {
  let eventEmitter: EventEmitter;
  let renderer: Renderer;
  let mockCanvas: HTMLCanvasElement;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    renderer = new Renderer(eventEmitter);
    mockCanvas = document.createElement('canvas');
    mockCanvas.width = 1920;
    mockCanvas.height = 1080;
  });

  afterEach(() => {
    renderer.dispose();
  });

  describe('Initialization', () => {
    it('should initialize with canvas configuration', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderer.initialize(config);

      expect(renderer.getIsInitialized()).toBe(true);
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

      await renderer.initialize(config);

      await expect(renderer.initialize(config)).rejects.toThrow('Renderer already initialized');
    });

    it('should emit init event', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      const initHandler = vi.fn();
      eventEmitter.on('render:init', initHandler);

      await renderer.initialize(config);

      expect(initHandler).toHaveBeenCalledWith({
        rendererType: 'canvas',
        timestamp: expect.any(Number)
      });
    });

    it('should select Canvas strategy for canvas type', async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await renderer.initialize(config);

      const info = renderer.getRendererInfo();
      expect(info).toBeDefined();
      expect(info?.type).toBe('canvas');
    });
  });

  describe('Frame Rendering', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };
      await renderer.initialize(config);
    });

    it('should begin frame', () => {
      renderer.beginFrame();
      // Verify in mock
    });

    it('should end frame with stats', () => {
      const stats = {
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

      renderer.endFrame(stats);
      // Verify in mock
    });

    it('should clear render target', () => {
      renderer.clear();
      // Verify in mock
    });

    it('should emit begin event', () => {
      const beginHandler = vi.fn();
      eventEmitter.on('render:begin', beginHandler);

      renderer.beginFrame();

      expect(beginHandler).toHaveBeenCalledWith({
        frameNumber: expect.any(Number),
        timestamp: expect.any(Number)
      });
    });

    it('should emit end event', () => {
      const endHandler = vi.fn();
      eventEmitter.on('render:end', endHandler);

      const stats = {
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

      renderer.endFrame(stats);

      expect(endHandler).toHaveBeenCalledWith({
        frameNumber: expect.any(Number),
        timestamp: expect.any(Number),
        stats
      });
    });
  });

  describe('Sprite Rendering', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };
      await renderer.initialize(config);
    });

    it('should render a single sprite', () => {
      const sprite = {
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        zOrder: 0,
        visible: true,
        rotation: 0,
        scale: { x: 1, y: 1 },
        textureId: 'texture1',
        bounds: { x: 75, y: 75, width: 50, height: 50 },
        isDirty: false,
        lastFrame: 0,
        renderPriority: 0
      };

      const camera = {
        position: { x: 0, y: 0 },
        zoom: 1,
        viewportSize: { x: 1920, y: 1080 },
        viewportOffset: { x: 0, y: 0 },
        isDirty: false,
        viewMatrix: new Float32Array(9)
      };

      renderer.renderSprite(sprite, camera);
      // Verify in mock
    });

    it('should render a batch of sprites', () => {
      const sprites = [
        {
          id: 'sprite1',
          position: { x: 100, y: 100 },
          size: { x: 50, y: 50 },
          zOrder: 0,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 75, y: 75, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        },
        {
          id: 'sprite2',
          position: { x: 200, y: 200 },
          size: { x: 50, y: 50 },
          zOrder: 0,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 175, y: 175, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        }
      ];

      const camera = {
        position: { x: 0, y: 0 },
        zoom: 1,
        viewportSize: { x: 1920, y: 1080 },
        viewportOffset: { x: 0, y: 0 },
        isDirty: false,
        viewMatrix: new Float32Array(9)
      };

      renderer.renderBatch(sprites, camera);
      // Verify in mock
    });

    it('should apply camera transformations', () => {
      const camera = {
        position: { x: 100, y: 100 },
        zoom: 2,
        viewportSize: { x: 1920, y: 1080 },
        viewportOffset: { x: 0, y: 0 },
        isDirty: true,
        viewMatrix: new Float32Array(9)
      };

      renderer.applyCameraTransform(camera);
      // Verify in mock
    });

    it('should reset transformations', () => {
      renderer.resetTransforms();
      // Verify in mock
    });
  });

  describe('Error Handling', () => {
    it('should throw error if not initialized', () => {
      expect(() => renderer.beginFrame()).toThrow('Renderer not initialized');
      expect(() => renderer.clear()).toThrow('Renderer not initialized');
      expect(() => renderer.endFrame({
        spritesRendered: 0,
        drawCalls: 0,
        batching: {
          originalCount: 0,
          batchedCount: 0,
          drawCalls: 0,
          reductionPercent: 0,
          efficiency: 0
        },
        renderTime: 0,
        culling: {
          visible: [],
          culledCount: 0,
          efficiency: 0
        },
        fps: 0,
        timestamp: 0
      })).toThrow('Renderer not initialized');
    });
  });

  describe('Configuration', () => {
    beforeEach(async () => {
      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };
      await renderer.initialize(config);
    });

    it('should return renderer info', () => {
      const info = renderer.getRendererInfo();
      expect(info).toBeDefined();
      expect(info?.type).toBe('canvas');
      expect(info?.name).toBeDefined();
      expect(info?.maxTextureSize).toBeDefined();
    });

    it('should return current stats', () => {
      const stats = renderer.getCurrentStats();
      expect(stats).toBeDefined();
    });

    it('should return configuration', () => {
      const config = renderer.getConfig();
      expect(config.type).toBe('canvas');
      expect(config.canvas).toBe(mockCanvas);
    });

    it('should return event emitter', () => {
      const emitter = renderer.getEventEmitter();
      expect(emitter).toBe(eventEmitter);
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
      await renderer.initialize(config);
    });

    it('should dispose resources', () => {
      renderer.dispose();
      expect(renderer.getIsInitialized()).toBe(false);
    });

    it('should allow re-initialization after dispose', async () => {
      renderer.dispose();

      const config: RenderConfig = {
        canvas: mockCanvas,
        type: 'canvas',
        alpha: true,
        clearColor: '#000000',
        antialias: true,
        imageSmoothing: true
      };

      await expect(renderer.initialize(config)).resolves.not.toThrow();
    });
  });
});
