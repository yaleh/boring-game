/**
 * AudioManager - Comprehensive audio system with SFX, music, and spatial audio
 * Iteration 3.3: Audio System Implementation
 */

import { AudioLoader } from './AudioLoader.js';
import { AudioControls } from './AudioControls.js';
import type {
  AudioManagerConfig,
  AudioSettings,
  SpatialPosition,
  PlaybackOptions,
  AudioEvent,
  AudioEventType
} from './types.js';
import { AUDIO_CONSTANTS } from './types.js';

export class AudioManager {
  private config: AudioManagerConfig;
  private audioContext: AudioContext | null = null;
  private audioLoader: AudioLoader;
  private audioControls: AudioControls;
  private eventEmitter: EventTarget;

  // Audio node graph
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private spatialPanner: PannerNode | null = null;

  // Playback tracking
  private activeSFX: Map<string, AudioBufferSourceNode[]> = new Map();
  private activeMusic: AudioBufferSourceNode | null = null;
  private sfxSourcePool: AudioBufferSourceNode[] = [];
  private isInitialized = false;

  // Performance tracking
  private metrics = {
    totalSFXPlayed: 0,
    avgSFXLatency: 0,
    activeSources: 0,
    loadTime: { critical: 0, important: 0, lazy: 0 }
  };

  constructor(config: AudioManagerConfig) {
    this.config = {
      masterVolume: config.masterVolume ?? AUDIO_CONSTANTS.DEFAULT_MASTER_VOLUME,
      sfxVolume: config.sfxVolume ?? AUDIO_CONSTANTS.DEFAULT_SFX_VOLUME,
      musicVolume: config.musicVolume ?? AUDIO_CONSTANTS.DEFAULT_MUSIC_VOLUME,
      enableSpatialAudio: config.enableSpatialAudio ?? true,
      maxConcurrentSFX: config.maxConcurrentSFX ?? AUDIO_CONSTANTS.MAX_CONCURRENT_SFX,
      preloadCritical: config.preloadCritical ?? true,
      lazyLoadMusic: config.lazyLoadMusic ?? true
    };

    this.audioControls = new AudioControls();
    this.eventEmitter = new EventTarget();

    // Initialize audio loader with configuration
    this.audioLoader = new AudioLoader({
      preloadCriticalSFX: ['move-valid', 'move-invalid', 'click', 'win', 'lose'],
      lazyLoadMusic: ['background-main'],
      baseUrl: '/audio/',
      cacheEnabled: true,
      maxCacheSize: 10
    });
  }

