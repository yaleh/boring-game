/**
 * RenderQueue Tests
 * Test-first approach: Verifying priority-based rendering and automatic batching
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { RenderQueue } from '../core/RenderQueue.js';
import { Camera2D } from '../core/Camera2D.js';
import { Sprite, RenderQueueItem } from '../types.js';

describe('RenderQueue', () => {
  let eventEmitter: EventEmitter;
  let renderQueue: RenderQueue;
  let camera: Camera2D;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    renderQueue = new RenderQueue(eventEmitter);
    camera = new Camera2D(eventEmitter);
  });

  describe('Queue Management', () => {
    it('should add sprite to queue', () => {
      const sprite: Sprite = {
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

      renderQueue.addSprite(sprite);

      expect(renderQueue.getSize()).toBe(1);
    });

    it('should remove sprite from queue', () => {
      const sprite: Sprite = {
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

      renderQueue.addSprite(sprite);
      renderQueue.removeSprite('test-sprite');

      expect(renderQueue.getSize()).toBe(0);
    });

    it('should update sprite in queue', () => {
      const sprite: Sprite = {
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

      renderQueue.addSprite(sprite);
      renderQueue.updateSprite('test-sprite', { position: { x: 200, y: 200 } });

      const items = renderQueue.getItems();
      expect(items[0].sprite.position.x).toBe(200);
    });

    it('should throw error when queue is full', () => {
      const maxSize = 5;
      renderQueue.setMaxSize(maxSize);

      for (let i = 0; i < maxSize; i++) {
        const sprite: Sprite = {
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          zOrder: 0,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        };
        renderQueue.addSprite(sprite);
      }

      const extraSprite: Sprite = {
        id: 'extra-sprite',
        position: { x: 1000, y: 1000 },
        size: { x: 50, y: 50 },
        zOrder: 0,
        visible: true,
        rotation: 0,
        scale: { x: 1, y: 1 },
        textureId: 'texture1',
        bounds: { x: 0, y: 0, width: 50, height: 50 },
        isDirty: false,
        lastFrame: 0,
        renderPriority: 0
      };

      expect(() => renderQueue.addSprite(extraSprite)).toThrow(`Render queue full (max: ${maxSize})`);
    });

    it('should emit events for sprite operations', () => {
      const addHandler = vi.fn();
      const updateHandler = vi.fn();
      const removeHandler = vi.fn();

      eventEmitter.on('render:sprite:added', addHandler);
      eventEmitter.on('render:sprite:updated', updateHandler);
      eventEmitter.on('render:sprite:removed', removeHandler);

      const sprite: Sprite = {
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

      renderQueue.addSprite(sprite);
      renderQueue.updateSprite('test-sprite', { position: { x: 200, y: 200 } });
      renderQueue.removeSprite('test-sprite');

      expect(addHandler).toHaveBeenCalled();
      expect(updateHandler).toHaveBeenCalled();
      expect(removeHandler).toHaveBeenCalled();
    });
  });

  describe('Priority Sorting', () => {
    beforeEach(() => {
      const sprites = [
        {
          id: 'sprite-low-priority',
          position: { x: 0, y: 0 },
          size: { x: 50, y: 50 },
          zOrder: 100,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 10
        },
        {
          id: 'sprite-high-priority',
          position: { x: 0, y: 0 },
          size: { x: 50, y: 50 },
          zOrder: 0,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        },
        {
          id: 'sprite-mid-priority',
          position: { x: 0, y: 0 },
          size: { x: 50, y: 50 },
          zOrder: 50,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 5
        }
      ];

      for (const sprite of sprites) {
        renderQueue.addSprite(sprite);
      }
    });

    it('should sort by render priority first', () => {
      const items = renderQueue.getItems();

      expect(items[0].sprite.renderPriority).toBe(0); // High priority
      expect(items[1].sprite.renderPriority).toBe(5);  // Mid priority
      expect(items[2].sprite.renderPriority).toBe(10); // Low priority
    });

    it('should sort by z-order as secondary key', () => {
      const allItems = renderQueue.getItems();

      // All same priority, should sort by z-order
      const samePrioritySprites = [
        {
          id: 'sprite-a',
          position: { x: 0, y: 0 },
          size: { x: 50, y: 50 },
          zOrder: 50,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        },
        {
          id: 'sprite-b',
          position: { x: 0, y: 0 },
          size: { x: 50, y: 50 },
          zOrder: 10,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        }
      ];

      renderQueue.clear();
      renderQueue.addSprite(samePrioritySprites[0]);
      renderQueue.addSprite(samePrioritySprites[1]);

      const items = renderQueue.getItems();
      expect(items[0].sprite.zOrder).toBe(10); // Lower z-order first
      expect(items[1].sprite.zOrder).toBe(50);
    });

    it('should update sort key when sprite updated', () => {
      renderQueue.updateSprite('sprite-low-priority', { renderPriority: -5 });

      const items = renderQueue.getItems();
      expect(items[0].sprite.id).toBe('sprite-low-priority');
    });
  });

  describe('Visible Items', () => {
    beforeEach(() => {
      const visibleSprite: Sprite = {
        id: 'visible-sprite',
        position: { x: 0, y: 0 },
        size: { x: 50, y: 50 },
        zOrder: 0,
        visible: true,
        rotation: 0,
        scale: { x: 1, y: 1 },
        textureId: 'texture1',
        bounds: { x: 0, y: 0, width: 50, height: 50 },
        isDirty: false,
        lastFrame: 0,
        renderPriority: 0
      };

      const invisibleSprite: Sprite = {
        id: 'invisible-sprite',
        position: { x: 0, y: 0 },
        size: { x: 50, y: 50 },
        zOrder: 0,
        visible: false,
        rotation: 0,
        scale: { x: 1, y: 1 },
        textureId: 'texture1',
        bounds: { x: 0, y: 0, width: 50, height: 50 },
        isDirty: false,
        lastFrame: 0,
        renderPriority: 0
      };

      renderQueue.addSprite(visibleSprite);
      renderQueue.addSprite(invisibleSprite);
    });

    it('should filter visible items', () => {
      const visibleItems = renderQueue.getVisibleItems();

      expect(visibleItems.length).toBe(1);
      expect(visibleItems[0].sprite.id).toBe('visible-sprite');
    });

    it('should update visibility when sprite changed', () => {
      renderQueue.updateSprite('invisible-sprite', { visible: true });

      const visibleItems = renderQueue.getVisibleItems();
      expect(visibleItems.length).toBe(2);
    });
  });

  describe('Queue Processing', () => {
    beforeEach(() => {
      for (let i = 0; i < 5; i++) {
        const sprite: Sprite = {
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          zOrder: i,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: i < 3 ? 'texture1' : 'texture2',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        };
        renderQueue.addSprite(sprite);
      }
    });

    it('should process queue and return items with stats', () => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);

      const result = renderQueue.process(camera);

      expect(result.items.length).toBe(5);
      expect(result.batchingStats.originalCount).toBe(5);
    });

    it('should emit batching event', () => {
      const batchHandler = vi.fn();
      eventEmitter.on('render:batch:created', batchHandler);

      renderQueue.process(camera);

      expect(batchHandler).toHaveBeenCalledWith({
        batchCount: expect.any(Number),
        stats: expect.any(Object)
      });
    });

    it('should get batches', () => {
      const batches = renderQueue.getBatches();

      expect(batches.length).toBe(5);
      expect(batches[0].batchKey).toBe('texture1|0');
    });

    it('should sort batches by texture and z-order', () => {
      const batches = renderQueue.getBatches();

      // All texture1 sprites should come first
      expect(batches[0].batchKey).toBe('texture1|0');
      expect(batches[3].batchKey).toBe('texture2|3');
    });
  });

  describe('Dirty Regions', () => {
    it('should mark region as dirty', () => {
      const region = { x: 0, y: 0, width: 100, height: 100 };

      renderQueue.markDirty('test-sprite', region);

      const dirtyRegions = renderQueue.getDirtyRegions();
      expect(dirtyRegions.has('test-sprite')).toBe(true);
    });

    it('should clear dirty regions', () => {
      renderQueue.markDirty('sprite1', { x: 0, y: 0, width: 100, height: 100 });
      renderQueue.markDirty('sprite2', { x: 100, y: 100, width: 100, height: 100 });

      renderQueue.clearDirtyRegions();

      const dirtyRegions = renderQueue.getDirtyRegions();
      expect(dirtyRegions.size).toBe(0);
    });
  });

  describe('Configuration', () => {
    it('should set maximum queue size', () => {
      renderQueue.setMaxSize(100);
      expect(renderQueue.getSize()).toBe(0);
    });

    it('should enable/disable auto batch', () => {
      renderQueue.setAutoBatch(false);
      // Would verify in processing tests
    });

    it('should enable/disable batch on add', () => {
      renderQueue.setBatchOnAdd(false);
      // Would verify in processing tests
    });
  });

  describe('Frame Tracking', () => {
    it('should increment frame number', () => {
      expect(renderQueue.getFrameNumber()).toBe(0);
      renderQueue.incrementFrame();
      expect(renderQueue.getFrameNumber()).toBe(1);
    });

    it('should force sort', () => {
      const sprite1: Sprite = {
        id: 'sprite1',
        position: { x: 0, y: 0 },
        size: { x: 50, y: 50 },
        zOrder: 10,
        visible: true,
        rotation: 0,
        scale: { x: 1, y: 1 },
        textureId: 'texture1',
        bounds: { x: 0, y: 0, width: 50, height: 50 },
        isDirty: false,
        lastFrame: 0,
        renderPriority: 0
      };

      renderQueue.addSprite(sprite1);

      // Force sort without triggering normal sort
      renderQueue.forceSort();

      const items = renderQueue.getItems();
      expect(items.length).toBe(1);
    });
  });

  describe('Queue Retrieval', () => {
    beforeEach(() => {
      for (let i = 0; i < 3; i++) {
        const sprite: Sprite = {
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          zOrder: i,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        };
        renderQueue.addSprite(sprite);
      }
    });

    it('should return copy of items', () => {
      const items1 = renderQueue.getItems();
      const items2 = renderQueue.getItems();

      // Should be equal but not same reference
      expect(items1).toEqual(items2);
      expect(items1).not.toBe(items2);
    });

    it('should return sorted items', () => {
      const items = renderQueue.getItems();

      // Should be sorted by priority, z-order, texture
      expect(items[0].sprite.id).toBe('sprite-0');
      expect(items[1].sprite.id).toBe('sprite-1');
      expect(items[2].sprite.id).toBe('sprite-2');
    });
  });

  describe('Cleanup', () => {
    beforeEach(() => {
      for (let i = 0; i < 5; i++) {
        const sprite: Sprite = {
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          zOrder: i,
          visible: true,
          rotation: 0,
          scale: { x: 1, y: 1 },
          textureId: 'texture1',
          bounds: { x: 0, y: 0, width: 50, height: 50 },
          isDirty: false,
          lastFrame: 0,
          renderPriority: 0
        };
        renderQueue.addSprite(sprite);
      }

      renderQueue.markDirty('sprite1', { x: 0, y: 0, width: 100, height: 100 });
    });

    it('should clear queue and dirty regions', () => {
      renderQueue.clear();

      expect(renderQueue.getSize()).toBe(0);
      expect(renderQueue.getDirtyRegions().size).toBe(0);
    });
  });
});
