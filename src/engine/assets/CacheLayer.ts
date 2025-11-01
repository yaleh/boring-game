/**
 * Cache Layer - Multi-tier caching with LRU/LFU eviction
 * Supports in-memory and IndexedDB storage with version management
 */

import type {
  CacheEntry,
  CacheStats,
  CacheConfig,
  CacheStorageType
} from './types.js';

import {
  DEFAULT_CACHE_CONFIG
} from './types.js';

/**
 * Memory Cache Implementation
 */
class MemoryCache {
  private cache: Map<string, CacheEntry> = new Map();
  private config: Required<CacheConfig>;
  private currentSize = 0;

  constructor(config: Required<CacheConfig>) {
    this.config = config;
  }

  async get(key: string): Promise<CacheEntry | null> {
    const entry = this.cache.get(key);
    if (!entry) {
      return null;
    }

    // Check TTL
    if (entry.ttl && Date.now() - entry.timestamp > entry.ttl) {
      this.delete(key);
      return null;
    }

    // Update access stats for LRU/LFU
    entry.accessCount++;
    entry.lastAccess = Date.now();

    return entry;
  }

  async set(key: string, entry: CacheEntry): Promise<void> {
    // Check size limits before adding
    if (this.cache.size >= this.config.maxMemoryEntries) {
      await this.evictLRU();
    }

    if (entry.size > this.config.maxMemorySize) {
      throw new Error(`Entry too large for memory cache: ${entry.size} bytes`);
    }

    const existing = this.cache.get(key);
    if (existing) {
      this.currentSize -= existing.size;
    }

    this.cache.set(key, entry);
    this.currentSize += entry.size;

    // Check if we need to evict
    if (this.currentSize > this.config.maxMemorySize) {
      await this.evictLRU();
    }
  }

  async delete(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    if (entry) {
      this.cache.delete(key);
      this.currentSize -= entry.size;
      return true;
    }
    return false;
  }

  async clear(): Promise<void> {
    this.cache.clear();
    this.currentSize = 0;
  }

  async has(key: string): Promise<boolean> {
    const entry = await this.get(key);
    return entry !== null;
  }

  async getStats(): Promise<CacheStats> {
    const totalEntries = this.cache.size;
    let totalSize = 0;

    for (const entry of this.cache.values()) {
      totalSize += entry.size;
    }

    return {
      hits: 0, // Will be set by parent
      misses: 0, // Will be set by parent
      hitRate: 0, // Will be calculated by parent
      entries: totalEntries,
      memoryEntries: totalEntries,
      indexedDBEntries: 0,
      memorySize: totalSize,
      indexedDBSize: 0,
      evictions: 0 // Will be set by parent
    };
  }

  async size(): Promise<number> {
    return this.cache.size;
  }

  private async evictLRU(): Promise<void> {
    // Find least recently used entry
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccess < oldestTime) {
        oldestTime = entry.lastAccess;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      const entry = this.cache.get(oldestKey);
      if (entry) {
        this.currentSize -= entry.size;
      }
      this.cache.delete(oldestKey);
    }
  }

  getEntries(): Map<string, CacheEntry> {
    return new Map(this.cache);
  }
}

/**
 * IndexedDB Cache Implementation
 */
class IndexedDBCache {
  private dbName = 'BoringGameAssetCache';
  private dbVersion = 1;
  private storeName = 'assets';
  private config: Required<CacheConfig>;
  private db: IDBDatabase | null = null;
  private initialized = false;

  constructor(config: Required<CacheConfig>) {
    this.config = config;
  }

  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    if (!window.indexedDB) {
      throw new Error('IndexedDB not supported');
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => {
        reject(new Error(`Failed to open IndexedDB: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        this.db = request.result;
        this.initialized = true;
        resolve();
      };

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, {
            keyPath: 'key'
          });

          // Create indexes for efficient queries
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('lastAccess', 'lastAccess', { unique: false });
          store.createIndex('size', 'size', { unique: false });
        }
      };
    });
  }

  async ensureInit(): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }
  }

  async get(key: string): Promise<CacheEntry | null> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      request.onerror = () => {
        reject(new Error(`Failed to get cache entry: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const entry = request.result as CacheEntry & { key: string } | undefined;

        if (!entry) {
          resolve(null);
          return;
        }

        // Check TTL
        if (entry.ttl && Date.now() - entry.timestamp > entry.ttl) {
          this.delete(key);
          resolve(null);
          return;
        }

        // Update access stats
        entry.accessCount++;
        entry.lastAccess = Date.now();

        // Save updated stats
        const updateRequest = store.put(entry);
        updateRequest.onsuccess = () => {
          resolve(entry);
        };
      };
    });
  }

