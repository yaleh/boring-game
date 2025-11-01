/**
 * AudioLoader - Audio loading and caching system
 * Iteration 3.3: Audio System Implementation
 */

import type {
  AudioLoaderConfig,
  AudioLoadResult,
  AudioCacheEntry
} from './types.js';

export class AudioLoader {
  private config: AudioLoaderConfig;
  private audioContext: AudioContext | null = null;
  private cache: Map<string, AudioCacheEntry> = new Map();
  private metrics = {
    totalLoads: 0,
    avgLoadTime: 0,
    cacheHits: 0,
    cacheMisses: 0,
    cacheHitRate: 0
  };

  constructor(config: AudioLoaderConfig) {
    this.config = config;
  }

  /**
   * Set audio context for decoding
   */
  setAudioContext(context: AudioContext): void {
    this.audioContext = context;
  }

  /**
   * Load audio from URL
   */
  async load(trackId: string, url: string): Promise<AudioLoadResult> {
    const startTime = performance.now();

    try {
      if (!this.audioContext) {
        throw new Error('AudioContext not set');
      }

      // Check cache first
      const cached = this.getFromCache(trackId);
      if (cached) {
        this.recordCacheHit();
        return {
          buffer: cached,
          url,
          loadTime: 0,
          size: this.getCacheEntry(trackId)?.size || 0,
          fromCache: true
        };
      }

      this.recordCacheMiss();

      // Fetch audio data
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const size = arrayBuffer.byteLength;

      // Decode audio data
      const buffer = await this.decodeAudioData(arrayBuffer);

      // Cache the buffer
      if (this.config.cacheEnabled) {
        this.cacheBuffer(trackId, buffer, size);
      }

      const loadTime = performance.now() - startTime;
      this.recordLoad(loadTime);

      return {
        buffer,
        url,
        loadTime,
        size,
        fromCache: false
      };
    } catch (error) {
      console.error(`Failed to load audio: ${trackId}`, error);
      throw error;
    }
  }

  /**
   * Decode audio data into AudioBuffer
   */
  private async decodeAudioData(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    if (!this.audioContext) {
      throw new Error('AudioContext not set');
    }

    // Wrap in Promise for older browsers
    return new Promise((resolve, reject) => {
      this.audioContext!.decodeAudioData(
        arrayBuffer.slice(0), // Clone for safety
        (buffer) => resolve(buffer),
        (error) => reject(error)
      );
    });
  }

  /**
   * Preload critical SFX
   */
  async preloadCriticalSFX(progressCallback?: (progress: number) => void): Promise<AudioLoadResult[]> {
    const results: AudioLoadResult[] = [];

    for (let i = 0; i < this.config.preloadCriticalSFX.length; i++) {
      const sfxId = this.config.preloadCriticalSFX[i];
      const url = `${this.config.baseUrl}/sfx/${sfxId}.ogg`;

      try {
        const result = await this.load(sfxId, url);
        results.push(result);

        if (progressCallback) {
          progressCallback((i + 1) / this.config.preloadCriticalSFX.length);
        }
      } catch (error) {
        console.warn(`Failed to preload SFX: ${sfxId}`, error);
        // Continue with other SFX
      }
    }

    return results;
  }

  /**
   * Lazy load music tracks
   */
  async lazyLoadMusic(): Promise<AudioLoadResult[]> {
    const results: AudioLoadResult[] = [];

    for (const musicId of this.config.lazyLoadMusic) {
      const url = `${this.config.baseUrl}/music/${musicId}.mp3`;

      try {
        const result = await this.load(musicId, url);
        results.push(result);
      } catch (error) {
        console.warn(`Failed to lazy load music: ${musicId}`, error);
      }
    }

    return results;
  }

  /**
   * Cache audio buffer
   */
  private cacheBuffer(trackId: string, buffer: AudioBuffer, size: number): void {
    if (!this.config.cacheEnabled) {
      return;
    }

    // Check cache size limit
    const currentCacheSize = this.getCacheSize();
    if (currentCacheSize + size > this.config.maxCacheSize * 1024 * 1024) {
      // Evict oldest entries
      this.evictCache(size);
    }

    const entry: AudioCacheEntry = {
      id: trackId,
      buffer,
      lastAccessed: Date.now(),
      accessCount: 0,
      size
    };

    this.cache.set(trackId, entry);
  }

  /**
   * Evict cache entries to make space
   */
  private evictCache(requiredSize: number): void {
    // Sort by last accessed time
    const entries = Array.from(this.cache.entries())
      .sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);

    let freedSize = 0;
    for (const [id, entry] of entries) {
      this.cache.delete(id);
      freedSize += entry.size;

      if (freedSize >= requiredSize) {
        break;
      }
    }

    console.log(`Evicted cache entries, freed ${freedSize} bytes`);
  }

  /**
   * Get audio from cache
   */
  getFromCache(trackId: string): AudioBuffer | undefined {
    const entry = this.cache.get(trackId);

    if (entry) {
      // Update access stats
      entry.lastAccessed = Date.now();
      entry.accessCount++;
      return entry.buffer;
    }

    return undefined;
  }

  /**
   * Get cache entry metadata
   */
  getCacheEntry(trackId: string): AudioCacheEntry | undefined {
    return this.cache.get(trackId);
  }

  /**
   * Get cache size in bytes
   */
  getCacheSize(): number {
    let total = 0;
    for (const entry of this.cache.values()) {
      total += entry.size;
    }
    return total;
  }

  /**
   * Record cache hit
   */
  private recordCacheHit(): void {
    this.metrics.cacheHits++;
    this.updateCacheHitRate();
  }

  /**
   * Record cache miss
   */
  private recordCacheMiss(): void {
    this.metrics.cacheMisses++;
    this.updateCacheHitRate();
  }

  /**
   * Update cache hit rate
   */
  private updateCacheHitRate(): void {
    const total = this.metrics.cacheHits + this.metrics.cacheMisses;
    this.metrics.cacheHitRate = total > 0 ? this.metrics.cacheHits / total : 0;
  }

  /**
   * Record load metrics
   */
  private recordLoad(loadTime: number): void {
    this.metrics.totalLoads++;
    this.metrics.avgLoadTime =
      (this.metrics.avgLoadTime * (this.metrics.totalLoads - 1) + loadTime) / this.metrics.totalLoads;
  }

  /**
   * Get metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      cacheSize: this.getCacheSize(),
      cachedEntries: this.cache.size
    };
  }

  /**
   * Check if cache is enabled
   */
  isCacheEnabled(): boolean {
    return this.config.cacheEnabled;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    console.log('Audio cache cleared');
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.cache.clear();
    this.audioContext = null;
  }
}
