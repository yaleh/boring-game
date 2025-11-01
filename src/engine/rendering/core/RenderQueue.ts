/**
 * RenderQueue - Manages priority-based render queue with automatic batching
 * Sorts sprites by priority and optimizes rendering order
 */

import { EventEmitter } from '../core/EventEmitter.js';
import {
  RenderQueueItem,
  Sprite,
  BatchedSprite,
  BatchingStats,
  RenderStats,
  Camera2D,
  RENDER_CONSTANTS
} from '../types.js';

/**
 * Render Queue implementation
 */
export class RenderQueue {
  private eventEmitter: EventEmitter;
  private queue: RenderQueueItem[] = [];
  private maxSize: number = RENDER_CONSTANTS.BATCHING.MAX_BATCH_SIZE;
  private dirtyRegions: Map<string, Rectangle> = new Map();
  private autoBatch: boolean = true;
  private batchOnAdd: boolean = true;
  private frameNumber: number = 0;
  private sortDirty: boolean = true;

  constructor(eventEmitter: EventEmitter) {
    this.eventEmitter = eventEmitter;
  }

  /**
   * Add a sprite to the queue
   */
  addSprite(sprite: Sprite): void {
    if (this.queue.length >= this.maxSize) {
      throw new Error(`Render queue full (max: ${this.maxSize})`);
    }

    const sortKey = this.getSortKey(sprite);
    const visible = sprite.visible;

    this.queue.push({
      sprite,
      sortKey,
      visible
    });

    this.sortDirty = true;

    // Emit event
    this.eventEmitter.emit('render:sprite:added', {
      spriteId: sprite.id,
      sprite
    });
  }

  /**
   * Remove a sprite from the queue
   */
  removeSprite(id: string): void {
    const index = this.queue.findIndex(item => item.sprite.id === id);

    if (index !== -1) {
      this.queue.splice(index, 1);
      this.eventEmitter.emit('render:sprite:removed', { spriteId: id });
    }
  }

  /**
   * Update sprite in queue
   */
  updateSprite(id: string, updates: Partial<Sprite>): void {
    const item = this.queue.find(item => item.sprite.id === id);

    if (!item) {
      return; // Sprite not in queue
    }

    // Update sprite
    Object.assign(item.sprite, updates);

    // Update sort key if relevant properties changed
    if (updates.zOrder !== undefined || updates.renderPriority !== undefined) {
      item.sortKey = this.getSortKey(item.sprite);
      this.sortDirty = true;
    }

    // Update visibility
    item.visible = item.sprite.visible;

    this.eventEmitter.emit('render:sprite:updated', {
      spriteId: id,
      sprite: item.sprite
    });
  }

  /**
   * Get all items in queue (sorted)
   */
  getItems(): RenderQueueItem[] {
    this.ensureSorted();
    return [...this.queue];
  }

  /**
   * Get visible items
   */
  getVisibleItems(): RenderQueueItem[] {
    this.ensureSorted();
    return this.queue.filter(item => item.visible);
  }

  /**
   * Process queue and prepare for rendering
   */
  process(camera: Camera2D): {
    items: RenderQueueItem[];
    batchingStats: BatchingStats;
  } {
    this.ensureSorted();

    // Filter visible sprites
    const visibleItems = this.getVisibleItems();
    const visibleSprites = visibleItems.map(item => item.sprite);

    // Calculate batching stats
    const batchingStats = this.calculateBatchingStats(visibleSprites);

    // Emit batching event
    this.eventEmitter.emit('render:batch:created', {
      batchCount: this.estimateBatchCount(visibleSprites),
      stats: batchingStats
    });

    return {
      items: visibleItems,
      batchingStats
    };
  }

  /**
   * Get sprite batches by texture
   */
  getBatches(): BatchedSprite[] {
    this.ensureSorted();

    const visibleItems = this.getVisibleItems();
    const batches: BatchedSprite[] = [];

    for (const item of visibleItems) {
      batches.push({
        sprite: item.sprite,
        batchKey: this.getBatchKey(item.sprite),
        zOrder: item.sprite.zOrder
      });
    }

    // Sort batches
    batches.sort((a, b) => {
      if (a.batchKey !== b.batchKey) {
        return a.batchKey.localeCompare(b.batchKey);
      }
      return a.zOrder - b.zOrder;
    });

    return batches;
  }

