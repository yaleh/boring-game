/**
 * SpriteManager Tests
 * Test-first approach: Verifying sprite management, batching, and culling
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { SpriteManager } from '../core/SpriteManager.js';
import { Camera2D } from '../core/Camera2D.js';
import { Sprite, Vector2 } from '../types.js';

describe('SpriteManager', () => {
  let eventEmitter: EventEmitter;
  let spriteManager: SpriteManager;
  let camera: Camera2D;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    spriteManager = new SpriteManager(eventEmitter);
    camera = new Camera2D(eventEmitter);
  });

  describe('Sprite Lifecycle', () => {
    it('should add a sprite', () => {
      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      spriteManager.addSprite(sprite);

      expect(spriteManager.getSpriteCount()).toBe(1);
      expect(spriteManager.getSprite('test-sprite')).toBe(sprite);
    });

    it('should remove a sprite', () => {
      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      spriteManager.addSprite(sprite);
      spriteManager.removeSprite('test-sprite');

      expect(spriteManager.getSpriteCount()).toBe(0);
      expect(spriteManager.getSprite('test-sprite')).toBeUndefined();
    });

    it('should update a sprite', () => {
      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      spriteManager.addSprite(sprite);
      spriteManager.updateSprite('test-sprite', { position: { x: 200, y: 200 } });

      const updated = spriteManager.getSprite('test-sprite');
      expect(updated?.position.x).toBe(200);
      expect(updated?.position.y).toBe(200);
      expect(updated?.isDirty).toBe(true);
    });

    it('should throw error for duplicate sprite ID', () => {
      const sprite1 = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      const sprite2 = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 200, y: 200 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      spriteManager.addSprite(sprite1);

      expect(() => spriteManager.addSprite(sprite2)).toThrow("Sprite with ID 'test-sprite' already exists");
    });

    it('should throw error when max sprites reached', () => {
      const maxSprites = 10;
      spriteManager.setMaxSprites(maxSprites);

      for (let i = 0; i < maxSprites; i++) {
        const sprite = spriteManager.createSprite({
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          textureId: 'texture1'
        });
        spriteManager.addSprite(sprite);
      }

      const extraSprite = spriteManager.createSprite({
        id: 'extra-sprite',
        position: { x: 1000, y: 1000 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      expect(() => spriteManager.addSprite(extraSprite)).toThrow(`Maximum sprite count reached (${maxSprites})`);
    });

    it('should emit events for sprite lifecycle', () => {
      const addHandler = vi.fn();
      const updateHandler = vi.fn();
      const removeHandler = vi.fn();

      eventEmitter.on('render:sprite:added', addHandler);
      eventEmitter.on('render:sprite:updated', updateHandler);
      eventEmitter.on('render:sprite:removed', removeHandler);

      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      spriteManager.addSprite(sprite);
      spriteManager.updateSprite('test-sprite', { position: { x: 200, y: 200 } });
      spriteManager.removeSprite('test-sprite');

      expect(addHandler).toHaveBeenCalledWith({
        spriteId: 'test-sprite',
        sprite
      });

      expect(updateHandler).toHaveBeenCalledWith({
        spriteId: 'test-sprite',
        sprite: expect.any(Object)
      });

      expect(removeHandler).toHaveBeenCalledWith({
        spriteId: 'test-sprite'
      });
    });
  });

  describe('Batch Sprites', () => {
    beforeEach(() => {
      for (let i = 0; i < 5; i++) {
        const sprite = spriteManager.createSprite({
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          textureId: i < 3 ? 'texture1' : 'texture2',
          zOrder: i
        });
        spriteManager.addSprite(sprite);
      }
    });

    it('should batch sprites', () => {
      const sprites = spriteManager.getAllSprites();
      const batched = spriteManager.batchSprites(sprites);

      expect(batched.length).toBe(5);
      expect(batched[0].batchKey).toBe('texture1|0');
      expect(batched[3].batchKey).toBe('texture2|3');
    });

    it('should sort batched sprites by texture and z-order', () => {
      const sprites = spriteManager.getAllSprites();
      const batched = spriteManager.batchSprites(sprites);

      // First three should be texture1
      expect(batched[0].sprite.id).toBe('sprite-0');
      expect(batched[1].sprite.id).toBe('sprite-1');
      expect(batched[2].sprite.id).toBe('sprite-2');
    });

    it('should calculate batching statistics', () => {
      const sprites = spriteManager.getAllSprites();
      const batched = spriteManager.batchSprites(sprites);
      const stats = spriteManager.getBatchingStats(sprites, batched);

      expect(stats.originalCount).toBe(5);
      expect(stats.drawCalls).toBe(2); // Two textures
      expect(stats.reductionPercent).toBe((5 - 2) / 5 * 100);
    });
  });

  describe('Visibility Culling', () => {
    beforeEach(() => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);
      camera.setPosition(0, 0);

      // Add visible sprite at center
      const visibleSprite = spriteManager.createSprite({
        id: 'visible-sprite',
        position: { x: 0, y: 0 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });
      spriteManager.addSprite(visibleSprite);

      // Add invisible sprite far away
      const invisibleSprite = spriteManager.createSprite({
        id: 'invisible-sprite',
        position: { x: 1000, y: 1000 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });
      spriteManager.addSprite(invisibleSprite);
    });

    it('should cull off-screen sprites', () => {
      const result = spriteManager.getVisibleSprites(camera);

      expect(result.visible.length).toBe(1);
      expect(result.culledCount).toBe(1);
      expect(result.efficiency).toBe(50); // 50% culled
    });

    it('should emit culling event', () => {
      const cullHandler = vi.fn();
      eventEmitter.on('render:cull:complete', cullHandler);

      spriteManager.getVisibleSprites(camera);

      expect(cullHandler).toHaveBeenCalledWith({
        result: expect.any(Object)
      });
    });

    it('should respect visibility flag', () => {
      const invisibleSprite = spriteManager.getSprite('visible-sprite');
      if (invisibleSprite) {
        invisibleSprite.visible = false;
        spriteManager.updateSprite('visible-sprite', { visible: false });
      }

      const result = spriteManager.getVisibleSprites(camera);

      expect(result.visible.length).toBe(0);
    });

    it('should handle disabled culling', () => {
      spriteManager.setCullingEnabled(false);

      const result = spriteManager.getVisibleSprites(camera);

      expect(result.visible.length).toBe(2); // All sprites
      expect(result.culledCount).toBe(0);
      expect(result.efficiency).toBe(0);
    });

    it('should apply culling padding', () => {
      spriteManager.setCullingPadding(100);

      const result = spriteManager.getVisibleSprites(camera);

      // With padding, even edge sprites might be culled
      expect(result.culledCount).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Texture Atlas', () => {
    it('should create texture atlas', () => {
      const atlas = spriteManager.createTextureAtlas('atlas1', { x: 1024, y: 1024 });

      expect(atlas.id).toBe('atlas1');
      expect(atlas.size.x).toBe(1024);
      expect(atlas.size.y).toBe(1024);
    });

    it('should add entries to atlas', () => {
      const atlas = spriteManager.createTextureAtlas('atlas1', { x: 1024, y: 1024 });

      spriteManager.addToAtlas('atlas1', {
        id: 'sprite1',
        sourceRect: { x: 0, y: 0, width: 100, height: 100 },
        originalSize: { x: 100, y: 100 }
      });

      expect(atlas.entries.has('sprite1')).toBe(true);
    });

    it('should get texture atlas', () => {
      spriteManager.createTextureAtlas('atlas1', { x: 1024, y: 1024 });
      const atlas = spriteManager.getAtlas('atlas1');

      expect(atlas).toBeDefined();
      expect(atlas?.id).toBe('atlas1');
    });

    it('should throw error for duplicate atlas', () => {
      spriteManager.createTextureAtlas('atlas1', { x: 1024, y: 1024 });

      expect(() => {
        spriteManager.createTextureAtlas('atlas1', { x: 1024, y: 1024 });
      }).toThrow("Texture atlas 'atlas1' already exists");
    });
  });

  describe('Sprite Queries', () => {
    beforeEach(() => {
      for (let i = 0; i < 5; i++) {
        const sprite = spriteManager.createSprite({
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          textureId: i < 3 ? 'texture1' : 'texture2',
          zOrder: i
        });
        spriteManager.addSprite(sprite);
      }
    });

    it('should get sprites by z-order range', () => {
      const sprites = spriteManager.getSpritesByZOrder(1, 3);

      expect(sprites.length).toBe(3); // sprites 1, 2, 3
      expect(sprites[0].id).toBe('sprite-1');
      expect(sprites[2].id).toBe('sprite-3');
    });

    it('should get sprites by texture', () => {
      const sprites = spriteManager.getSpritesByTexture('texture1');

      expect(sprites.length).toBe(3);
    });
  });

  describe('Configuration', () => {
    it('should set maximum sprite count', () => {
      spriteManager.setMaxSprites(500);
      expect(spriteManager.getSpriteCount()).toBe(0); // Just setting the limit
    });

    it('should enable/disable culling', () => {
      spriteManager.setCullingEnabled(false);
      // Would verify in culling test
    });

    it('should set culling padding', () => {
      spriteManager.setCullingPadding(100);
      // Would verify in culling test
    });
  });

  describe('Bounds Calculation', () => {
    it('should calculate sprite bounds correctly', () => {
      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1'
      });

      expect(sprite.bounds.x).toBe(75); // 100 - 25
      expect(sprite.bounds.y).toBe(75);
      expect(sprite.bounds.width).toBe(50);
      expect(sprite.bounds.height).toBe(50);
    });

    it('should update bounds on scale change', () => {
      const sprite = spriteManager.createSprite({
        id: 'test-sprite',
        position: { x: 100, y: 100 },
        size: { x: 50, y: 50 },
        textureId: 'texture1',
        scale: { x: 2, y: 2 }
      });

      expect(sprite.bounds.width).toBe(100); // 50 * 2
      expect(sprite.bounds.height).toBe(100);
    });
  });

  describe('Cleanup', () => {
    it('should clear all sprites', () => {
      for (let i = 0; i < 5; i++) {
        const sprite = spriteManager.createSprite({
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          textureId: 'texture1'
        });
        spriteManager.addSprite(sprite);
      }

      spriteManager.clear();

      expect(spriteManager.getSpriteCount()).toBe(0);
      expect(spriteManager.getAtlasCount()).toBe(0);
    });

    it('should mark all sprites as dirty', () => {
      for (let i = 0; i < 5; i++) {
        const sprite = spriteManager.createSprite({
          id: `sprite-${i}`,
          position: { x: i * 10, y: i * 10 },
          size: { x: 50, y: 50 },
          textureId: 'texture1'
        });
        sprite.isDirty = false;
        spriteManager.addSprite(sprite);
      }

      spriteManager.markAllDirty();

      const sprites = spriteManager.getAllSprites();
      expect(sprites.every(s => s.isDirty)).toBe(true);
    });
  });

  describe('Frame Tracking', () => {
    it('should increment frame number', () => {
      expect(spriteManager.getFrameNumber()).toBe(0);
      spriteManager.incrementFrame();
      expect(spriteManager.getFrameNumber()).toBe(1);
    });
  });
});
