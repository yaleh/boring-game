/**
 * Canvas Rendering Strategy
 * Implements rendering using HTML5 Canvas 2D API
 */

import { EventEmitter } from '../core/EventEmitter.js';
import {
  RenderStrategy,
  RenderConfig,
  Sprite,
  Camera2D,
  RendererInfo,
  Vector2,
  Rectangle
} from '../types.js';

/**
 * Canvas rendering strategy implementation
 */
export class CanvasRenderStrategy implements RenderStrategy {
  private eventEmitter: EventEmitter;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private config: RenderConfig | null = null;
  private info: RendererInfo | null = null;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
  }

  /**
   * Initialize the canvas renderer
   */
  async initialize(config: RenderConfig): Promise<void> {
    this.config = config;
    this.canvas = config.canvas;

    // Get 2D context
    const context = this.canvas.getContext('2d', {
      alpha: config.alpha,
      antialias: config.antialias
    });

    if (!context) {
      throw new Error('Failed to get 2D rendering context');
    }

    this.ctx = context;

    // Configure context
    this.ctx.imageSmoothingEnabled = config.imageSmoothing;

    // Set pixel ratio if specified
    if (config.pixelRatio) {
      const ratio = config.pixelRatio;
      this.canvas.width *= ratio;
      this.canvas.height *= ratio;
      this.ctx.scale(ratio, ratio);
    }

    // Initialize renderer info
    this.info = {
      type: 'canvas',
      name: 'HTML5 Canvas 2D',
      maxTextureSize: 4096, // Canvas limitation
      features: [
        'Alpha blending',
        'Image smoothing',
        'Transforms',
        'Compositing'
      ]
    };
  }

  /**
   * Begin rendering frame
   */
  beginFrame(): void {
    // No-op for canvas
  }

  /**
   * End rendering frame
   */
  endFrame(): void {
    // No-op for canvas
  }

  /**
   * Clear the render target
   */
  clear(): void {
    if (!this.ctx || !this.canvas) {
      throw new Error('Renderer not initialized');
    }

    this.ctx.save();
    this.ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset transform
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
  }

  /**
   * Render a single sprite
   */
  renderSprite(sprite: Sprite, camera: Camera2D): void {
    if (!this.ctx || !sprite.visible) {
      return;
    }

    // Apply camera transformation
    this.applyCameraTransform(camera);

    // Apply sprite transformations
    this.ctx.save();

    // Translate to sprite position
    this.ctx.translate(sprite.position.x, sprite.position.y);

    // Apply rotation
    if (sprite.rotation !== 0) {
      this.ctx.rotate(sprite.rotation);
    }

    // Apply scale
    if (sprite.scale.x !== 1 || sprite.scale.y !== 1) {
      this.ctx.scale(sprite.scale.x, sprite.scale.y);
    }

    // Draw sprite (placeholder - would use actual image/texture)
    // For now, draw a colored rectangle
    this.ctx.fillStyle = this.getColorForTextureId(sprite.textureId);
    this.ctx.fillRect(
      -sprite.size.x / 2,
      -sprite.size.y / 2,
      sprite.size.x,
      sprite.size.y
    );

    this.ctx.restore();
  }

  /**
   * Render multiple sprites with batching optimization
   */
  renderBatch(sprites: Sprite[], camera: Camera2D): void {
    if (!this.ctx || sprites.length === 0) {
      return;
    }

    // Apply camera transformation
    this.applyCameraTransform(camera);

    // Group sprites by texture for batching
    const textureGroups = this.groupByTexture(sprites);

    // Render each group
    for (const group of textureGroups) {
      if (group.sprites.length === 0) continue;

      // For now, render individually (would batch draw calls in production)
      for (const sprite of group.sprites) {
        this.renderSprite(sprite, camera);
      }
    }
  }

  /**
   * Apply camera transformations
   */
  applyCameraTransform(camera: Camera2D): void {
    if (!this.ctx) {
      return;
    }

    // Reset to identity transform first
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Apply camera transformations in reverse order
    // 1. Scale for zoom
    this.ctx.scale(camera.zoom, camera.zoom);

    // 2. Translate for camera position
    this.ctx.translate(-camera.position.x, -camera.position.y);
  }

  /**
   * Reset transformations
   */
  resetTransforms(): void {
    if (this.ctx) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  /**
   * Get renderer information
   */
  getRendererInfo(): RendererInfo {
    if (!this.info) {
      throw new Error('Renderer not initialized');
    }
    return this.info;
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.ctx = null;
    this.canvas = null;
    this.config = null;
  }

  /**
   * Group sprites by texture ID for batching
   */
  private groupByTexture(sprites: Sprite[]): Array<{ textureId: string; sprites: Sprite[] }> {
    const groups = new Map<string, Sprite[]>();

    for (const sprite of sprites) {
      if (!sprite.visible) continue;

      if (!groups.has(sprite.textureId)) {
        groups.set(sprite.textureId, []);
      }
      groups.get(sprite.textureId)!.push(sprite);
    }

    return Array.from(groups.entries()).map(([textureId, sprites]) => ({
      textureId,
      sprites
    }));
  }

  /**
   * Get a color for a texture ID (placeholder)
   */
  private getColorForTextureId(textureId: string): string {
    // Generate consistent color based on texture ID
    let hash = 0;
    for (let i = 0; i < textureId.length; i++) {
      hash = textureId.charCodeAt(i) + ((hash << 5) - hash);
    }

    const hue = hash % 360;
    return `hsl(${hue}, 70%, 50%)`;
  }
}
