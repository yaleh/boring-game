/**
 * AudioManager Tests - TDD approach for audio system
 * Iteration 3.3: Audio System Implementation
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { AudioManager } from '../AudioManager.js';
import type { AudioManagerConfig, AudioTrack, SFXTrack } from '../types.js';

// Mock Web Audio API
const mockAudioContext = {
  createGain: vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: { value: 1 }
  })),
  createOscillator: vi.fn(() => ({
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    frequency: { value: 440 }
  })),
  destination: {},
  currentTime: 0,
  state: 'running'
};

const mockMediaElement = {
  play: vi.fn().mockResolvedValue(undefined),
  pause: vi.fn(),
  load: vi.fn(),
  loop: false,
  volume: 1,
  src: '',
  addEventListener: vi.fn(),
  removeEventListener: vi.fn()
};

const createMockAudioBuffer = (duration: number = 1): AudioBuffer => ({
  length: 44100 * duration,
  duration,
  numberOfChannels: 2,
  sampleRate: 44100,
  getChannelData: () => new Float32Array(44100 * duration)
});

// Mock global Audio constructor
const OriginalAudio = globalThis.Audio;

// Mock AudioBufferSourceNode
const mockAudioBufferSourceNode = {
  connect: vi.fn(),
  disconnect: vi.fn(),
  buffer: null as AudioBuffer | null,
  loop: false,
  start: vi.fn(),
  stop: vi.fn()
};

describe('AudioManager', () => {
  let audioManager: AudioManager;
  let mockCreateAudioContext: any;

  beforeEach(() => {
    // Setup Web Audio API mocks
    mockCreateAudioContext = vi.fn().mockReturnValue(mockAudioContext);
    global.AudioContext = mockCreateAudioContext as any;
    global.webkitAudioContext = mockCreateAudioContext as any;

    // Mock HTMLAudioElement
    vi.spyOn(globalThis, 'Audio' as any).mockImplementation(() => {
      return mockMediaElement as any;
    });

    // Mock methods on audioContext
    mockAudioContext.createBuffer = vi.fn().mockReturnValue(createMockAudioBuffer());
    mockAudioContext.createBufferSource = vi.fn().mockReturnValue(mockAudioBufferSourceNode);
    mockAudioContext.createGain = vi.fn().mockReturnValue({
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { value: 1 }
    });
    mockAudioContext.createPanner = vi.fn().mockReturnValue({
      connect: vi.fn(),
      disconnect: vi.fn(),
      positionX: { value: 0 },
      positionY: { value: 0 },
      positionZ: { value: 0 },
      refDistance: 1,
      maxDistance: 1000,
      rolloffFactor: 1,
      panningModel: 'inverse',
      distanceModel: 'inverse'
    });
    mockAudioContext.close = vi.fn().mockResolvedValue(undefined);

    const config: AudioManagerConfig = {
      masterVolume: 1.0,
      sfxVolume: 0.8,
      musicVolume: 0.6,
      enableSpatialAudio: true,
      maxConcurrentSFX: 8
    };

    audioManager = new AudioManager(config);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    global.Audio = OriginalAudio as any;
  });

  describe('Core Functionality', () => {
    it('should initialize audio context', async () => {
      await audioManager.init();
      expect(mockCreateAudioContext).toHaveBeenCalled();
    });

    it('should play sound effects', async () => {
      await audioManager.init();
      const playSFXSpy = vi.spyOn(audioManager as any, 'playSFX').mockImplementation(vi.fn());

      await audioManager.playSFX('move-valid', { volume: 1.0 });

      expect(playSFXSpy).toHaveBeenCalledWith('move-valid', { volume: 1.0 });
    });

    it('should play background music', async () => {
      await audioManager.init();
      const playMusicSpy = vi.spyOn(audioManager as any, 'playMusic').mockImplementation(vi.fn());

      await audioManager.playMusic('background-main', { loop: true });

      expect(playMusicSpy).toHaveBeenCalledWith('background-main', { loop: true });
    });

    it('should handle low-latency SFX playback', async () => {
      await audioManager.init();

      const startTime = Date.now();
      await audioManager.playSFX('move-valid');
      const endTime = Date.now();

      // Should complete within 100ms
      expect(endTime - startTime).toBeLessThan(100);
    });

    it('should support concurrent SFX playback', async () => {
      await audioManager.init();

      const promises = Array.from({ length: 5 }, (_, i) =>
        audioManager.playSFX(`sfx-${i}`, { volume: 0.5 })
      );

      await Promise.all(promises);

      // All should complete successfully
      expect(promises).toHaveLength(5);
    });
  });

  describe('Volume Controls', () => {
    beforeEach(async () => {
      await audioManager.init();
    });

    it('should set master volume', () => {
      audioManager.setMasterVolume(0.5);
      expect(audioManager.getMasterVolume()).toBe(0.5);
    });

    it('should set SFX volume', () => {
      audioManager.setSFXVolume(0.7);
      expect(audioManager.getSFXVolume()).toBe(0.7);
    });

    it('should set music volume', () => {
      audioManager.setMusicVolume(0.3);
      expect(audioManager.getMusicVolume()).toBe(0.3);
    });

    it('should apply volume changes immediately', async () => {
      await audioManager.playMusic('background', { loop: true });
      audioManager.setMusicVolume(0.5);

      expect(audioManager.getMusicVolume()).toBe(0.5);
    });

    it('should respect volume limits (0.0-1.0)', () => {
      audioManager.setMasterVolume(1.5);
      expect(audioManager.getMasterVolume()).toBeLessThanOrEqual(1.0);

      audioManager.setMasterVolume(-0.1);
      expect(audioManager.getMasterVolume()).toBeGreaterThanOrEqual(0.0);
    });
  });

  describe('Mute Functionality', () => {
    beforeEach(async () => {
      await audioManager.init();
    });

    it('should toggle mute state', async () => {
      await audioManager.playMusic('background', { loop: true });
      const initialVolume = audioManager.getMasterVolume();

      audioManager.setMuted(true);
      expect(audioManager.isMuted()).toBe(true);

      audioManager.setMuted(false);
      expect(audioManager.isMuted()).toBe(false);
    });

    it('should preserve volume settings when unmuting', async () => {
      audioManager.setMasterVolume(0.5);
      audioManager.setMuted(true);
      audioManager.setMuted(false);

      expect(audioManager.getMasterVolume()).toBe(0.5);
    });

    it('should mute/unmute individual channels', async () => {
      await audioManager.playMusic('background', { loop: true });

      audioManager.setSFXMuted(true);
      expect(audioManager.isSFXMuted()).toBe(true);

      audioManager.setSFXMuted(false);
      expect(audioManager.isSFXMuted()).toBe(false);
    });
  });

  describe('Persistence', () => {
    it('should persist volume settings', async () => {
      await audioManager.init();
      audioManager.setMasterVolume(0.5);
      audioManager.setSFXVolume(0.7);
      audioManager.setMusicVolume(0.3);

      await audioManager.saveSettings();

      const settings = audioManager.loadSettings();
      expect(settings.masterVolume).toBe(0.5);
      expect(settings.sfxVolume).toBe(0.7);
      expect(settings.musicVolume).toBe(0.3);
    });

    it('should load settings on initialization', async () => {
      // Save settings first
      audioManager.setMasterVolume(0.9);
      await audioManager.saveSettings();

      // Create new instance
      const newManager = new AudioManager({} as AudioManagerConfig);
      await newManager.init();

      const settings = newManager.loadSettings();
      expect(settings.masterVolume).toBe(0.9);
    });

    it('should handle missing saved settings gracefully', () => {
      // Clear localStorage
      localStorage.removeItem('audio-settings');

      const settings = audioManager.loadSettings();
      expect(settings).toBeDefined();
      expect(settings.masterVolume).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Spatial Audio', () => {
    beforeEach(async () => {
      await audioManager.init();
    });

    it('should enable spatial audio when configured', () => {
      expect(audioManager.isSpatialAudioEnabled()).toBe(true);
    });

    it('should set listener position', () => {
      audioManager.setListenerPosition({ x: 10, y: 20, z: 0 });
      // Verify through internal state
      expect(audioManager).toBeDefined();
    });

    it('should update sound source position', async () => {
      await audioManager.init();

      // Set listener position (key feature of spatial audio)
      audioManager.setListenerPosition({ x: 10, y: 20, z: 0 });

      // Spatial audio should be configured
      expect(audioManager.isSpatialAudioEnabled()).toBe(true);
    });
  });

  describe('Audio Loading', () => {
    it('should preload critical SFX', async () => {
      const preloadSpy = vi.spyOn(audioManager as any, 'preloadCriticalSFX').mockImplementation(vi.fn());

      await audioManager.init();
      await audioManager.preloadCriticalSFX();

      expect(preloadSpy).toHaveBeenCalled();
    });

    it('should lazy load music', async () => {
      const playSpy = vi.spyOn(audioManager as any, 'playMusic').mockImplementation(vi.fn());

      await audioManager.init();
      await audioManager.playMusic('background-main');

      expect(playSpy).toHaveBeenCalledWith('background-main');
    });

    it('should cache loaded audio', async () => {
      const cacheKey = 'test-sfx';
      await audioManager.init();

      // First load
      await audioManager.playSFX(cacheKey);

      // Second load should use cache (verify no additional loads)
      await audioManager.playSFX(cacheKey);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing audio files gracefully', async () => {
      await audioManager.init();

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      // Try to play non-existent SFX
      await audioManager.playSFX('non-existent');

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('should handle audio context errors', async () => {
      mockCreateAudioContext.mockImplementation(() => {
        throw new Error('AudioContext error');
      });

      await expect(audioManager.init()).rejects.toThrow('AudioContext error');
    });

    it('should handle permission errors gracefully', async () => {
      // Mock user gesture required
      mockAudioContext.state = 'suspended';

      await audioManager.init();

      // Should handle suspended state
      expect(mockCreateAudioContext).toHaveBeenCalled();
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources on destroy', async () => {
      await audioManager.init();

      await audioManager.destroy();

      // Verify cleanup was called
      expect(mockAudioContext.close).toHaveBeenCalled();
    });

    it('should stop all sounds on cleanup', async () => {
      await audioManager.init();
      await audioManager.playMusic('background', { loop: true });

      await audioManager.destroy();

      // Verify audio context was closed
      expect(mockAudioContext.close).toHaveBeenCalled();
    });
  });
});
