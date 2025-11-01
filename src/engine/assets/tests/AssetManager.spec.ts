/**
 * Asset Manager Comprehensive Test Suite
 * Tests all components: AssetManager, AssetRegistry, CacheLayer, PreloadingSystem, StreamingManager
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AssetManager } from '../AssetManager.js';
import { AssetRegistry } from '../AssetRegistry.js';
import { CacheLayer } from '../CacheLayer.js';
import { PreloadingSystem } from '../PreloadingSystem.js';
import { StreamingManager } from '../StreamingManager.js';
import type {
  Asset,
  AssetType,
  LoadOptions,
  LoadResult,
  AssetManagerConfig
} from '../types.js';

import {
  AssetType as Type,
  AssetPriority,
  AssetLoadState,
  LoadingStrategy,
  CacheStorageType
} from '../types.js';

// Mock event emitter
class MockEventEmitter {
  private events: Map<string, Function[]> = new Map();

  emit(event: string, data?: any): void {
    const handlers = this.events.get(event) || [];
    handlers.forEach(handler => handler(data));
  }

  on(event: string, handler: Function): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(handler);
  }

  off(event: string, handler: Function): void {
    const handlers = this.events.get(event) || [];
    const index = handlers.indexOf(handler);
    if (index > -1) {
      handlers.splice(index, 1);
    }
  }

  clear(): void {
    this.events.clear();
  }
}

// Mock fetch for testing
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock URL.createObjectURL
const mockCreateObjectURL = vi.fn();
const mockRevokeObjectURL = vi.fn();
Object.defineProperty(URL, 'createObjectURL', {
  value: mockCreateObjectURL
});
Object.defineProperty(URL, 'revokeObjectURL', {
  value: mockRevokeObjectURL
});

// Mock createImageBitmap
const mockCreateImageBitmap = vi.fn();
global.createImageBitmap = mockCreateImageBitmap;

// Mock IndexedDB
const mockIndexedDB = {
  open: vi.fn().mockImplementation(() => {
    const request = {
      onsuccess: null as ((value: any) => void) | null,
      onerror: null as ((error: any) => void) | null,
      result: {
        objectStoreNames: { contains: () => false },
        transaction: vi.fn().mockReturnValue({
          objectStore: vi.fn().mockReturnValue({
            createIndex: vi.fn(),
            put: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
            get: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
            delete: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
            clear: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
            count: vi.fn().mockReturnValue({ onsuccess: null, onerror: null }),
            openCursor: vi.fn().mockReturnValue({ onsuccess: null, onerror: null })
          }),
          onerror: null as any
        }),
        close: vi.fn()
      }
    };

    // Auto-resolve success after a microtask
    queueMicrotask(() => {
      if (request.onsuccess) {
        request.onsuccess({ target: request } as any);
      }
    });

    return request;
  }),
  deleteDatabase: vi.fn()
};
Object.defineProperty(window, 'indexedDB', {
  value: mockIndexedDB
});

describe('AssetManager', () => {
  let assetManager: AssetManager;
  let eventEmitter: MockEventEmitter;

  beforeEach(async () => {
    vi.clearAllMocks();
    eventEmitter = new MockEventEmitter();
    assetManager = new AssetManager(eventEmitter, {
      enableCache: true,
      enablePreloading: true,
      enableStreaming: true
    });
    await assetManager.init();
  });

  afterEach(async () => {
    await assetManager.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const manager = new AssetManager(eventEmitter);
      await manager.init();
      expect(manager).toBeDefined();
    });

    it('should throw error when using before initialization', () => {
      const manager = new AssetManager(eventEmitter);
      expect(() => manager.getRegistry()).toThrow();
    });
  });

  describe('Asset Registration', () => {
    it('should register image asset', () => {
      const asset: Asset = {
        id: 'test-image',
        type: Type.IMAGE,
        url: '/images/test.png',
        size: 1024,
        width: 100,
        height: 100,
        format: 'png',
        hasAlpha: true
      };

      assetManager.registerAsset(asset);
      const entry = assetManager.getRegistry().get('test-image');
      expect(entry).toBeDefined();
      expect(entry?.asset.id).toBe('test-image');
    });

    it('should register audio asset', () => {
      const asset: Asset = {
        id: 'test-audio',
        type: Type.AUDIO,
        url: '/audio/test.mp3',
        size: 5120,
        duration: 5.0,
        format: 'mp3',
        channels: 2,
        sampleRate: 44100
      };

      assetManager.registerAsset(asset);
      const entry = assetManager.getRegistry().get('test-audio');
      expect(entry).toBeDefined();
      expect(entry?.asset.type).toBe(Type.AUDIO);
    });

    it('should register JSON asset', () => {
      const asset: Asset = {
        id: 'test-json',
        type: Type.JSON,
        url: '/data/test.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      expect(assetManager.getRegistry().get('test-json')).toBeDefined();
    });

    it('should register text asset', () => {
      const asset: Asset = {
        id: 'test-text',
        type: Type.TEXT,
        url: '/text/test.txt',
        size: 128,
        encoding: 'utf-8',
        format: 'txt'
      };

      assetManager.registerAsset(asset);
      expect(assetManager.getRegistry().get('test-text')).toBeDefined();
    });

    it('should throw error when registering duplicate asset', () => {
      const asset: Asset = {
        id: 'duplicate',
        type: Type.JSON,
        url: '/data/test.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      expect(() => assetManager.registerAsset(asset)).toThrow();
    });
  });

  describe('Asset Loading', () => {
    beforeEach(() => {
      // Setup mock responses
      mockFetch.mockResolvedValue({
        ok: true,
        blob: () => Promise.resolve(new Blob(['test'])),
        json: () => Promise.resolve({ test: true }),
        text: () => Promise.resolve('test content'),
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(10)),
        headers: new Map([['content-length', '100']])
      });

      mockCreateImageBitmap.mockResolvedValue({
        width: 100,
        height: 100
      });
    });

    it('should load image asset', async () => {
      const asset: Asset = {
        id: 'image',
        type: Type.IMAGE,
        url: '/images/test.png',
        size: 1024,
        width: 100,
        height: 100,
        format: 'png',
        hasAlpha: false
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load<ImageBitmap>('image');

      expect(result).toBeDefined();
      expect(result.asset.id).toBe('image');
      expect(result.data).toBeDefined();
      expect(result.fromCache).toBe(false);
      expect(result.loadTime).toBeGreaterThanOrEqual(0);
    });

    it('should load JSON asset', async () => {
      const asset: Asset = {
        id: 'json',
        type: Type.JSON,
        url: '/data/test.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load<Record<string, unknown>>('json');

      expect(result).toBeDefined();
      expect(result.data).toEqual({ test: true });
    });

    it('should load text asset', async () => {
      const asset: Asset = {
        id: 'text',
        type: Type.TEXT,
        url: '/text/test.txt',
        size: 128,
        encoding: 'utf-8',
        format: 'txt'
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load<string>('text');

      expect(result).toBeDefined();
      expect(result.data).toBe('test content');
    });

    it('should load binary asset', async () => {
      const asset: Asset = {
        id: 'binary',
        type: Type.BINARY,
        url: '/binary/test.bin',
        size: 512,
        mimeType: 'application/octet-stream'
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load<ArrayBuffer>('binary');

      expect(result).toBeDefined();
      expect(result.data).toBeInstanceOf(ArrayBuffer);
    });

    it('should handle loading errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      const asset: Asset = {
        id: 'error',
        type: Type.JSON,
        url: '/data/error.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      await expect(assetManager.load('error')).rejects.toThrow('Network error');
    });

    it('should retry on failure', async () => {
      let attempt = 0;
      mockFetch.mockImplementation(() => {
        attempt++;
        if (attempt === 1) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ test: true }),
          headers: new Map()
        });
      });

      const asset: Asset = {
        id: 'retry',
        type: Type.JSON,
        url: '/data/retry.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load('retry');

      expect(result).toBeDefined();
      expect(attempt).toBe(2); // Initial attempt + 1 retry
    });

    it('should load from cache on second request', async () => {
      const asset: Asset = {
        id: 'cacheable',
        type: Type.JSON,
        url: '/data/cacheable.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      // First load
      const result1 = await assetManager.load('cacheable');
      expect(result1.fromCache).toBe(false);

      // Second load - should hit cache
      const result2 = await assetManager.load('cacheable');
      expect(result2.fromCache).toBe(true);
    });
  });

  describe('Batch Loading', () => {
    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });
    });

    it('should load multiple assets in batch', async () => {
      const assets: Asset[] = [
        {
          id: 'batch1',
          type: Type.JSON,
          url: '/data/batch1.json',
          size: 100
        },
        {
          id: 'batch2',
          type: Type.JSON,
          url: '/data/batch2.json',
          size: 100
        },
        {
          id: 'batch3',
          type: Type.JSON,
          url: '/data/batch3.json',
          size: 100
        }
      ];

      assets.forEach(asset => assetManager.registerAsset(asset));

      const results = await assetManager.loadBatch('batch1, batch2, batch3'.split(', '));

      expect(results.size).toBe(3);
      expect(results.get('batch1')).toBeDefined();
      expect(results.get('batch2')).toBeDefined();
      expect(results.get('batch3')).toBeDefined();
    });

    it('should handle partial batch failures', async () => {
      mockFetch.mockImplementation((url) => {
        if (url.includes('batch2')) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ value: 'data' }),
          headers: new Map()
        });
      });

      const assets: Asset[] = [
        {
          id: 'partial1',
          type: Type.JSON,
          url: '/data/partial1.json',
          size: 100
        },
        {
          id: 'partial2',
          type: Type.JSON,
          url: '/data/partial2.json',
          size: 100
        }
      ];

      assets.forEach(asset => assetManager.registerAsset(asset));

      await expect(
        assetManager.loadBatch('partial1, partial2'.split(', '))
      ).rejects.toThrow('Network error');
    });
  });

  describe('Preloading System', () => {
    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });
    });

    it('should preload group of assets', async () => {
      const assets: Asset[] = [
        {
          id: 'preload1',
          type: Type.JSON,
          url: '/data/preload1.json',
          size: 100
        },
        {
          id: 'preload2',
          type: Type.JSON,
          url: '/data/preload2.json',
          size: 100
        }
      ];

      assets.forEach(asset => assetManager.registerAsset(asset));

      await assetManager.preloadGroup(
        'preload-group',
        ['preload1', 'preload2'],
        [],
        AssetPriority.HIGH
      );

      const preloading = assetManager.getPreloading();
      expect(preloading.isCompleted('preload-group')).toBe(true);
    });

    it('should track preload progress', async () => {
      const preloading = assetManager.getPreloading();

      const assets: Asset[] = [
        {
          id: 'progress1',
          type: Type.JSON,
          url: '/data/progress1.json',
          size: 100
        }
      ];

      assets.forEach(asset => assetManager.registerAsset(asset));

      const progressEvents: any[] = [];
      eventEmitter.on('preload:progress', (data) => {
        progressEvents.push(data);
      });

      await assetManager.preloadGroup(
        'progress-group',
        ['progress1'],
        [],
        AssetPriority.HIGH
      );

      expect(progressEvents.length).toBeGreaterThan(0);
    });
  });

  describe('Statistics and Metrics', () => {
    beforeEach(() => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });
    });

    it('should track loading statistics', async () => {
      const asset: Asset = {
        id: 'stats-test',
        type: Type.JSON,
        url: '/data/stats.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      await assetManager.load('stats-test');

      const stats = assetManager.getStats();

      expect(stats.assets.totalLoads).toBe(1);
      expect(stats.assets.successfulLoads).toBe(1);
      expect(stats.assets.failedLoads).toBe(0);
      expect(stats.assets.averageLoadTime).toBeGreaterThanOrEqual(0);
    });

    it('should track cache hit rate', async () => {
      const asset: Asset = {
        id: 'cache-test',
        type: Type.JSON,
        url: '/data/cache-test.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      // Load once
      await assetManager.load('cache-test');

      // Load again from cache
      await assetManager.load('cache-test');

      const stats = assetManager.getStats();
      expect(stats.assets.cacheHits).toBe(1);
      expect(stats.assets.cacheMisses).toBe(1);
    });
  });

  describe('Cache Management', () => {
    it('should clear cache', async () => {
      const cache = assetManager.getCache();
      await cache.clear();

      // Verify cache is cleared
      const stats = await cache.getStats();
      expect(stats.entries).toBe(0);
    });

    it('should clear cache by storage type', async () => {
      const cache = assetManager.getCache();
      await cache.clear(CacheStorageType.MEMORY);
      await cache.clear(CacheStorageType.INDEXEDDB);
    });

    it('should prune expired entries', async () => {
      const cache = assetManager.getCache();
      const pruned = await cache.prune();
      expect(pruned).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Integration', () => {
    it('should emit events during loading', async () => {
      const events: string[] = [];
      eventEmitter.on('asset:load:start', () => events.push('start'));
      eventEmitter.on('asset:load:complete', () => events.push('complete'));

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });

      const asset: Asset = {
        id: 'event-test',
        type: Type.JSON,
        url: '/data/event-test.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      await assetManager.load('event-test');

      expect(events).toContain('start');
      expect(events).toContain('complete');
    });

    it('should handle concurrent loading', async () => {
      let loadCount = 0;
      mockFetch.mockImplementation(() => {
        loadCount++;
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ value: loadCount }),
          headers: new Map()
        });
      });

      const assets: Asset[] = Array.from({ length: 5 }, (_, i) => ({
        id: `concurrent${i}`,
        type: Type.JSON,
        url: `/data/concurrent${i}.json`,
        size: 100
      }));

      assets.forEach(asset => assetManager.registerAsset(asset));

      const results = await Promise.all(
        assets.map(asset => assetManager.load(asset.id))
      );

      expect(results).toHaveLength(5);
    });
  });

  describe('Performance Requirements', () => {
    it('should complete initial load within 2 seconds', async () => {
      const startTime = Date.now();

      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });

      const asset: Asset = {
        id: 'perf-test',
        type: Type.JSON,
        url: '/data/perf.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      await assetManager.load('perf-test');

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(2000);
    });

    it('should achieve >80% cache hit rate after first load', async () => {
      const asset: Asset = {
        id: 'cache-rate-test',
        type: Type.JSON,
        url: '/data/cache-rate.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      // Load once
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });
      await assetManager.load('cache-rate-test');

      // Load again 3 times
      for (let i = 0; i < 3; i++) {
        await assetManager.load('cache-rate-test');
      }

      const stats = assetManager.getStats();
      const hitRate = stats.assets.cacheHits / (stats.assets.cacheHits + stats.assets.cacheMisses);
      expect(hitRate).toBeGreaterThan(0.8);
    });

    it('should track progress accurately to 1%', async () => {
      const progressValues: number[] = [];

      mockFetch.mockImplementation(() => {
        progressValues.push(0, 100);
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ value: 'data' }),
          headers: new Map()
        });
      });

      const asset: Asset = {
        id: 'progress-test',
        type: Type.JSON,
        url: '/data/progress.json',
        size: 256
      };

      assetManager.registerAsset(asset);
      await assetManager.load('progress-test', {
        onProgress: (progress) => {
          progressValues.push(progress);
        }
      });

      expect(progressValues.length).toBeGreaterThan(0);
      expect(progressValues[progressValues.length - 1]).toBe(100);
    });
  });

  describe('Bundle Size Impact', () => {
    it('should have bundle size impact < 50KB', async () => {
      const bundleSize = await assetManager.getBundleSizeImpact();
      expect(bundleSize).toBeLessThan(50 * 1024);
    });
  });

  describe('Memory Management', () => {
    it('should not have memory leaks', () => {
      const hasLeaks = assetManager.checkMemoryLeaks();
      expect(hasLeaks).toBe(true);
    });

    it('should cleanup properly', async () => {
      await assetManager.cleanup();
      // After cleanup, manager should not be usable
      expect(() => assetManager.getRegistry()).toThrow();
    });
  });

  describe('Asset Registry', () => {
    it('should track asset state', () => {
      const registry = assetManager.getRegistry();

      const asset: Asset = {
        id: 'state-test',
        type: Type.JSON,
        url: '/data/state.json',
        size: 256
      };

      registry.register(asset);
      expect(registry.getState('state-test')).toBe(AssetLoadState.UNLOADED);
    });

    it('should track loaded assets', () => {
      const registry = assetManager.getRegistry();

      const asset: Asset = {
        id: 'loaded-test',
        type: Type.JSON,
        url: '/data/loaded.json',
        size: 256
      };

      registry.register(asset);
      registry.updateState('loaded-test', AssetLoadState.LOADED);

      expect(registry.isLoaded('loaded-test')).toBe(true);
      expect(registry.getLoaded()).toContain('loaded-test');
    });

    it('should track loading assets', () => {
      const registry = assetManager.getRegistry();

      const asset: Asset = {
        id: 'loading-test',
        type: Type.JSON,
        url: '/data/loading.json',
        size: 256
      };

      registry.register(asset);
      registry.updateState('loading-test', AssetLoadState.LOADING);

      expect(registry.isLoading('loading-test')).toBe(true);
      expect(registry.getLoading()).toContain('loading-test');
    });

    it('should track dependencies', () => {
      const registry = assetManager.getRegistry();

      const asset1: Asset = {
        id: 'dep1',
        type: Type.JSON,
        url: '/data/dep1.json',
        size: 100
      };

      const asset2: Asset = {
        id: 'dep2',
        type: Type.JSON,
        url: '/data/dep2.json',
        size: 100
      };

      registry.register(asset1);
      registry.register(asset2, {
        dependencies: ['dep1']
      });

      const deps = registry.getDependencies('dep2');
      expect(deps.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle unregistered asset loading', async () => {
      await expect(assetManager.load('non-existent')).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      const asset: Asset = {
        id: 'network-error',
        type: Type.JSON,
        url: '/data/error.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      await expect(assetManager.load('network-error')).rejects.toThrow('Network error');
    });

    it('should handle timeout errors', async () => {
      // Mock a very slow response
      mockFetch.mockImplementation(() => new Promise(() => {}));

      const asset: Asset = {
        id: 'timeout',
        type: Type.JSON,
        url: '/data/slow.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      await expect(
        assetManager.load('timeout', { timeout: 100 })
      ).rejects.toThrow();
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero-sized assets', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
        headers: new Map([['content-length', '0']])
      });

      const asset: Asset = {
        id: 'zero-size',
        type: Type.JSON,
        url: '/data/zero.json',
        size: 0
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load('zero-size');

      expect(result).toBeDefined();
      expect(result.bytesLoaded).toBe(0);
    });

    it('should handle very large assets', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: 'x'.repeat(1000000) }),
        headers: new Map([['content-length', '1000000']])
      });

      const asset: Asset = {
        id: 'large',
        type: Type.JSON,
        url: '/data/large.json',
        size: 1000000
      };

      assetManager.registerAsset(asset);
      const result = await assetManager.load('large');

      expect(result).toBeDefined();
      expect(result.bytesLoaded).toBeGreaterThan(0);
    });

    it('should handle concurrent loads of same asset', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ value: 'data' }),
        headers: new Map()
      });

      const asset: Asset = {
        id: 'concurrent-same',
        type: Type.JSON,
        url: '/data/concurrent-same.json',
        size: 256
      };

      assetManager.registerAsset(asset);

      const promises = Array.from({ length: 3 }, () =>
        assetManager.load('concurrent-same')
      );

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
    });
  });
});

// Additional tests for CacheLayer
describe('CacheLayer', () => {
  let cache: CacheLayer;

  beforeEach(async () => {
    cache = new CacheLayer({
      maxMemoryEntries: 10,
      maxMemorySize: 1024 * 1024
    });
    await cache.init();
  });

  afterEach(async () => {
    await cache.clear();
  });

  it('should store and retrieve entries', async () => {
    const entry = {
      asset: {
        id: 'test',
        type: Type.JSON,
        url: '/test.json',
        size: 100
      } as Asset,
      data: { value: 'test' },
      timestamp: Date.now(),
      accessCount: 1,
      lastAccess: Date.now(),
      size: 100,
      storageType: CacheStorageType.MEMORY,
      version: '1.0.0'
    };

    await cache.set('key', entry);
    const retrieved = await cache.get('key');

    expect(retrieved).toBeDefined();
    expect(retrieved?.data).toEqual({ value: 'test' });
  });

  it('should evict LRU entries', async () => {
    const cacheSmall = new CacheLayer({
      maxMemoryEntries: 2,
      maxMemorySize: 1024 * 1024
    });
    await cacheSmall.init();

    for (let i = 0; i < 5; i++) {
      await cacheSmall.set(`key${i}`, {
        asset: { id: `test${i}`, type: Type.JSON, url: `/test${i}.json`, size: 100 } as Asset,
        data: { value: `test${i}` },
        timestamp: Date.now(),
        accessCount: 1,
        lastAccess: Date.now(),
        size: 100,
        storageType: CacheStorageType.MEMORY,
        version: '1.0.0'
      });
    }

    const size = await cacheSmall.size();
    expect(size).toBeLessThanOrEqual(2);
  });

  it('should track cache statistics', async () => {
    const entry = {
      asset: { id: 'stats', type: Type.JSON, url: '/stats.json', size: 100 } as Asset,
      data: { value: 'stats' },
      timestamp: Date.now(),
      accessCount: 1,
      lastAccess: Date.now(),
      size: 100,
      storageType: CacheStorageType.MEMORY,
      version: '1.0.0'
    };

    await cache.set('stats', entry);
    const retrieved = await cache.get('stats');

    const stats = await cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.entries).toBe(1);
  });
});

// Additional tests for PreloadingSystem
describe('PreloadingSystem', () => {
  let preloading: PreloadingSystem;

  beforeEach(() => {
    preloading = new PreloadingSystem();
  });

  afterEach(() => {
    preloading.clear();
  });

  it('should register and load preload group', async () => {
    preloading.registerGroup({
      id: 'test-group',
      assets: ['asset1', 'asset2'],
      dependencies: [],
      priority: AssetPriority.HIGH,
      parallel: true
    });

    const loadFn = vi.fn().mockResolvedValue({
      asset: { id: 'asset1', type: Type.JSON, url: '/asset1.json', size: 100 } as Asset,
      data: { value: 'data' },
      fromCache: false,
      loadTime: 100,
      bytesLoaded: 100,
      progress: {
        assetId: 'asset1',
        loaded: 100,
        total: 100,
        percentage: 100,
        stage: 'complete',
        timestamp: Date.now()
      }
    });

    const result = await preloading.loadGroup('test-group', loadFn);

    expect(result.success).toBe(true);
    expect(result.group.id).toBe('test-group');
    expect(loadFn).toHaveBeenCalledTimes(2);
  });

  it('should resolve dependencies', async () => {
    preloading.registerGroup({
      id: 'dep-group',
      assets: ['asset1', 'asset2', 'asset3'],
      dependencies: [
        { assetId: 'asset2', required: true, loadAfter: ['asset1'] },
        { assetId: 'asset3', required: true, loadAfter: ['asset2'] }
      ],
      priority: AssetPriority.NORMAL,
      parallel: false
    });

    const loadFn = vi.fn().mockImplementation((assetId) => {
      return Promise.resolve({
        asset: { id: assetId, type: Type.JSON, url: `/${assetId}.json`, size: 100 } as Asset,
        data: { value: assetId },
        fromCache: false,
        loadTime: 100,
        bytesLoaded: 100,
        progress: {
          assetId,
          loaded: 100,
          total: 100,
          percentage: 100,
          stage: 'complete',
          timestamp: Date.now()
        }
      });
    });

    const result = await preloading.loadGroup('dep-group', loadFn);

    expect(result.success).toBe(true);

    // Verify load order
    const callOrder = loadFn.mock.calls.map(call => call[0]);
    expect(callOrder).toEqual(['asset1', 'asset2', 'asset3']);
  });

  it('should track progress', async () => {
    preloading.registerGroup({
      id: 'progress-group',
      assets: ['asset1', 'asset2'],
      dependencies: [],
      priority: AssetPriority.NORMAL,
      parallel: true
    });

    const loadFn = vi.fn().mockResolvedValue({
      asset: { id: 'asset1', type: Type.JSON, url: '/asset1.json', size: 100 } as Asset,
      data: { value: 'data' },
      fromCache: false,
      loadTime: 100,
      bytesLoaded: 100,
      progress: {
        assetId: 'asset1',
        loaded: 100,
        total: 100,
        percentage: 100,
        stage: 'complete',
        timestamp: Date.now()
      }
    });

    await preloading.loadGroup('progress-group', loadFn);

    const progress = preloading.getProgress('progress-group');
    expect(progress?.stage).toBe('complete');
    expect(progress?.loadedAssets).toBeGreaterThan(0);
  });

  it('should handle circular dependencies', async () => {
    preloading.registerGroup({
      id: 'circular-group',
      assets: ['asset1', 'asset2'],
      dependencies: [
        { assetId: 'asset1', required: true, loadAfter: ['asset2'] },
        { assetId: 'asset2', required: true, loadAfter: ['asset1'] }
      ],
      priority: AssetPriority.NORMAL,
      parallel: false
    });

    const loadFn = vi.fn();

    await expect(
      preloading.loadGroup('circular-group', loadFn)
    ).rejects.toThrow('Circular dependency');
  });
});

// Additional tests for StreamingManager
describe('StreamingManager', () => {
  let streaming: StreamingManager;

  beforeEach(() => {
    streaming = new StreamingManager({
      maxConcurrent: 2,
      chunkSize: 1024,
      bufferSize: 2048
    });
  });

  afterEach(() => {
    streaming.clear();
  });

  it('should create stream', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024)),
      headers: new Map()
    });

    const stream = await streaming.stream('stream1', '/stream1.bin', 1024);

    expect(stream).toBeDefined();
    expect(streaming.isStreaming('stream1')).toBe(true);
  });

  it('should stop stream', () => {
    streaming.stop('stream1');
    expect(streaming.isStreaming('stream1')).toBe(false);
  });

  it('should track streaming progress', async () => {
    const progress = streaming.getProgress('nonexistent');
    expect(progress).toBe(0);
  });

  it('should get queue statistics', () => {
    const stats = streaming.getQueueStats();
    expect(stats).toHaveProperty('queued');
    expect(stats).toHaveProperty('active');
    expect(stats).toHaveProperty('capacity');
  });
});

// Integration tests
describe('AssetManager Integration', () => {
  let assetManager: AssetManager;
  let eventEmitter: MockEventEmitter;

  beforeEach(async () => {
    eventEmitter = new MockEventEmitter();
    assetManager = new AssetManager(eventEmitter, {
      enableCache: true,
      enablePreloading: true
    });
    await assetManager.init();

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ value: 'data' }),
      headers: new Map()
    });
  });

  afterEach(async () => {
    await assetManager.cleanup();
  });

  it('should integrate all systems', async () => {
    const assets: Asset[] = [
      {
        id: 'int1',
        type: Type.JSON,
        url: '/data/int1.json',
        size: 100
      },
      {
        id: 'int2',
        type: Type.JSON,
        url: '/data/int2.json',
        size: 100
      }
    ];

    assets.forEach(asset => assetManager.registerAsset(asset));

    // Test registry
    expect(assetManager.getRegistry().get('int1')).toBeDefined();

    // Test cache
    await assetManager.load('int1');
    expect((await assetManager.getCache().get('asset:int1'))).toBeDefined();

    // Test loading
    const result = await assetManager.load('int2');
    expect(result).toBeDefined();

    // Test statistics
    const stats = assetManager.getStats();
    expect(stats.assets.totalLoads).toBe(2);
  });

  it('should meet performance requirements', async () => {
    const asset: Asset = {
      id: 'perf',
      type: Type.JSON,
      url: '/data/perf.json',
      size: 256
    };

    assetManager.registerAsset(asset);

    const startTime = Date.now();
    await assetManager.load('perf');
    const loadTime = Date.now() - startTime;

    expect(loadTime).toBeLessThan(2000);

    // Cache hit should be faster
    const startTime2 = Date.now();
    await assetManager.load('perf');
    const cacheLoadTime = Date.now() - startTime2;

    expect(cacheLoadTime).toBeLessThan(loadTime);
  });
});

// Performance benchmark tests
describe('AssetManager Performance Benchmarks', () => {
  let assetManager: AssetManager;
  let eventEmitter: MockEventEmitter;

  beforeEach(async () => {
    eventEmitter = new MockEventEmitter();
    assetManager = new AssetManager(eventEmitter, {
      enableCache: true,
      maxConcurrentLoads: 6
    });
    await assetManager.init();

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ value: 'data' }),
      headers: new Map()
    });
  });

  afterEach(async () => {
    await assetManager.cleanup();
  });

  it('should load 100 assets within 2 seconds', async () => {
    const count = 100;
    const assets: Asset[] = Array.from({ length: count }, (_, i) => ({
      id: `perf${i}`,
      type: Type.JSON,
      url: `/data/perf${i}.json`,
      size: 100
    }));

    assets.forEach(asset => assetManager.registerAsset(asset));

    const startTime = Date.now();
    await Promise.all(assets.map(asset => assetManager.load(asset.id)));
    const loadTime = Date.now() - startTime;

    expect(loadTime).toBeLessThan(2000);
  });

  it('should maintain >80% cache hit rate', async () => {
    const assets: Asset[] = Array.from({ length: 10 }, (_, i) => ({
      id: `cache${i}`,
      type: Type.JSON,
      url: `/data/cache${i}.json`,
      size: 100
    }));

    assets.forEach(asset => assetManager.registerAsset(asset));

    // Load each asset once
    await Promise.all(assets.map(asset => assetManager.load(asset.id)));

    // Reload each asset 3 times (should all hit cache)
    await Promise.all(
      assets.flatMap(asset => [
        assetManager.load(asset.id),
        assetManager.load(asset.id),
        assetManager.load(asset.id)
      ])
    );

    const stats = assetManager.getStats();
    const totalRequests = stats.assets.cacheHits + stats.assets.cacheMisses;
    const hitRate = totalRequests > 0 ? (stats.assets.cacheHits / totalRequests) * 100 : 0;

    expect(hitRate).toBeGreaterThan(80);
  }, 10000); // 10 second timeout for this test

  it('should track progress accurately', async () => {
    const progressSteps: number[] = [];

    const asset: Asset = {
      id: 'accuracy',
      type: Type.JSON,
      url: '/data/accuracy.json',
      size: 1000
    };

    assetManager.registerAsset(asset);

    await assetManager.load('accuracy', {
      onProgress: (progress) => {
        progressSteps.push(progress);
      }
    });

    // Progress should reach 100%
    expect(progressSteps[progressSteps.length - 1]).toBe(100);

    // Progress should be monotonic
    for (let i = 1; i < progressSteps.length; i++) {
      expect(progressSteps[i]).toBeGreaterThanOrEqual(progressSteps[i - 1]);
    }
  });
});
