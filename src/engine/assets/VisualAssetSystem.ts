/**
 * Visual Asset System - Game-specific visual asset management
 * Integrates with AssetManager to provide game-focused asset loading
 * Iteration 3.2: Visual Assets Integration
 */

import type {
  AssetManager,
  Asset,
  ImageAsset,
  LoadResult,
  LoadOptions
} from './types.js';

import {
  AssetType,
  AssetPriority
} from './types.js';

export interface SpriteInfo {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  atlasId: string;
}

export interface SpriteAtlas {
  id: string;
  image: ImageBitmap;
  sprites: Map<string, SpriteInfo>;
  width: number;
  height: number;
}

export interface TileSpriteConfig {
  tileType: string;
  state: string;
  atlasId: string;
  spriteId: string;
}

export interface VisualAssetConfig {
  tileSize: number;
  atlasUrl?: string;
  sprites?: TileSpriteConfig[];
  backgroundUrl?: string;
  uiSprites?: Record<string, string>;
}

/**
 * Visual Asset System for game-specific visual assets
 */
export class VisualAssetSystem {
  private assetManager: AssetManager;
  private atlases: Map<string, SpriteAtlas> = new Map();
  private loadedAssets: Set<string> = new Set();
  private config: VisualAssetConfig;

  constructor(assetManager: AssetManager, config: VisualAssetConfig) {
    this.assetManager = assetManager;
    this.config = config;
  }

  /**
   * Initialize the visual asset system
   */
  async init(): Promise<void> {
    // Preload critical visual assets
    await this.preloadCriticalAssets();

    // Mark that we've attempted to load assets
    if (this.config.atlasUrl || this.config.backgroundUrl) {
      this.loadedAssets.add('critical-assets');
    }
  }

  /**
   * Preload critical game assets
   */
  private async preloadCriticalAssets(): Promise<void> {
    const criticalAssets: string[] = [];

    // Add sprite atlas if configured
    if (this.config.atlasUrl) {
      criticalAssets.push('sprite-atlas');
    }

    // Add background if configured
    if (this.config.backgroundUrl) {
      criticalAssets.push('game-background');
    }

    if (criticalAssets.length > 0) {
      await this.assetManager.preloadGroup(
        'visual-critical',
        criticalAssets,
        [],
        AssetPriority.CRITICAL
      );
    }
  }

  /**
   * Load a sprite atlas
   */
  async loadSpriteAtlas(atlasId: string, imageUrl: string): Promise<SpriteAtlas> {
    const assetId = `atlas-${atlasId}`;
    this.loadedAssets.add(assetId);

    const result = await this.assetManager.load<ImageBitmap>(assetId, {
      priority: AssetPriority.HIGH,
      cache: true
    });

    const atlas: SpriteAtlas = {
      id: atlasId,
      image: result.data,
      sprites: new Map(),
      width: (result.asset as ImageAsset).width,
      height: (result.asset as ImageAsset).height
    };

    this.atlases.set(atlasId, atlas);
    return atlas;
  }

  /**
   * Register sprites in an atlas
   */
  registerSprites(atlasId: string, sprites: TileSpriteConfig[]): void {
    const atlas = this.atlases.get(atlasId);
    if (!atlas) {
      throw new Error(`Atlas '${atlasId}' not loaded`);
    }

    sprites.forEach(spriteConfig => {
      atlas.sprites.set(spriteConfig.spriteId, {
        id: spriteConfig.spriteId,
        x: 0, // Would be calculated from atlas data
        y: 0,
        width: this.config.tileSize,
        height: this.config.tileSize,
        atlasId: atlasId
      });
    });
  }

  /**
   * Get sprite for a tile
   */
  getTileSprite(tileType: string, state: string = 'normal'): SpriteInfo | null {
    // First check config-based sprites
    const configSprite = this.config.sprites?.find(
      s => s.tileType === tileType && s.state === state
    );

    if (configSprite) {
      const atlas = this.atlases.get(configSprite.atlasId);
      if (atlas) {
        return atlas.sprites.get(configSprite.spriteId) || null;
      }
    }

    // Fallback to default naming convention
    const defaultId = `${tileType}-${state}`;
    for (const atlas of this.atlases.values()) {
      const sprite = atlas.sprites.get(defaultId);
      if (sprite) {
        return sprite;
      }
    }

    return null;
  }

  /**
   * Get all loaded atlases
   */
  getAtlases(): Map<string, SpriteAtlas> {
    return this.atlases;
  }

  /**
   * Check if assets are loaded
   */
  areAssetsLoaded(): boolean {
    return this.loadedAssets.size > 0;
  }

  /**
   * Get loading progress
   */
  getLoadingProgress(): number {
    // Simplified progress calculation
    return this.loadedAssets.size > 0 ? 100 : 0;
  }

  /**
   * Cleanup
   */
  async cleanup(): Promise<void> {
    this.atlases.clear();
    this.loadedAssets.clear();
  }
}