  /**
   * Mark region as dirty
   */
  markDirty(id: string, region: Rectangle): void {
    this.dirtyRegions.set(id, region);
  }

  /**
   * Get dirty regions
   */
  getDirtyRegions(): Map<string, Rectangle> {
    return new Map(this.dirtyRegions);
  }

  /**
   * Clear dirty regions
   */
  clearDirtyRegions(): void {
    this.dirtyRegions.clear();
  }

  /**
   * Sort queue by priority
   */
  private ensureSorted(): void {
    if (!this.sortDirty) {
      return;
    }

    this.queue.sort((a, b) => {
      // Primary: render priority
      if (a.sprite.renderPriority !== b.sprite.renderPriority) {
        return a.sprite.renderPriority - b.sprite.renderPriority;
      }

      // Secondary: z-order
      if (a.sprite.zOrder !== b.sprite.zOrder) {
        return a.sprite.zOrder - b.sprite.zOrder;
      }

      // Tertiary: texture ID for batching
      if (a.sprite.textureId !== b.sprite.textureId) {
        return a.sprite.textureId.localeCompare(b.sprite.textureId);
      }

      // Finally: sprite ID for stability
      return a.sprite.id.localeCompare(b.sprite.id);
    });

    this.sortDirty = false;
  }

  /**
   * Get sort key for sprite
   */
  private getSortKey(sprite: Sprite): string {
    // Multi-level sort key
    return `${sprite.renderPriority.toString().padStart(5, '0')}|${sprite.zOrder.toString().padStart(5, '0')}|${sprite.textureId}`;
  }

  /**
   * Get batch key for sprite
   */
  private getBatchKey(sprite: Sprite): string {
    return `${sprite.textureId}|${Math.floor(sprite.zOrder / 100) * 100}`;
  }

  /**
   * Calculate batching statistics
   */
  private calculateBatchingStats(sprites: Sprite[]): BatchingStats {
    if (sprites.length === 0) {
      return {
        originalCount: 0,
        batchedCount: 0,
        drawCalls: 0,
        reductionPercent: 0,
        efficiency: 0
      };
    }

    // Group by texture
    const textureGroups = new Map<string, number>();

    for (const sprite of sprites) {
      const key = this.getBatchKey(sprite);
      const currentCount = textureGroups.get(key) || 0;
      textureGroups.set(key, currentCount + 1);
    }

    const uniqueBatches = textureGroups.size;
    const drawCalls = uniqueBatches;

    // In a real implementation, you might batch multiple textures into fewer draw calls
    // For now, one batch per texture

    const reductionPercent = sprites.length > 0
      ? ((sprites.length - drawCalls) / sprites.length) * 100
      : 0;

    return {
      originalCount: sprites.length,
      batchedCount: sprites.length,
      drawCalls,
      reductionPercent,
      efficiency: reductionPercent / 100
    };
  }

  /**
   * Estimate number of batches
   */
  private estimateBatchCount(sprites: Sprite[]): number {
    if (sprites.length === 0) {
      return 0;
    }

    const uniqueTextures = new Set(sprites.map(s => s.textureId)).size;
    return uniqueTextures;
  }

  /**
   * Clear the queue
   */
  clear(): void {
    this.queue = [];
    this.dirtyRegions.clear();
    this.sortDirty = true;
  }

  /**
   * Get queue size
   */
  getSize(): number {
    return this.queue.length;
  }

  /**
   * Set maximum queue size
   */
  setMaxSize(size: number): void {
    this.maxSize = size;
  }

  /**
   * Enable/disable auto batching
   */
  setAutoBatch(enabled: boolean): void {
    this.autoBatch = enabled;
  }

  /**
   * Enable/disable batch on add
   */
  setBatchOnAdd(enabled: boolean): void {
    this.batchOnAdd = enabled;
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

  /**
   * Force sort
   */
  forceSort(): void {
    this.sortDirty = true;
    this.ensureSorted();
  }
}
