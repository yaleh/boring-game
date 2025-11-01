/**
 * Renderer - Main rendering pipeline manager
 * Implements Strategy pattern for different rendering backends
 */

import { EventEmitter } from '../core/EventEmitter.js';
import {
  RenderConfig,
  RenderStrategy,
  Sprite,
  Camera2D,
  RenderStats,
  RendererInfo,
  RenderEvent,
  RenderEventData
} from '../types.js';

import { CanvasRenderStrategy } from '../strategies/CanvasRenderStrategy.js';
// import { WebGLRenderStrategy } from '../strategies/WebGLRenderStrategy.js';

/**
 * Main Renderer class
 * Manages rendering pipeline with Strategy pattern
 */
export class Renderer {
  private eventEmitter: EventEmitter;
  private strategy: RenderStrategy;
  private config: RenderConfig;
  private info: RendererInfo | null = null;
  private isInitialized = false;
  private currentStats: RenderStats | null = null;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
  }

  /**
   * Initialize the renderer with configuration
   */
  async initialize(config: RenderConfig): Promise<void> {
    if (this.isInitialized) {
      throw new Error('Renderer already initialized');
    }

    this.config = { ...config };

    // Select appropriate strategy
    this.strategy = this.selectStrategy(config.type);

    // Initialize strategy
    await this.strategy.initialize(config);

    // Get renderer info
    this.info = this.strategy.getRendererInfo();

    this.isInitialized = true;

    // Emit initialization event
    this.eventEmitter.emit('render:init', {
      rendererType: this.info.type,
      timestamp: performance.now()
    } as RenderEventData['render:init']);
  }

  /**
   * Select appropriate render strategy based on type
   */
  private selectStrategy(type: 'canvas' | 'webgl'): RenderStrategy {
    switch (type) {
      case 'canvas':
        return new CanvasRenderStrategy(this.eventEmitter);
      case 'webgl':
        // return new WebGLRenderStrategy(this.eventEmitter);
        throw new Error('WebGL strategy not yet implemented');
      default:
        throw new Error(`Unsupported render type: ${type}`);
    }
  }

  /**
   * Begin rendering frame
   */
  beginFrame(): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.beginFrame();

    // Emit begin frame event
    this.eventEmitter.emit('render:begin', {
      frameNumber: performance.now(),
      timestamp: performance.now()
    } as RenderEventData['render:begin']);
  }

  /**
   * End rendering frame
   */
  endFrame(stats: RenderStats): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.currentStats = stats;

    // Emit end frame event
    this.eventEmitter.emit('render:end', {
      frameNumber: performance.now(),
      timestamp: performance.now(),
      stats
    } as RenderEventData['render:end']);
  }

  /**
   * Clear the render target
   */
  clear(): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.clear();
  }

  /**
   * Render a single sprite
   */
  renderSprite(sprite: Sprite, camera: Camera2D): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.renderSprite(sprite, camera);
  }

  /**
   * Render a batch of sprites
   */
  renderBatch(sprites: Sprite[], camera: Camera2D): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.renderBatch(sprites, camera);
  }

  /**
   * Apply camera transformations
   */
  applyCameraTransform(camera: Camera2D): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.applyCameraTransform(camera);
  }

  /**
   * Reset transformations
   */
  resetTransforms(): void {
    if (!this.isInitialized) {
      throw new Error('Renderer not initialized');
    }

    this.strategy.resetTransforms();
  }

  /**
   * Get renderer information
   */
  getRendererInfo(): RendererInfo | null {
    return this.info;
  }

  /**
   * Get current render statistics
   */
  getCurrentStats(): RenderStats | null {
    return this.currentStats;
  }

  /**
   * Check if renderer is initialized
   */
  getIsInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Get event emitter
   */
  getEventEmitter(): EventEmitter {
    return this.eventEmitter;
  }

  /**
   * Get current configuration
   */
  getConfig(): RenderConfig {
    return this.config;
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    if (this.strategy) {
      this.strategy.dispose();
    }

    this.isInitialized = false;
    this.info = null;
  }
}
