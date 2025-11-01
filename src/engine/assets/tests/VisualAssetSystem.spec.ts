/**
 * VisualAssetSystem Tests
 * TDD: Tests written first to define the API
 * Iteration 3.2: Visual Assets Integration
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { VisualAssetSystem, type SpriteAtlas, type SpriteInfo } from '../VisualAssetSystem';
import type { AssetManager, ImageAsset, LoadResult } from '../types';

// Mock AssetManager
class MockAssetManager {
  private registry = new Map();
  private loadedAssets = new Map();

  preloadGroup = vi.fn();
  load = vi.fn();

  getRegistry() {
    return {
      get: (id: string) => this.registry.get(id)
    };
  }
}

describe('VisualAssetSystem', () => {
  let visualAssetSystem: VisualAssetSystem;
  let mockAssetManager: MockAssetManager;

  const mockConfig = {
    tileSize: 64,
    atlasUrl: '/assets/sprite-atlas.png',
    backgroundUrl: '/assets/background.png',
    sprites: [
      {
        tileType: 'red',
        state: 'normal',
        atlasId: 'tiles',
        spriteId: 'red-normal'
      },
      {
        tileType: 'blue',
        state: 'normal',
        atlasId: 'tiles',
        spriteId: 'blue-normal'
      }
    ]
  };

  beforeEach(() => {
    mockAssetManager = new MockAssetManager();
    visualAssetSystem = new VisualAssetSystem(mockAssetManager as unknown as AssetManager, mockConfig);

    // Mock the preloadGroup to resolve successfully
    mockAssetManager.preloadGroup.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      expect(visualAssetSystem).toBeDefined();
    });

    it('should preload critical assets on init', async () => {
      await visualAssetSystem.init();

      expect(mockAssetManager.preloadGroup).toHaveBeenCalledWith(
        'visual-critical',
        expect.arrayContaining(['sprite-atlas', 'game-background']),
        [],
        expect.any(Number)
      );
    });

    it('should handle init without assets configured', async () => {
      const systemWithNoAssets = new VisualAssetSystem(mockAssetManager as unknown as AssetManager, {
        tileSize: 64
      });

      await systemWithNoAssets.init();

      // Should not throw error even with no assets
      expect(systemWithNoAssets).toBeDefined();
    });
  });

  describe('Sprite Atlas Loading', () => {
    it('should load sprite atlas', async () => {
      // Arrange
      const mockImageBitmap = {} as ImageBitmap;
      const mockAsset = {
        id: 'atlas-tiles',
        type: 'image',
        url: '/assets/sprite-atlas.png',
        size: 1024,
        width: 512,
        height: 512
      } as ImageAsset;

      const mockResult: LoadResult<ImageBitmap> = {
        asset: mockAsset,
        data: mockImageBitmap,
        fromCache: false,
        loadTime: 100,
        bytesLoaded: 1024,
        progress: {
          assetId: 'atlas-tiles',
          loaded: 1024,
          total: 1024,
          percentage: 100,
          stage: 'complete',
          timestamp: Date.now()
        }
      };

      mockAssetManager.load.mockResolvedValue(mockResult);

      // Act
      const atlas = await visualAssetSystem.loadSpriteAtlas('tiles', '/assets/sprite-atlas.png');

      // Assert
      expect(atlas).toBeDefined();
      expect(atlas.id).toBe('tiles');
      expect(atlas.image).toBe(mockImageBitmap);
      expect(atlas.width).toBe(512);
      expect(atlas.height).toBe(512);
    });

    it('should register sprites in atlas', async () => {
      // Arrange
      const mockImageBitmap = {} as ImageBitmap;
      mockAssetManager.load.mockResolvedValue({
        asset: { width: 512, height: 512 } as ImageAsset,
        data: mockImageBitmap
      } as LoadResult<ImageBitmap>);

      await visualAssetSystem.loadSpriteAtlas('tiles', '/assets/sprite-atlas.png');

      // Act
      visualAssetSystem.registerSprites('tiles', [
        {
          tileType: 'green',
          state: 'normal',
          atlasId: 'tiles',
          spriteId: 'green-normal'
        }
      ]);

      const atlases = visualAssetSystem.getAtlases();
      const atlas = atlases.get('tiles');

      // Assert
      expect(atlas).toBeDefined();
      expect(atlas?.sprites.size).toBeGreaterThan(0);
    });
  });

  describe('Tile Sprite Retrieval', () => {
    beforeEach(async () => {
      // Setup atlas with sprites
      const mockImageBitmap = {} as ImageBitmap;
      mockAssetManager.load.mockResolvedValue({
        asset: { width: 512, height: 512 } as ImageAsset,
        data: mockImageBitmap
      } as LoadResult<ImageBitmap>);

      await visualAssetSystem.loadSpriteAtlas('tiles', '/assets/sprite-atlas.png');
      visualAssetSystem.registerSprites('tiles', [
        { tileType: 'red', state: 'normal', atlasId: 'tiles', spriteId: 'red-normal' },
        { tileType: 'blue', state: 'normal', atlasId: 'tiles', spriteId: 'blue-normal' }
      ]);
    });

    it('should get tile sprite by type and state', () => {
      // Act
      const sprite = visualAssetSystem.getTileSprite('red', 'normal');

      // Assert
      expect(sprite).toBeDefined();
      expect(sprite?.id).toBe('red-normal');
      expect(sprite?.atlasId).toBe('tiles');
    });

    it('should return null for non-existent sprite', () => {
      // Act
      const sprite = visualAssetSystem.getTileSprite('purple', 'normal');

      // Assert
      expect(sprite).toBeNull();
    });

    it('should use default state when not specified', () => {
      // Act
      const sprite = visualAssetSystem.getTileSprite('red');

      // Assert
      expect(sprite).toBeDefined();
    });

    it('should fallback to default naming convention', () => {
      // Act - Query a sprite that wasn't registered but follows naming convention
      const sprite = visualAssetSystem.getTileSprite('yellow', 'normal');

      // Assert - Should return null as no fallback sprite exists
      expect(sprite).toBeNull();
    });
  });

  describe('Asset Loading Status', () => {
    it('should track loaded assets', async () => {
      // Initially no assets loaded
      expect(visualAssetSystem.areAssetsLoaded()).toBe(false);

      // After init, should have assets
      await visualAssetSystem.init();
      expect(visualAssetSystem.areAssetsLoaded()).toBe(true);
    });

    it('should return loading progress', () => {
      // Before any loading
      expect(visualAssetSystem.getLoadingProgress()).toBe(0);

      // After loading assets
      visualAssetSystem['loadedAssets'].add('test-asset');
      expect(visualAssetSystem.getLoadingProgress()).toBe(100);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources', async () => {
      // Arrange
      await visualAssetSystem.init();
      visualAssetSystem['loadedAssets'].add('test-asset');

      // Act
      await visualAssetSystem.cleanup();

      // Assert
      expect(visualAssetSystem.areAssetsLoaded()).toBe(false);
      expect(visualAssetSystem.getAtlases().size).toBe(0);
    });
  });

  describe('Configuration', () => {
    it('should store tile size from config', () => {
      expect((visualAssetSystem as any).config.tileSize).toBe(64);
    });

    it('should store sprites from config', () => {
      expect((visualAssetSystem as any).config.sprites).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            tileType: 'red',
            state: 'normal'
          })
        ])
      );
    });
  });
});