  async set(key: string, entry: CacheEntry): Promise<void> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);

      // Check entry count before adding
      store.count().onsuccess = (countRequest) => {
        const count = countRequest.target?.result || 0;

        if (count >= this.config.maxIndexedDBEntries) {
          // Need to evict first
          this.evictLRU().then(() => {
            this.storeEntry(store, entry);
          }).catch(reject);
        } else {
          this.storeEntry(store, entry);
        }
      };

      const storeEntry = (store: IDBObjectStore, entry: CacheEntry) => {
        const entryWithKey = { ...entry, key };
        const request = store.put(entryWithKey);

        request.onerror = () => {
          reject(new Error(`Failed to set cache entry: ${request.error?.message}`));
        };

        request.onsuccess = () => {
          resolve();
        };
      };

      transaction.onerror = () => {
        reject(new Error(`Transaction failed: ${transaction.error?.message}`));
      };
    });
  }

  async delete(key: string): Promise<boolean> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(key);

      request.onerror = () => {
        reject(new Error(`Failed to delete cache entry: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve(true);
      };
    });
  }

  async clear(): Promise<void> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.clear();

      request.onerror = () => {
        reject(new Error(`Failed to clear cache: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve();
      };
    });
  }

  async has(key: string): Promise<boolean> {
    const entry = await this.get(key);
    return entry !== null;
  }

  async size(): Promise<number> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.count();

      request.onerror = () => {
        reject(new Error(`Failed to get cache size: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        resolve(request.result);
      };
    });
  }

  async getStats(): Promise<CacheStats> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const totalEntries = await this.size();

    // Calculate total size
    let totalSize = 0;
    await new Promise<void>((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.openCursor();

      request.onerror = () => {
        reject(new Error(`Failed to iterate cache: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const entry = cursor.value as CacheEntry;
          totalSize += entry.size;
          cursor.continue();
        } else {
          resolve();
        }
      };
    });

    return {
      hits: 0, // Will be set by parent
      misses: 0, // Will be set by parent
      hitRate: 0, // Will be calculated by parent
      entries: totalEntries,
      memoryEntries: 0, // Will be set by parent
      indexedDBEntries: totalEntries,
      memorySize: 0, // Will be set by parent
      indexedDBSize: totalSize,
      evictions: 0 // Will be set by parent
    };
  }

  private async evictLRU(): Promise<void> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('lastAccess');
      const request = index.openCursor();

      request.onerror = () => {
        reject(new Error(`Failed to open cursor: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const entry = cursor.value as CacheEntry & { key: string };
          cursor.delete();
          resolve();
        } else {
          resolve();
        }
      };
    });
  }
}

/**
 * Cache Layer - Main cache management class
 */
export class CacheLayer {
  private memoryCache: MemoryCache;
  private indexedDBCache: IndexedDBCache;
  private config: Required<CacheConfig>;

  // Stats tracking
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(config: CacheConfig = {}) {
    this.config = {
      maxMemoryEntries: config.maxMemoryEntries ?? DEFAULT_CACHE_CONFIG.maxMemoryEntries,
      maxMemorySize: config.maxMemorySize ?? DEFAULT_CACHE_CONFIG.maxMemorySize,
      maxIndexedDBEntries: config.maxIndexedDBEntries ?? DEFAULT_CACHE_CONFIG.maxIndexedDBEntries,
      defaultTTL: config.defaultTTL ?? DEFAULT_CACHE_CONFIG.defaultTTL,
      evictionPolicy: config.evictionPolicy ?? DEFAULT_CACHE_CONFIG.evictionPolicy,
      enableCompression: config.enableCompression ?? DEFAULT_CACHE_CONFIG.enableCompression,
      enableVersioning: config.enableVersioning ?? DEFAULT_CACHE_CONFIG.enableVersioning
    };

    this.memoryCache = new MemoryCache(this.config);
    this.indexedDBCache = new IndexedDBCache(this.config);
  }

  async init(): Promise<void> {
    await this.indexedDBCache.init();
  }

  async get<T = unknown>(key: string): Promise<CacheEntry<T> | null> {
    // Try memory cache first (fastest)
    const memoryEntry = await this.memoryCache.get(key) as CacheEntry<T> | null;
    if (memoryEntry) {
      this.hits++;
      return memoryEntry;
    }

    // Try IndexedDB if not in memory
    const dbEntry = await this.indexedDBCache.get(key) as CacheEntry<T> | null;
    if (dbEntry) {
      this.hits++;

      // Promote to memory cache for faster access
      try {
        await this.memoryCache.set(key, dbEntry);
      } catch (error) {
        // Memory cache might be full, that's okay
      }

      return dbEntry;
    }

    this.misses++;
    return null;
  }

  async set<T = unknown>(key: string, entry: CacheEntry<T>): Promise<void> {
    // Store in both caches
    await Promise.all([
      this.memoryCache.set(key, entry),
      this.indexedDBCache.set(key, entry)
    ]);
  }

  async delete(key: string): Promise<boolean> {
    const memoryDeleted = await this.memoryCache.delete(key);
    const dbDeleted = await this.indexedDBCache.delete(key);

    return memoryDeleted || dbDeleted;
  }

  async clear(storageType?: CacheStorageType): Promise<void> {
    if (!storageType || storageType === CacheStorageType.MEMORY) {
      await this.memoryCache.clear();
    }
    if (!storageType || storageType === CacheStorageType.INDEXEDDB) {
      await this.indexedDBCache.clear();
    }
  }

  async has(key: string): Promise<boolean> {
    const memoryHas = await this.memoryCache.has(key);
    if (memoryHas) {
      return true;
    }
    return this.indexedDBCache.has(key);
  }

  async getStats(): Promise<CacheStats> {
    const memoryStats = await this.memoryCache.getStats();
    const dbStats = await this.indexedDBCache.getStats();

    const totalHits = this.hits;
    const totalMisses = this.misses;
    const totalRequests = totalHits + totalMisses;

    return {
      hits: totalHits,
      misses: totalMisses,
      hitRate: totalRequests > 0 ? (totalHits / totalRequests) * 100 : 0,
      entries: memoryStats.entries + dbStats.entries,
      memoryEntries: memoryStats.entries,
      indexedDBEntries: dbStats.entries,
      memorySize: memoryStats.memorySize,
      indexedDBSize: dbStats.indexedDBSize,
      evictions: this.evictions
    };
  }

  async size(storageType?: CacheStorageType): Promise<number> {
    if (!storageType) {
      return (await this.memoryCache.size()) + (await this.indexedDBCache.size());
    }
    if (storageType === CacheStorageType.MEMORY) {
      return this.memoryCache.size();
    }
    return this.indexedDBCache.size();
  }

  /**
   * Clear cache for specific asset version
   */
  async clearByVersion(version: string): Promise<void> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const entriesToDelete: string[] = [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.openCursor();

      request.onerror = () => {
        reject(new Error(`Failed to iterate cache: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const entry = cursor.value as CacheEntry & { key: string };
          if (entry.version !== version) {
            entriesToDelete.push(entry.key);
          }
          cursor.continue();
        } else {
          Promise.all(entriesToDelete.map(key => this.delete(key)))
            .then(() => resolve())
            .catch(reject);
        }
      };
    });
  }

  /**
   * Get cache entries by type
   */
  async getEntriesByType(type: string): Promise<Array<CacheEntry & { key: string }>> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    const entries: Array<CacheEntry & { key: string }> = [];

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.openCursor();

      request.onerror = () => {
        reject(new Error(`Failed to iterate cache: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const entry = cursor.value as CacheEntry & { key: string };
          if (entry.asset.type === type) {
            entries.push(entry);
          }
          cursor.continue();
        } else {
          resolve(entries);
        }
      };
    });
  }

  /**
   * Prune expired entries
   */
  async prune(): Promise<number> {
    await this.ensureInit();
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    let pruned = 0;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([this.storeName], 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.openCursor();

      request.onerror = () => {
        reject(new Error(`Failed to iterate cache: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const entry = cursor.value as CacheEntry & { key: string };
          const now = Date.now();
          if (entry.ttl && now - entry.timestamp > entry.ttl) {
            cursor.delete();
            pruned++;
          }
          cursor.continue();
        } else {
          resolve(pruned);
        }
      };
    });
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }

  private async ensureInit(): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }
  }
}
