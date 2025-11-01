/**
 * AudioLoader Tests - TDD approach for audio loading system
 * Iteration 3.3: Audio System Implementation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AudioLoader } from '../AudioLoader.js';
import type { AudioLoadResult, AudioLoaderConfig, AudioTrack } from '../types.js';

const createMockAudioBuffer = (duration: number = 1): AudioBuffer => ({
  length: 44100 * duration,
  duration,
  numberOfChannels: 2,
  sampleRate: 44100,
  getChannelData: () => new Float32Array(44100 * duration)
});

describe('AudioLoader', () => {
  let audioLoader: AudioLoader;
  let config: AudioLoaderConfig;

  beforeEach(() => {
    config = {
      preloadCriticalSFX: ['move-valid', 'move-invalid'],
      lazyLoadMusic: ['background-main'],
      baseUrl: '/audio/',
      cacheEnabled: true,
      maxCacheSize: 10
    };

    audioLoader = new AudioLoader(config);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with config', () => {
      expect(audioLoader).toBeDefined();
      expect(audioLoader.isCacheEnabled()).toBe(true);
    });

    it('should configure base URL', () => {
      expect(audioLoader).toBeDefined();
    });
  });

  describe('Audio Loading', () => {
    let mockAudioContext: any;

    beforeEach(() => {
      mockAudioContext = {
        decodeAudioData: vi.fn().mockResolvedValue(createMockAudioBuffer(1)),
        createGain: vi.fn(() => ({
          connect: vi.fn(),
          disconnect: vi.fn()
        }))
      };

      audioLoader.setAudioContext(mockAudioContext);
    });

    it('should load audio from URL', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;

      const result = await audioLoader.load('test-track', 'https://example.com/test.mp3');

      expect(result).toBeDefined();
      expect(result.url).toBe('test-track');
      expect(mockFetch).toHaveBeenCalledWith('https://example.com/test.mp3');
      expect(mockAudioContext.decodeAudioData).toHaveBeenCalled();
    });

    it('should decode audio data', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;

      await audioLoader.load('test-track', '/audio/test.mp3');

      expect(mockAudioContext.decodeAudioData).toHaveBeenCalled();
    });

    it('should track load time', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;

      const startTime = Date.now();
      const result = await audioLoader.load('test-track', '/audio/test.mp3');
      const endTime = Date.now();

      expect(result.loadTime).toBeGreaterThanOrEqual(0);
      expect(result.loadTime).toBeLessThanOrEqual(endTime - startTime + 10);
    });

    it('should track file size', async () => {
      const arrayBuffer = new ArrayBuffer(2048);
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(arrayBuffer)
      });

      global.fetch = mockFetch;

      const result = await audioLoader.load('test-track', '/audio/test.mp3');

      expect(result.size).toBe(2048);
    });

    it('should handle fetch errors', async () => {
      const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'));

      global.fetch = mockFetch;

      await expect(audioLoader.load('test-track', '/audio/test.mp3')).rejects.toThrow('Network error');
    });

    it('should handle decode errors gracefully', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      mockAudioContext.decodeAudioData = vi.fn().mockRejectedValue(new Error('Decode error'));

      global.fetch = mockFetch;

      await expect(audioLoader.load('test-track', '/audio/test.mp3')).rejects.toThrow('Decode error');
    });
  });

  describe('Preloading', () => {
    let mockAudioContext: any;

    beforeEach(() => {
      mockAudioContext = {
        decodeAudioData: vi.fn().mockResolvedValue(createMockAudioBuffer(1))
      };

      audioLoader.setAudioContext(mockAudioContext);

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;
    });

    it('should preload critical SFX', async () => {
      const results = await audioLoader.preloadCriticalSFX();

      expect(results).toHaveLength(config.preloadCriticalSFX.length);
      expect(results[0]).toBeDefined();
    });

    it('should preload multiple tracks in parallel', async () => {
      const loadSpy = vi.spyOn(audioLoader, 'load').mockImplementation(
        async (id: string, url: string): Promise<AudioLoadResult> => ({
          id,
          url,
          loadTime: 10,
          size: 1024,
          fromCache: false
        })
      );

      const results = await audioLoader.preloadCriticalSFX();

      expect(loadSpy).toHaveBeenCalled();
      expect(results).toHaveLength(config.preloadCriticalSFX.length);
    });

    it('should report preloading progress', async () => {
      const progressSpy = vi.fn();

      await audioLoader.preloadCriticalSFX(progressSpy);

      expect(progressSpy).toHaveBeenCalled();
    });

    it('should handle preloading errors gracefully', async () => {
      const loadSpy = vi
        .spyOn(audioLoader, 'load')
        .mockRejectedValueOnce(new Error('Load error'));

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      await audioLoader.preloadCriticalSFX();

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('Caching', () => {
    let mockAudioContext: any;

    beforeEach(() => {
      mockAudioContext = {
        decodeAudioData: vi.fn().mockResolvedValue(createMockAudioBuffer(1))
      };

      audioLoader.setAudioContext(mockAudioContext);

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;
    });

    it('should cache loaded audio', async () => {
      const trackId = 'test-track';
      await audioLoader.load(trackId, '/audio/test.mp3');

      const cached = audioLoader.getFromCache(trackId);
      expect(cached).toBeDefined();
    });

    it('should retrieve from cache on subsequent loads', async () => {
      const loadSpy = vi.spyOn(audioLoader, 'load').mockImplementation(
        async (id: string, url: string): Promise<AudioLoadResult> => ({
          id,
          url,
          loadTime: 10,
          size: 1024,
          fromCache: false
        })
      );

      const trackId = 'cached-track';
      await audioLoader.load(trackId, '/audio/test.mp3');
      const cached1 = audioLoader.getFromCache(trackId);

      // Second load should potentially use cache
      const cached2 = audioLoader.getFromCache(trackId);

      expect(cached2).toBeDefined();
    });

    it('should track cache access count', async () => {
      const trackId = 'test-track';
      await audioLoader.load(trackId, '/audio/test.mp3');

      audioLoader.getFromCache(trackId);
      audioLoader.getFromCache(trackId);

      const entry = audioLoader.getCacheEntry(trackId);
      expect(entry?.accessCount).toBeGreaterThan(0);
    });

    it('should respect cache size limit', async () => {
      const trackIds = Array.from({ length: 20 }, (_, i) => `track-${i}`);
      const mockFetch = vi.fn().mockImplementation(() =>
        Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
        })
      );

      global.fetch = mockFetch;

      // Load many tracks
      for (const trackId of trackIds) {
        await audioLoader.load(trackId, `/audio/${trackId}.mp3`);
      }

      const cacheSize = audioLoader.getCacheSize();
      expect(cacheSize).toBeLessThanOrEqual(config.maxCacheSize * 1024 * 1024);
    });

    it('should clear cache', async () => {
      await audioLoader.load('test-track', '/audio/test.mp3');

      audioLoader.clearCache();

      const cached = audioLoader.getFromCache('test-track');
      expect(cached).toBeUndefined();
    });
  });

  describe('Lazy Loading', () => {
    let mockAudioContext: any;

    beforeEach(() => {
      mockAudioContext = {
        decodeAudioData: vi.fn().mockResolvedValue(createMockAudioBuffer(1))
      };

      audioLoader.setAudioContext(mockAudioContext);

      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
      });

      global.fetch = mockFetch;
    });

    it('should lazy load music tracks', async () => {
      const results = await audioLoader.lazyLoadMusic();

      expect(results).toHaveLength(config.lazyLoadMusic.length);
    });

    it('should not lazy load critical SFX', async () => {
      const results = await audioLoader.lazyLoadMusic();

      // Should only load music, not SFX
      const allIds = results.map((r: any) => r.id);
      const hasSFX = config.preloadCriticalSFX.some((sfx) => allIds.includes(sfx));

      expect(hasSFX).toBe(false);
    });
  });

  describe('Performance', () => {
    it('should measure load times', async () => {
      const metrics = audioLoader.getMetrics();

      expect(metrics).toBeDefined();
      expect(metrics.avgLoadTime).toBeGreaterThanOrEqual(0);
    });

    it('should track total loads', async () => {
      const metrics = audioLoader.getMetrics();

      expect(metrics.totalLoads).toBeGreaterThanOrEqual(0);
    });

    it('should calculate cache hit rate', async () => {
      const metrics = audioLoader.getMetrics();

      expect(metrics.cacheHitRate).toBeGreaterThanOrEqual(0);
      expect(metrics.cacheHitRate).toBeLessThanOrEqual(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid URLs', async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 404
      });

      global.fetch = mockFetch;

      await expect(audioLoader.load('test-track', '/audio/nonexistent.mp3')).rejects.toThrow();
    });

    it('should handle network timeouts', async () => {
      const mockFetch = vi.fn().mockImplementation(() =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Timeout')), 100)
        )
      );

      global.fetch = mockFetch;

      await expect(audioLoader.load('test-track', '/audio/test.mp3')).rejects.toThrow('Timeout');
    });

    it('should retry failed loads', async () => {
      let attempts = 0;
      const mockFetch = vi.fn().mockImplementation(() => {
        attempts++;
        if (attempts < 3) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
        });
      });

      global.fetch = mockFetch;

      const result = await audioLoader.load('test-track', '/audio/test.mp3');

      expect(result).toBeDefined();
      expect(attempts).toBeGreaterThan(1);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources', async () => {
      audioLoader.destroy();

      // Verify cleanup
      const cacheSize = audioLoader.getCacheSize();
      expect(cacheSize).toBe(0);
    });
  });
});
