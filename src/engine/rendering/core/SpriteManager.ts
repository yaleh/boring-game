/**
 * SpriteManager - Manages sprites with batching, culling, and z-order
 * Handles sprite lifecycle, batching optimization, and visibility culling
 */

import { EventEmitter } from '../core/EventEmitter.js';
import {
  Sprite,
  Camera2D,
  TextureAtlas,
  TextureAtlasEntry,
  BatchedSprite,
  BatchingStats,
  CullingResult,
  RENDER_CONSTANTS,
  Vector2,
  Rectangle
} from '../types.js';

/**
 * Sprite Manager implementation
 */
export class SpriteManager {
  private eventEmitter: EventEmitter;
  private sprites: Map<string, Sprite> = new Map();
  private textureAtlases: Map<string, TextureAtlas> = new Map();
  private maxSprites: number = 10000;
  private enableCulling: boolean = RENDER_CONSTANTS.CULLING.ENABLE_CULLING;
  private cullingPadding: number = RENDER_CONSTANTS.CULLING.PADDING;
  private frameNumber: number = 0;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
  }

  /**
   * Add a sprite
   */
  addSprite(sprite: Sprite): void {
    if (this.sprites.size >= this.maxSprites) {
      throw new Error(`Maximum sprite count reached (${this.maxSprites})`);
    }

    if (this.sprites.has(sprite.id)) {
      throw new Error(`Sprite with ID '${sprite.id}' already exists`);
    }

    this.sprites.set(sprite.id, sprite);

    // Emit event
    this.eventEmitter.emit('render:sprite:added', {
      spriteId: sprite.id,
      sprite
    });
  }

  /**
   * Remove a sprite
   */
  removeSprite(id: string): void {
    if (this.sprites.delete(id)) {
      this.eventEmitter.emit('render:sprite:removed', { spriteId: id });
    }
  }

  /**
   * Get a sprite by ID
   */
  getSprite(id: string): Sprite | undefined {
    return this.sprites.get(id);
  }

  /**
   * Update a sprite
   */
  updateSprite(id: string, updates: Partial<Sprite>): void {
    const sprite = this.sprites.get(id);
    if (!sprite) {
      throw new Error(`Sprite with ID '${id}' not found`);
    }

    Object.assign(sprite, updates);
    sprite.isDirty = true;

    // Update bounds if position, size, or scale changed
    if (updates.position || updates.size || updates.scale) {
      this.updateSpriteBounds(sprite);
    }

    this.eventEmitter.emit('render:sprite:updated', {
      spriteId: id,
      sprite
    });
  }

  /**
   * Update all sprites
   */
  updateSprites(updates: Array<{ id: string; updates: Partial<Sprite> }>): void {
    for (const { id, updates: spriteUpdates } of updates) {
      this.updateSprite(id, spriteUpdates);
    }
  }

  /**
   * Get all sprites as array
   */
  getAllSprites(): Sprite[] {
    return Array.from(this.sprites.values());
  }

  /**
   * Get visible sprites using camera culling
   */
  getVisibleSprites(camera: Camera2D): CullingResult {
    if (!this.enableCulling) {
      return {
        visible: this.getAllSprites(),
        culledCount: 0,
        efficiency: 0
      };
    }

    const allSprites = this.getAllSprites();
    const visible: Sprite[] = [];
    let culledCount = 0;

    for (const sprite of allSprites) {
      if (this.isSpriteVisible(sprite, camera)) {
        visible.push(sprite);
      } else {
        culledCount++;
      }
    }

    const efficiency = allSprites.length > 0
      ? (culledCount / allSprites.length) * 100
      : 0;

    const result: CullingResult = {
      visible,
      culledCount,
      efficiency
    };

    // Emit culling event
    this.eventEmitter.emit('render:cull:complete', { result });

    return result;
  }

  /**
   * Batch sprites for rendering
   */
  batchSprites(sprites: Sprite[]): BatchedSprite[] {
    if (sprites.length === 0) {
      return [];
    }

    const batched: BatchedSprite[] = sprites.map(sprite => ({
      sprite,
      batchKey: this.getBatchKey(sprite),
      zOrder: sprite.zOrder
    }));

    // Sort by batch key and z-order
    batched.sort((a, b) => {
      // First sort by batch key (texture)
      if (a.batchKey !== b.batchKey) {
        return a.batchKey.localeCompare(b.batchKey);
      }
      // Then by z-order
      return a.zOrder - b.zOrder;
    });

    return batched;
  }

  /**
   * Get batching statistics
   */
  getBatchingStats(originalSprites: Sprite[], batchedSprites: BatchedSprite[]): BatchingStats {
    if (originalSprites.length === 0) {
      return {
        originalCount: 0,
        batchedCount: 0,
        drawCalls: 0,
        reductionPercent: 0,
        efficiency: 0
      };
    }

    // Count unique textures
    const uniqueTextures = new Set(originalSprites.map(s => s.textureId)).size;

    // Estimate draw calls (one per texture group)
    const drawCalls = Math.min(uniqueTextures, originalSprites.length);

    const reductionPercent = ((originalSprites.length - drawCalls) / originalSprites.length) * 100;

    return {
      originalCount: originalSprites.length,
      batchedCount: batchedSprites.length,
      drawCalls,
      reductionPercent,
      efficiency: reductionPercent / 100
    };
  }

  /**
   * Create a texture atlas
   */
  createTextureAtlas(id: string, size: Vector2): TextureAtlas {
    if (this.textureAtlases.has(id)) {
      throw new Error(`Texture atlas '${id}' already exists`);
    }

    const atlas: TextureAtlas = {
      id,
      texture: document.createElement('canvas'),
      entries: new Map(),
      size
    };

    // Initialize canvas
    const canvas = atlas.texture as HTMLCanvasElement;
    canvas.width = size.x;
    canvas.height = size.y;

    this.textureAtlases.set(id, atlas);

    return atlas;
  }

  /**
   * Add entry to texture atlas
   */
  addToAtlas(atlasId: string, entry: TextureAtlasEntry): void {
    const atlas = this.textureAtlases.get(atlasId);
    if (!atlas) {
      throw new Error(`Texture atlas '${atlasId}' not found`);
    }

    atlas.entries.set(entry.id, entry);
  }

  /**
   * Get texture atlas
   */
  getAtlas(atlasId: string): TextureAtlas | undefined {
    return this.textureAtlases.get(atlasId);
  }

  /**
   * Create a sprite
   */
  createSprite(params: {
    id: string;
    position: Vector2;
    size: Vector2;
    textureId: string;
    zOrder?: number;
    rotation?: number;
    scale?: Vector2;
    visible?: boolean;
  }): Sprite {
    const sprite: Sprite = {
      id: params.id,
      position: { ...params.position },
      size: { ...params.size },
      textureId: params.textureId,
      zOrder: params.zOrder ?? RENDER_CONSTANTS.Z_ORDER.DEFAULT,
      rotation: params.rotation ?? 0,
      scale: params.scale ?? { x: 1, y: 1 },
      visible: params.visible ?? true,
      bounds: { x: 0, y: 0, width: 0, height: 0 },
      isDirty: true,
      lastFrame: 0,
      renderPriority: 0
    };

    this.updateSpriteBounds(sprite);

    return sprite;
  }

  /**
   * Mark all sprites as dirty
   */
  markAllDirty(): void {
    for (const sprite of this.sprites.values()) {
      sprite.isDirty = true;
    }
  }

  /**
   * Get sprites by z-order range
   */
  getSpritesByZOrder(minZ: number, maxZ: number): Sprite[] {
    return this.getAllSprites().filter(
      s => s.zOrder >= minZ && s.zOrder <= maxZ
    );
  }

  /**
   * Get sprites by texture ID
   */
  getSpritesByTexture(textureId: string): Sprite[] {
    return this.getAllSprites().filter(s => s.textureId === textureId);
  }

  /**
   * Set maximum sprite count
   */
  setMaxSprites(max: number): void {
    this.maxSprites = max;
  }

  /**
   * Enable/disable culling
   */
  setCullingEnabled(enabled: boolean): void {
    this.enableCulling = enabled;
  }

  /**
   * Set culling padding
   */
  setCullingPadding(padding: number): void {
    this.cullingPadding = padding;
  }

  /**
   * Get sprite count
   */
  getSpriteCount(): number {
    return this.sprites.size;
  }

  /**
   * Get texture atlas count
   */
  getAtlasCount(): number {
    return this.textureAtlases.size;
  }

  /**
   * Clear all sprites
   */
  clear(): void {
    this.sprites.clear();
    this.textureAtlases.clear();
  }

  /**
   * Update sprite bounds
   */
  private updateSpriteBounds(sprite: Sprite): void {
    const halfWidth = (sprite.size.x * sprite.scale.x) / 2;
    const halfHeight = (sprite.size.y * sprite.scale.y) / 2;

    sprite.bounds = {
      x: sprite.position.x - halfWidth,
      y: sprite.position.y - halfHeight,
      width: halfWidth * 2,
      height: halfHeight * 2
    };
  }

  /**
   * Check if sprite is visible in camera view
   */
  private isSpriteVisible(sprite: Sprite, camera: Camera2D): boolean {
    if (!sprite.visible) {
      return false;
    }

    // Expand bounds by padding
    const paddedBounds: Rectangle = {
      x: sprite.bounds.x - this.cullingPadding,
      y: sprite.bounds.y - this.cullingPadding,
      width: sprite.bounds.width + this.cullingPadding * 2,
      height: sprite.bounds.height + this.cullingPadding * 2
    };

    return camera.isRectVisible(paddedBounds);
  }

  /**
   * Get batch key for sprite
   */
  private getBatchKey(sprite: Sprite): string {
    // Combine texture ID and z-order for batching
    return `${sprite.textureId}|${Math.floor(sprite.zOrder / 100) * 100}`;
  }

  /**
   * Increment frame number
   */
  incrementFrame(): void {
    this.frameNumber++;
  }

  /**
   * Get current frame number
   */
  getFrameNumber(): number {
    return this.frameNumber;
  }
}
