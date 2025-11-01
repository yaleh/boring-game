/**
 * Audio System Types
 * Iteration 3.3: Audio System Implementation
 */

export type AudioFormat = 'mp3' | 'ogg' | 'wav';

export type AudioType = 'music' | 'sfx';

export interface AudioManagerConfig {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  enableSpatialAudio: boolean;
  maxConcurrentSFX: number;
  preloadCritical?: boolean;
  lazyLoadMusic?: boolean;
}

export interface AudioSettings {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  isMuted: boolean;
  isSFXMuted: boolean;
  isMusicMuted: boolean;
}

export interface SpatialPosition {
  x: number;
  y: number;
  z: number;
}

export interface AudioTrack {
  id: string;
  url: string;
  format: AudioFormat;
  type: AudioType;
  size: number; // in bytes
  duration: number; // in seconds
  sampleRate?: number;
  bitRate?: number;
}

export interface SFXTrack extends AudioTrack {
  type: 'sfx';
  latency: 'critical' | 'normal' | 'low-priority';
}

export interface MusicTrack extends AudioTrack {
  type: 'music';
  loop: boolean;
  fadeIn?: number;
  fadeOut?: number;
}

export interface PlaybackOptions {
  volume?: number;
  loop?: boolean;
  fadeIn?: number;
  fadeOut?: number;
  spatial?: SpatialPosition;
  priority?: number;
}

export interface AudioLoaderConfig {
  preloadCriticalSFX: string[];
  lazyLoadMusic: string[];
  baseUrl: string;
  cacheEnabled: boolean;
  maxCacheSize: number; // in MB
}

export interface AudioLoadResult {
  buffer?: AudioBuffer;
  url: string;
  loadTime: number; // in ms
  size: number; // in bytes
  fromCache: boolean;
}

export interface AudioCacheEntry {
  id: string;
  buffer: AudioBuffer;
  lastAccessed: number;
  accessCount: number;
  size: number;
}

export interface AudioContextState {
  state: AudioContextStateValue;
  sampleRate: number;
  baseLatency: number;
  outputLatency: number;
}

export interface AudioPermissionStatus {
  state: 'granted' | 'denied' | 'prompt';
  userGestureRequired: boolean;
}

export interface AudioPerformanceMetrics {
  totalSFXPlayed: number;
  avgSFXLatency: number; // in ms
  activeSources: number;
  cacheHitRate: number; // 0-1
  totalMemoryUsed: number; // in bytes
  loadTime: {
    critical: number;
    important: number;
    lazy: number;
  };
}

export interface AudioCompressionSettings {
  music: {
    format: AudioFormat;
    bitrate: number; // in kbps
    quality: number;
  };
  sfx: {
    format: AudioFormat;
    bitrate: number; // in kbps
    quality: number;
  };
  totalBudget: number; // in KB
}

export interface AudioAssetManifest {
  version: string;
  compression: AudioCompressionSettings;
  tracks: {
    sfx: SFXTrack[];
    music: MusicTrack[];
  };
  totalSize: number;
}

export const AUDIO_CONSTANTS = {
  MAX_VOLUME: 1.0,
  MIN_VOLUME: 0.0,
  DEFAULT_MASTER_VOLUME: 0.8,
  DEFAULT_SFX_VOLUME: 0.9,
  DEFAULT_MUSIC_VOLUME: 0.6,
  MAX_CONCURRENT_SFX: 8,
  CRITICAL_SFX_LATENCY_MS: 100,
  AUDIO_CACHE_KEY: 'audio-settings',
  SETTINGS_VERSION: 1,
  DEFAULT_SPATIAL_MODEL: 'inverse',
  MAX_SPATIAL_DISTANCE: 1000
} as const;

export type AudioEventType =
  | 'audio:initialized'
  | 'audio:play-sfx'
  | 'audio:play-music'
  | 'audio:stop-music'
  | 'audio:volume-changed'
  | 'audio:mute-toggled'
  | 'audio:permission-granted'
  | 'audio:permission-denied'
  | 'audio:error';

export interface AudioEvent {
  type: AudioEventType;
  timestamp: number;
  data?: Record<string, any>;
}
