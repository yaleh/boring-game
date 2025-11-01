/**
 * RenderPipeline - Orchestrates the complete rendering pipeline
 * Integrates Renderer, Camera2D, SpriteManager, and RenderQueue
 */

import { EventEmitter } from '../core/EventEmitter.js';
import { GameLoopManager } from '../core/GameLoopManager.js';
import { Renderer } from './Renderer.js';
import { Camera2D } from './Camera2D.js';
import { SpriteManager } from './SpriteManager.js';
import { RenderQueue } from './RenderQueue.js';
import {
  RenderConfig,
  RenderStats,
  RenderQueueItem,
  Camera2D as ICamera2D,
  Vector2,
  Rectangle
} from '../types.js';

/**
 * Render Pipeline orchestrator
 */
export class RenderPipeline {
  private eventEmitter: EventEmitter;
  private renderer: Renderer;
  private camera: Camera2D;
  private spriteManager: SpriteManager;
  private renderQueue: RenderQueue;
  private gameLoopManager: GameLoopManager | null = null;
  private isInitialized = false;
  private currentStats: RenderStats | null = null;

  constructor(
    eventEmitter: EventEmitter,
    gameLoopManager?: GameLoopManager
  ) {
    this.eventEmitter = eventEmitter;
    this.gameLoopManager = gameLoopManager || null;

    // Create core components
    this.renderer = new Renderer(eventEmitter);
    this.camera = new Camera2D(eventEmitter);
    this.spriteManager = new SpriteManager(eventEmitter);
    this.renderQueue = new RenderQueue(eventEmitter);
  }

  /**
   * Initialize the render pipeline
   */
  async initialize(config: RenderConfig): Promise<void> {
    if (this.isInitialized) {
      throw new Error('RenderPipeline already initialized');
    }

    // Initialize renderer
    await this.renderer.initialize(config);

    // Set viewport size
    this.camera.setViewportSize(config.canvas.width, config.canvas.height);

    // Setup game loop integration
    this.setupGameLoopIntegration();

    this.isInitialized = true;
  }

  /**
   * Render frame
   */
  render(frameNumber: number): void {
    if (!this.isInitialized) {
      throw new Error('RenderPipeline not initialized');
    }

    const startTime = performance.now();

    // Begin frame
    this.renderer.beginFrame();

    // Clear
    this.renderer.clear();

    // Process render queue
    const queueResult = this.renderQueue.process(this.camera);

    // Get visible sprites
    const visibleSprites = queueResult.items.map(item => item.sprite);

    // Render sprites
    if (visibleSprites.length > 0) {
      this.renderer.renderBatch(visibleSprites, this.camera);
    }

    // Update statistics
    const endTime = performance.now();
    const renderTime = endTime - startTime;

    this.currentStats = {
      spritesRendered: visibleSprites.length,
      drawCalls: queueResult.batchingStats.drawCalls,
      batching: queueResult.batchingStats,
      renderTime,
      culling: {
        visible: visibleSprites,
        culledCount: this.spriteManager.getSpriteCount() - visibleSprites.length,
        efficiency: this.spriteManager.getSpriteCount() > 0
          ? ((this.spriteManager.getSpriteCount() - visibleSprites.length) / this.spriteManager.getSpriteCount()) * 100
          : 0
      },
      fps: 1000 / renderTime,
      timestamp: endTime
    };

    // Emit stats
    this.eventEmitter.emit('render:stats', this.currentStats);

    // End frame
    this.renderer.endFrame(this.currentStats);

    // Increment frame numbers
    this.spriteManager.incrementFrame();
    this.renderQueue.incrementFrame();
  }

  /**
   * Get camera
   */
  getCamera(): Camera2D {
    return this.camera;
  }

  /**
   * Get sprite manager
   */
  getSpriteManager(): SpriteManager {
    return this.spriteManager;
  }

  /**
   * Get render queue
   */
  getRenderQueue(): RenderQueue {
    return this.renderQueue;
  }

  /**
   * Get renderer
   */
  getRenderer(): Renderer {
    return this.renderer;
  }

  /**
   * Get current stats
   */
  getCurrentStats(): RenderStats | null {
    return this.currentStats;
  }

  /**
   * Check if initialized
   */
  getIsInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Setup game loop integration
   */
  private setupGameLoopIntegration(): void {
    if (!this.gameLoopManager) {
      return;
    }

    const updateOrchestrator = this.gameLoopManager.getUpdateOrchestrator();

    // Add render system with high priority (render last)
    updateOrchestrator.addSystem('render', 100, (deltaTime: number) => {
      this.render(this.gameLoopManager!.getFrameNumber());
    });
  }

  /**
   * Cleanup
   */
  dispose(): void {
    this.renderer.dispose();
    this.spriteManager.clear();
    this.renderQueue.clear();
    this.isInitialized = false;
  }
}