  /**
   * Initialize the audio system
   */
  async init(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Create AudioContext
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContextClass();

      // Handle suspended state (requires user interaction)
      if (this.audioContext.state === 'suspended') {
        console.warn('AudioContext is suspended, user interaction required');
      }

      // Create audio node graph
      this.createAudioNodes();

      // Set up event listeners
      this.setupEventListeners();

      // Preload critical assets if configured
      if (this.config.preloadCritical) {
        const startTime = performance.now();
        await this.preloadCriticalSFX();
        this.metrics.loadTime.critical = performance.now() - startTime;
      }

      // Load settings from storage
      this.audioControls.loadSettings();

      this.isInitialized = true;
      this.dispatchEvent('audio:initialized', { timestamp: Date.now() });
    } catch (error) {
      console.error('Failed to initialize audio system:', error);
      throw error;
    }
  }

  /**
   * Create Web Audio API node graph
   */
  private createAudioNodes(): void {
    if (!this.audioContext) {
      throw new Error('AudioContext not initialized');
    }

    // Create gain nodes for volume control
    this.masterGain = this.audioContext.createGain();
    this.sfxGain = this.audioContext.createGain();
    this.musicGain = this.audioContext.createGain();

    // Create spatial panner if enabled
    if (this.config.enableSpatialAudio) {
      this.spatialPanner = this.audioContext.createPanner();
      this.spatialPanner.panningModel = 'inverse';
      this.spatialPanner.distanceModel = 'inverse';
      this.spatialPanner.refDistance = 1;
      this.spatialPanner.maxDistance = AUDIO_CONSTANTS.MAX_SPATIAL_DISTANCE;
      this.spatialPanner.rolloffFactor = 1;

      // Connect spatial panner to master
      this.spatialPanner.connect(this.masterGain);
    }

    // Connect gain nodes: sfx/music → master → destination
    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(this.audioContext.destination);

    // Set initial volumes
    this.updateVolumes();
  }

  /**
   * Update volume levels
   */
  private updateVolumes(): void {
    if (!this.masterGain || !this.sfxGain || !this.musicGain) {
      return;
    }

    const settings = this.audioControls.getSettings();

    this.masterGain.gain.value = settings.isMuted ? 0 : settings.masterVolume;
    this.sfxGain.gain.value = settings.isSFXMuted ? 0 : settings.sfxVolume;
    this.musicGain.gain.value = settings.isMusicMuted ? 0 : settings.musicVolume;
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    this.audioControls.on('volume-changed', () => {
      this.updateVolumes();
      this.dispatchEvent('audio:volume-changed', {});
    });

    this.audioControls.on('mute-changed', () => {
      this.updateVolumes();
      this.dispatchEvent('audio:mute-toggled', {});
    });
  }

  /**
   * Play a sound effect
   */
  async playSFX(sfxId: string, options: PlaybackOptions = {}): Promise<void> {
    const startTime = performance.now();

    try {
      if (!this.isInitialized) {
        await this.init();
      }

      // Check concurrent SFX limit
      if (this.activeSFX.size >= this.config.maxConcurrentSFX) {
        console.warn('Max concurrent SFX reached, skipping:', sfxId);
        return;
      }

      // Get or create audio buffer
      const buffer = await this.audioLoader.getFromCache(sfxId);
      if (!buffer) {
        console.warn('SFX not loaded:', sfxId);
        return;
      }

      // Create buffer source
      const source = this.createBufferSource(buffer);
      if (!source) {
        return;
      }

      // Apply spatial audio if configured
      if (options.spatial && this.spatialPanner) {
        source.connect(this.spatialPanner);
        this.setSourcePosition(source, options.spatial);
      } else {
        source.connect(this.sfxGain);
      }

      // Configure playback
      if (options.volume !== undefined) {
        source.connect(this.sfxGain);
      }

      // Start playback
      const playStartTime = this.audioContext?.currentTime || 0;
      source.start(playStartTime);

      // Track active SFX
      if (!this.activeSFX.has(sfxId)) {
        this.activeSFX.set(sfxId, []);
      }
      this.activeSFX.get(sfxId)!.push(source);

      // Cleanup when done
      source.addEventListener('ended', () => {
        this.removeActiveSFX(sfxId, source);
      });

      // Update metrics
      this.metrics.totalSFXPlayed++;
      const latency = performance.now() - startTime;
      this.updateAverageLatency(latency);

      this.dispatchEvent('audio:play-sfx', { sfxId, latency });
    } catch (error) {
      console.error('Failed to play SFX:', sfxId, error);
      this.dispatchEvent('audio:error', { error, type: 'sfx-playback' });
    }
  }

  /**
   * Play background music
   */
  async playMusic(musicId: string, options: PlaybackOptions = { loop: true }): Promise<void> {
    try {
      if (!this.isInitialized) {
        await this.init();
      }

      // Stop current music if playing
      if (this.activeMusic) {
        this.stopMusic();
      }

      // Get or load audio buffer
      let buffer = await this.audioLoader.getFromCache(musicId);
      if (!buffer) {
        // Lazy load if not preloaded
        const result = await this.audioLoader.load(musicId, `/audio/music/${musicId}.mp3`);
        buffer = result.buffer;
      }

      if (!buffer) {
        console.warn('Music not loaded:', musicId);
        return;
      }

      // Create buffer source
      const source = this.createBufferSource(buffer);
      if (!source) {
        return;
      }

      source.loop = options.loop ?? true;

      // Connect to music gain
      source.connect(this.musicGain);

      // Start playback
      const playStartTime = this.audioContext?.currentTime || 0;
      source.start(playStartTime);

      this.activeMusic = source;

      // Cleanup when ended
      source.addEventListener('ended', () => {
        this.activeMusic = null;
      });

      this.dispatchEvent('audio:play-music', { musicId, loop: options.loop });
    } catch (error) {
      console.error('Failed to play music:', musicId, error);
      this.dispatchEvent('audio:error', { error, type: 'music-playback' });
    }
  }

  /**
   * Stop background music
   */
  stopMusic(): void {
    if (this.activeMusic) {
      try {
        const stopTime = this.audioContext?.currentTime || 0;
        this.activeMusic.stop(stopTime);
        this.activeMusic = null;
        this.dispatchEvent('audio:stop-music', {});
      } catch (error) {
        console.error('Failed to stop music:', error);
      }
    }
  }

  /**
   * Create a buffer source node
   */
  private createBufferSource(buffer: AudioBuffer): AudioBufferSourceNode | null {
    if (!this.audioContext) {
      console.error('AudioContext not initialized');
      return null;
    }

    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;

    return source;
  }

  /**
   * Remove active SFX from tracking
   */
  private removeActiveSFX(sfxId: string, source: AudioBufferSourceNode): void {
    const sources = this.activeSFX.get(sfxId);
    if (sources) {
      const index = sources.indexOf(source);
      if (index > -1) {
        sources.splice(index, 1);
      }

      if (sources.length === 0) {
        this.activeSFX.delete(sfxId);
      }
    }
  }

  /**
   * Set spatial position for audio source
   */
  setSourcePosition(source: AudioBufferSourceNode, position: SpatialPosition): void {
    if (this.spatialPanner) {
      this.spatialPanner.positionX.value = position.x;
      this.spatialPanner.positionY.value = position.y;
      this.spatialPanner.positionZ.value = position.z;
    }
  }

  /**
   * Set listener position for spatial audio
   */
  setListenerPosition(position: SpatialPosition): void {
    if (this.audioContext && this.audioContext.listener) {
      const listener = this.audioContext.listener as any;
      if (listener.positionX) {
        listener.positionX.value = position.x;
        listener.positionY.value = position.y;
        listener.positionZ.value = position.z;
      } else {
        // Fallback for older browsers
        listener.setPosition(position.x, position.y, position.z);
      }
    }
  }

  /**
   * Update average SFX latency
   */
  private updateAverageLatency(latency: number): void {
    const total = this.metrics.totalSFXPlayed;
    this.metrics.avgSFXLatency =
      (this.metrics.avgSFXLatency * (total - 1) + latency) / total;
  }

  // Volume control methods
  setMasterVolume(volume: number): void {
    this.audioControls.setMasterVolume(volume);
  }

  getMasterVolume(): number {
    return this.audioControls.getMasterVolume();
  }

  setSFXVolume(volume: number): void {
    this.audioControls.setSFXVolume(volume);
  }

  getSFXVolume(): number {
    return this.audioControls.getSFXVolume();
  }

  setMusicVolume(volume: number): void {
    this.audioControls.setMusicVolume(volume);
  }

  getMusicVolume(): number {
    return this.audioControls.getMusicVolume();
  }

  // Mute control methods
  setMuted(muted: boolean): void {
    this.audioControls.setMuted(muted);
  }

  isMuted(): boolean {
    return this.audioControls.isMuted();
  }

  setSFXMuted(muted: boolean): void {
    this.audioControls.setSFXMuted(muted);
  }

  isSFXMuted(): boolean {
    return this.audioControls.isSFXMuted();
  }

  setMusicMuted(muted: boolean): void {
    this.audioControls.setMusicMuted(muted);
  }

  isMusicMuted(): boolean {
    return this.audioControls.isMusicMuted();
  }

  // Spatial audio
  isSpatialAudioEnabled(): boolean {
    return this.config.enableSpatialAudio && !!this.spatialPanner;
  }

  // Settings persistence
  async saveSettings(): Promise<void> {
    await this.audioControls.saveSettings();
  }

  loadSettings(): AudioSettings {
    return this.audioControls.loadSettings();
  }

  // Preloading
  async preloadCriticalSFX(): Promise<void> {
    await this.audioLoader.preloadCriticalSFX();
  }

  // Audio context access for testing
  getAudioContext(): AudioContext | null {
    return this.audioContext;
  }

  setAudioContext(context: AudioContext): void {
    this.audioContext = context;
  }

  // Metrics
  getMetrics() {
    return {
      ...this.metrics,
      cacheHitRate: this.audioLoader.getMetrics().cacheHitRate,
      activeSources: this.activeSFX.size + (this.activeMusic ? 1 : 0)
    };
  }

  // Event system
  addEventListener(type: AudioEventType, listener: (event: AudioEvent) => void): void {
    this.eventEmitter.addEventListener(type, ((event: CustomEvent) => {
      listener(event.detail);
    }) as EventListener);
  }

  removeEventListener(type: AudioEventType, listener: (event: AudioEvent) => void): void {
    this.eventEmitter.removeEventListener(type, ((event: CustomEvent) => {
      listener(event.detail);
    }) as EventListener);
  }

  private dispatchEvent(type: AudioEventType, data: Record<string, any>): void {
    const event = new CustomEvent(type, {
      detail: {
        type,
        timestamp: Date.now(),
        ...data
      }
    });
    this.eventEmitter.dispatchEvent(event);
  }

  /**
   * Cleanup resources
   */
  async destroy(): Promise<void> {
    // Stop all active sounds
    for (const sources of this.activeSFX.values()) {
      sources.forEach(source => {
        try {
          source.stop();
        } catch (e) {
          // Ignore errors on stop
        }
      });
    }
    this.activeSFX.clear();

    if (this.activeMusic) {
      try {
        this.activeMusic.stop();
      } catch (e) {
        // Ignore errors on stop
      }
      this.activeMusic = null;
    }

    // Close audio context
    if (this.audioContext) {
      await this.audioContext.close();
      this.audioContext = null;
    }

    // Clear pools
    this.sfxSourcePool = [];

    this.isInitialized = false;
  }
}
