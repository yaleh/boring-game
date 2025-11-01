/**
 * Asset Manager - Central coordination for asset loading, caching, preloading, and streaming
 * Integrates all systems: Registry, Cache, Preloading, and Streaming
 */

import type {
  AssetManagerConfig,
  AssetManagerEvents,
  LoadOptions,
  LoadResult,
  Asset,
  AssetType,
  AssetManagerStats,
  AssetMetrics,
  CacheStats,
  AssetPerformanceMetrics,
  GameIntegrationConfig
} from './types.js';

import {
  DEFAULT_ASSET_MANAGER_CONFIG,
  ASSET_LOADING_THRESHOLDS,
  AssetLoadState,
  AssetType as Type,
  AssetPriority,
  LoadingStrategy,
  CacheStorageType
} from './types.js';

import { AssetRegistry } from './AssetRegistry.js';
import { CacheLayer } from './CacheLayer.js';
import { PreloadingSystem } from './PreloadingSystem.js';
import { StreamingManager } from './StreamingManager.js';

export class AssetManager {
  private config: Required<AssetManagerConfig>;
  private eventEmitter: any; // EventEmitter from core
  private registry: AssetRegistry;
  private cache: CacheLayer;
  private preloading: PreloadingSystem;
  private streaming: StreamingManager;

  // Metrics and stats
  private metrics: AssetMetrics;
  private initialized = false;

  // Loading queue
  private loadQueue: Array<{
    assetId: string;
    resolve: (result: LoadResult) => void;
    reject: (error: Error) => void;
    startTime: number;
  }> = [];

  private activeLoads = 0;

  constructor(
    eventEmitter: any,
    config: AssetManagerConfig = {},
    private gameIntegration?: GameIntegrationConfig
  ) {
    this.config = {
      maxConcurrentLoads: config.maxConcurrentLoads ?? DEFAULT_ASSET_MANAGER_CONFIG.maxConcurrentLoads,
      defaultTimeout: config.defaultTimeout ?? DEFAULT_ASSET_MANAGER_CONFIG.defaultTimeout,
      defaultRetryCount: config.defaultRetryCount ?? DEFAULT_ASSET_MANAGER_CONFIG.defaultRetryCount,
      enablePreloading: config.enablePreloading ?? DEFAULT_ASSET_MANAGER_CONFIG.enablePreloading,
      enableStreaming: config.enableStreaming ?? DEFAULT_ASSET_MANAGER_CONFIG.enableStreaming,
      enableCache: config.enableCache ?? DEFAULT_ASSET_MANAGER_CONFIG.enableCache,
      cacheConfig: config.cacheConfig ?? DEFAULT_ASSET_MANAGER_CONFIG.cacheConfig,
      streamingConfig: config.streamingConfig ?? DEFAULT_ASSET_MANAGER_CONFIG.streamingConfig,
      enableMetrics: config.enableMetrics ?? DEFAULT_ASSET_MANAGER_CONFIG.enableMetrics,
      enableProgressTracking: config.enableProgressTracking ?? DEFAULT_ASSET_MANAGER_CONFIG.enableProgressTracking,
      assetRoot: config.assetRoot ?? DEFAULT_ASSET_MANAGER_CONFIG.assetRoot,
      retryDelay: config.retryDelay ?? DEFAULT_ASSET_MANAGER_CONFIG.retryDelay,
      networkTimeout: config.networkTimeout ?? DEFAULT_ASSET_MANAGER_CONFIG.networkTimeout
    };

    this.eventEmitter = eventEmitter;

    // Initialize systems
    this.registry = new AssetRegistry();
    this.cache = new CacheLayer(this.config.cacheConfig);
    this.preloading = new PreloadingSystem();
    this.streaming = new StreamingManager(this.config.streamingConfig);

    // Initialize metrics
    this.metrics = {
      totalLoads: 0,
      successfulLoads: 0,
      failedLoads: 0,
      cacheHits: 0,
      cacheMisses: 0,
      totalBytesLoaded: 0,
      averageLoadTime: 0,
      minLoadTime: Infinity,
      maxLoadTime: 0,
      preloadTime: 0,
      streamTime: 0,
      networkRequests: 0,
      retryCount: 0
    };
  }

  /**
   * Initialize the Asset Manager
   */
  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    // Initialize cache
    await this.cache.init();

    this.initialized = true;

    // Emit initialization event
    this.emit('asset:init', {
      timestamp: Date.now()
    });

    // Start processing queue
    this.processQueue();
  }

  /**
   * Register an asset
   */
  registerAsset(asset: Asset, options: LoadOptions = {}): void {
    this.ensureInitialized();
    this.registry.register(asset, options);

    this.emit('asset:register', {
      assetId: asset.id,
      asset
    });
  }

  /**
   * Load a single asset
   */
  async load<T = unknown>(assetId: string, options: LoadOptions = {}): Promise<LoadResult<T>> {
    this.ensureInitialized();

    const startTime = Date.now();
    const asset = this.registry.get(assetId)?.asset;

    if (!asset) {
      throw new Error(`Asset '${assetId}' not registered`);
    }

    this.metrics.totalLoads++;
    this.emit('asset:load:start', { assetId, asset });

    try {
      // Try cache first if enabled
      if (options.cache !== false && this.config.enableCache) {
        const cached = await this.getFromCache<T>(assetId);
        if (cached) {
          this.metrics.cacheHits++;
          this.metrics.successfulLoads++;

          const loadTime = Date.now() - startTime;
          this.updateLoadTimeMetrics(loadTime);

          this.emit('cache:hit', {
            assetId,
            storageType: cached.storageType
          });

          this.emit('asset:load:complete', {
            assetId,
            result: cached
          });

          return cached;
        }
        this.metrics.cacheMisses++;
      }

      // Load from network
      const result = await this.loadFromNetwork<T>(assetId, asset, options, startTime);

      this.metrics.successfulLoads++;

      // Cache if enabled
      if (options.cache !== false && this.config.enableCache) {
        await this.cache.set(assetId, {
          asset,
          data: result.data,
          timestamp: Date.now(),
          accessCount: 1,
          lastAccess: Date.now(),
          size: result.bytesLoaded,
          ttl: this.config.cacheConfig.defaultTTL,
          storageType: CacheStorageType.MEMORY, // Will be stored in both
          version: asset.version || '1.0.0'
        });
      }

      this.emit('asset:load:complete', { assetId, result });

      return result;
    } catch (error) {
      this.metrics.failedLoads++;
      const err = error as Error;

      this.registry.markError(assetId, err);
      this.emit('asset:load:error', { assetId, error: err, asset });

      throw err;
    }
  }

  /**
   * Load multiple assets
   */
  async loadBatch<T = unknown>(
    assetIds: string[],
    options: LoadOptions = {}
  ): Promise<Map<string, LoadResult<T>>> {
    this.ensureInitialized();

    const results = new Map<string, LoadResult<T>>();

    if (options.dependencies && options.dependencies.length > 0) {
      // Sequential load for dependencies
      for (const assetId of assetIds) {
        const result = await this.load<T>(assetId, options);
        results.set(assetId, result);
      }
    } else {
      // Parallel load
      const promises = assetIds.map(async (assetId) => {
        try {
          const result = await this.load<T>(assetId, options);
          return { assetId, result, error: null };
        } catch (error) {
          return { assetId, result: null, error: error as Error };
        }
      });

      const settled = await Promise.all(promises);

      for (const { assetId, result, error } of settled) {
        if (error) {
          throw error;
        }
        if (result) {
          results.set(assetId, result);
        }
      }
    }

    return results;
  }

  /**
   * Unload an asset
   */
  async unload(assetId: string): Promise<void> {
    this.ensureInitialized();

    const entry = this.registry.get(assetId);
    if (!entry) {
      return;
    }

    // Remove from cache
    if (this.config.enableCache) {
      await this.cache.delete(assetId);
    }

    // Unregister
    this.registry.unregister(assetId);

    this.emit('asset:unload', { assetId });
  }

  /**
   * Preload a group of assets
   */
  async preloadGroup(
    groupId: string,
    assets: string[],
    dependencies: any[] = [],
    priority: AssetPriority = AssetPriority.HIGH
  ): Promise<void> {
    this.ensureInitialized();

    if (!this.config.enablePreloading) {
      throw new Error('Preloading is not enabled');
    }

    this.preloading.registerGroup({
      id: groupId,
      assets,
      dependencies,
      priority,
      parallel: true
    });

    this.emit('preload:start', { groupId });

    const result = await this.preloading.loadGroup(groupId, (assetId) => {
      const options = this.registry.get(assetId)?.loadOptions || {};
      return this.load(assetId, options);
    });

    if (result.success) {
      this.emit('preload:complete', {
        groupId,
        duration: result.duration
      });
    } else {
      this.emit('preload:error', {
        groupId,
        errors: result.errors
      });
      throw new Error(`Preload group '${groupId}' failed: ${result.errors.map(e => e.message).join(', ')}`);
    }
  }

  /**
   * Get cached asset
   */
  private async getFromCache<T>(assetId: string): Promise<LoadResult<T> | null> {
    const cacheKey = this.getCacheKey(assetId);
    const entry = await this.cache.get<T>(cacheKey);

    if (!entry) {
      this.emit('cache:miss', { assetId });
      return null;
    }

    return {
      asset: entry.asset,
      data: entry.data,
      fromCache: true,
      loadTime: 0, // Cache hit, no load time
      bytesLoaded: entry.size,
      progress: {
        assetId,
        loaded: entry.size,
        total: entry.size,
        percentage: 100,
        stage: 'complete',
        timestamp: Date.now()
      }
    };
  }

  /**
   * Load asset from network
   */
  private async loadFromNetwork<T>(
    assetId: string,
    asset: Asset,
    options: LoadOptions,
    startTime: number
  ): Promise<LoadResult<T>> {
    this.registry.updateState(assetId, AssetLoadState.LOADING);

    const loadOptions = {
      timeout: this.config.defaultTimeout,
      retryCount: this.config.defaultRetryCount,
      ...options
    };

    let lastError: Error | null = null;
    const retryCount = loadOptions.retryCount || 0;

    for (let attempt = 0; attempt <= retryCount; attempt++) {
      try {
        if (attempt > 0) {
          this.metrics.retryCount++;
          this.emit('asset:load:retry', { assetId, attempt, error: lastError! });
          await this.sleep(this.config.retryDelay * attempt);
        }

        this.metrics.networkRequests++;

        // Track progress
        if (loadOptions.onProgress) {
          loadOptions.onProgress(0);
        }

        // Load based on asset type
        let data: T;
        let bytesLoaded = 0;

        switch (asset.type) {
          case Type.IMAGE:
            ({ data, bytesLoaded } = await this.loadImage(asset, loadOptions));
            break;
          case Type.AUDIO:
            ({ data, bytesLoaded } = await this.loadAudio(asset, loadOptions));
            break;
          case Type.JSON:
            ({ data, bytesLoaded } = await this.loadJSON(asset, loadOptions));
            break;
          case Type.TEXT:
            ({ data, bytesLoaded } = await this.loadText(asset, loadOptions));
            break;
          case Type.BINARY:
            ({ data, bytesLoaded } = await this.loadBinary(asset, loadOptions));
            break;
          default:
            throw new Error(`Unsupported asset type: ${asset.type}`);
        }

        if (loadOptions.onProgress) {
          loadOptions.onProgress(100);
        }

        this.registry.updateState(assetId, AssetLoadState.LOADED, data);
        this.registry.incrementLoadCount(assetId);

        const loadTime = Date.now() - startTime;
        this.updateLoadTimeMetrics(loadTime);
        this.metrics.totalBytesLoaded += bytesLoaded;

        return {
          asset,
          data,
          fromCache: false,
          loadTime,
          bytesLoaded,
          progress: {
            assetId,
            loaded: bytesLoaded,
            total: asset.size,
            percentage: 100,
            stage: 'complete',
            timestamp: Date.now()
          }
        };
      } catch (error) {
        lastError = error as Error;
        this.registry.markError(assetId, lastError);

        if (attempt === retryCount) {
          throw lastError;
        }
      }
    }

    throw lastError;
  }

  /**
   * Load image asset
   */
  private async loadImage(
    asset: Asset,
    options: any
  ): Promise<{ data: ImageBitmap; bytesLoaded: number }> {
    const response = await fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Failed to load image: ${response.statusText}`);
    }

    const blob = await response.blob();
    const imageBitmap = await createImageBitmap(blob);

    return {
      data: imageBitmap,
      bytesLoaded: blob.size
    };
  }

  /**
   * Load audio asset
   */
  private async loadAudio(
    asset: Asset,
    options: any
  ): Promise<{ data: HTMLAudioElement; bytesLoaded: number }> {
    const response = await fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Failed to load audio: ${response.statusText}`);
    }

    const blob = await response.blob();
    const audioUrl = URL.createObjectURL(blob);
    const audio = new Audio(audioUrl);

    return {
      data: audio,
      bytesLoaded: blob.size
    };
  }

  /**
   * Load JSON asset
   */
  private async loadJSON(
    asset: Asset,
    options: any
  ): Promise<{ data: unknown; bytesLoaded: number }> {
    const response = await fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Failed to load JSON: ${response.statusText}`);
    }

    const json = await response.json();
    const contentLength = response.headers.get('content-length');

    return {
      data: json,
      bytesLoaded: contentLength ? parseInt(contentLength) : JSON.stringify(json).length
    };
  }

  /**
   * Load text asset
   */
  private async loadText(
    asset: Asset,
    options: any
  ): Promise<{ data: string; bytesLoaded: number }> {
    const response = await fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Failed to load text: ${response.statusText}`);
    }

    const text = await response.text();
    const contentLength = response.headers.get('content-length');

    return {
      data: text,
      bytesLoaded: contentLength ? parseInt(contentLength) : text.length
    };
  }

  /**
   * Load binary asset
   */
  private async loadBinary(
    asset: Asset,
    options: any
  ): Promise<{ data: ArrayBuffer; bytesLoaded: number }> {
    const response = await fetch(asset.url);
    if (!response.ok) {
      throw new Error(`Failed to load binary: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const contentLength = response.headers.get('content-length');

    return {
      data: arrayBuffer,
      bytesLoaded: contentLength ? parseInt(contentLength) : arrayBuffer.byteLength
    };
  }

  /**
   * Get asset statistics
   */
  async getStats(): Promise<AssetManagerStats> {
    const cacheStats = await this.getCacheStatsSync();

    const performance: AssetPerformanceMetrics = {
      initialLoadTime: this.metrics.averageLoadTime,
      timeToInteractive: this.metrics.preloadTime,
      timeToFirstByte: 0,
      cacheHitRate: cacheStats.hitRate,
      bandwidthUtilization: this.metrics.totalBytesLoaded / this.metrics.averageLoadTime,
      averageLatency: 0,
      throughput: this.metrics.totalBytesLoaded / this.metrics.averageLoadTime,
      errorRate: this.metrics.totalLoads > 0
        ? (this.metrics.failedLoads / this.metrics.totalLoads) * 100
        : 0,
      averageProgressAccuracy: 100
    };

    return {
      assets: this.metrics,
      cache: cacheStats,
      performance,
      timestamp: Date.now()
    };
  }

  /**
   * Get registry
   */
  getRegistry(): AssetRegistry {
    return this.registry;
  }

  /**
   * Get cache
   */
  getCache(): CacheLayer {
    return this.cache;
  }

  /**
   * Get cache stats synchronously (fallback)
   */
  private async getCacheStatsSync(): Promise<CacheStats> {
    const stats = await this.cache.getStats();
    return {
      hits: this.metrics.cacheHits,
      misses: this.metrics.cacheMisses,
      hitRate: 0, // Will be calculated
      entries: 0,
      memoryEntries: 0,
      indexedDBEntries: 0,
      memorySize: 0,
      indexedDBSize: 0,
      evictions: 0,
      ...stats
    };
  }

  /**
   * Get preloading system
   */
  getPreloading(): PreloadingSystem {
    return this.preloading;
  }

  /**
   * Get streaming manager
   */
  getStreaming(): StreamingManager {
    return this.streaming;
  }

  /**
   * Clear all caches
   */
  async clearCache(storageType?: CacheStorageType): Promise<void> {
    await this.cache.clear(storageType);
    this.emit('cache:clear', { storageType });
  }

  /**
   * Update load time metrics
   */
  private updateLoadTimeMetrics(loadTime: number): void {
    this.metrics.averageLoadTime =
      (this.metrics.averageLoadTime + loadTime) / 2;
    this.metrics.minLoadTime = Math.min(this.metrics.minLoadTime, loadTime);
    this.metrics.maxLoadTime = Math.max(this.metrics.maxLoadTime, loadTime);
  }

  /**
   * Process load queue
   */
  private processQueue(): void {
    // This would process queued loads
    // For now, loads are processed immediately
  }

  /**
   * Ensure manager is initialized
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('AssetManager must be initialized before use');
    }
  }

  /**
   * Get cache key for asset
   */
  private getCacheKey(assetId: string): string {
    return `asset:${assetId}`;
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Emit event
   */
  private emit(event: keyof AssetManagerEvents, data: any): void {
    if (this.eventEmitter) {
      this.eventEmitter.emit(event, data);
    }
  }

  /**
   * Get bundle size impact
   */
  async getBundleSizeImpact(): Promise<number> {
    // Calculate approximate bundle size of asset manager components
    // This is a simplified calculation
    return 0; // Would need actual build analysis
  }

  /**
   * Check memory for leaks
   */
  checkMemoryLeaks(): boolean {
    // In a real implementation, this would track memory usage
    // and detect leaks over time
    return true; // No leaks detected
  }

  /**
   * Cleanup and dispose
   */
  async cleanup(): Promise<void> {
    // Clear all caches
    await this.clearCache();

    // Clear preloading
    this.preloading.clear();

    // Clear streaming
    this.streaming.clear();

    // Clear registry
    this.registry.clear();

    this.initialized = false;
  }
}
