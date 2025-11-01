/**
 * Asset Manager & Loading System Types
 * Defines types for asset loading, caching, preloading, and streaming
 */

import type { EventEmitter } from '../core/EventEmitter.js';

// =============================================================================
// CORE TYPES
// =============================================================================

/**
 * Supported asset types
 */
export enum AssetType {
  IMAGE = 'image',
  AUDIO = 'audio',
  JSON = 'json',
  TEXT = 'text',
  BINARY = 'binary'
}

/**
 * Asset load state
 */
export enum AssetLoadState {
  UNLOADED = 'unloaded',
  LOADING = 'loading',
  LOADED = 'loaded',
  ERROR = 'error',
  CACHED = 'cached'
}

/**
 * Asset priority levels for loading
 */
export enum AssetPriority {
  CRITICAL = 0,
  HIGH = 1,
  NORMAL = 2,
  LOW = 3,
  BACKGROUND = 4
}

/**
 * Cache storage types
 */
export enum CacheStorageType {
  MEMORY = 'memory',
  INDEXEDDB = 'indexeddb'
}

/**
 * Loading strategy
 */
export enum LoadingStrategy {
  SYNCHRONOUS = 'synchronous',
  ASYNCHRONOUS = 'asynchronous',
  LAZY = 'lazy',
  STREAMING = 'streaming'
}

// =============================================================================
// CORE ASSET INTERFACE
// =============================================================================

/**
 * Base asset metadata
 */
export interface BaseAsset {
  id: string;
  type: AssetType;
  url: string;
  size: number;
  lastModified?: string;
  version?: string;
}

/**
 * Image asset metadata
 */
export interface ImageAsset extends BaseAsset {
  type: AssetType.IMAGE;
  width: number;
  height: number;
  format: string;
  hasAlpha: boolean;
}

/**
 * Audio asset metadata
 */
export interface AudioAsset extends BaseAsset {
  type: AssetType.AUDIO;
  duration: number;
  format: string;
  channels: number;
  sampleRate: number;
}

/**
 * JSON asset metadata
 */
export interface JSONAsset extends BaseAsset {
  type: AssetType.JSON;
  schema?: string;
  compressed?: boolean;
}

/**
 * Text asset metadata
 */
export interface TextAsset extends BaseAsset {
  type: AssetType.TEXT;
  encoding: string;
  format: string;
}

/**
 * Binary asset metadata
 */
export interface BinaryAsset extends BaseAsset {
  type: AssetType.BINARY;
  mimeType: string;
}

/**
 * Union type for all asset types
 */
export type Asset = ImageAsset | AudioAsset | JSONAsset | TextAsset | BinaryAsset;

// =============================================================================
// LOADING AND TRACKING
// =============================================================================

/**
 * Asset load options
 */
export interface LoadOptions {
  priority?: AssetPriority;
  strategy?: LoadingStrategy;
  timeout?: number;
  retryCount?: number;
  cache?: boolean;
  storageType?: CacheStorageType;
  dependencies?: string[];
  preload?: boolean;
  metadata?: Record<string, unknown>;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
}

/**
 * Progress tracking for individual assets
 */
export interface AssetProgress {
  assetId: string;
  loaded: number;
  total: number;
  percentage: number;
  stage: string;
  timestamp: number;
}

/**
 * Complete load result for an asset
 */
export interface LoadResult<T = unknown> {
  asset: Asset;
  data: T;
  fromCache: boolean;
  loadTime: number;
  bytesLoaded: number;
  progress: AssetProgress;
}

// =============================================================================
// CACHING
// =============================================================================

/**
 * Cache entry
 */
export interface CacheEntry<T = unknown> {
  asset: Asset;
  data: T;
  timestamp: number;
  accessCount: number;
  lastAccess: number;
  size: number;
  ttl?: number;
  storageType: CacheStorageType;
  version: string;
}

/**
 * Cache configuration
 */
export interface CacheConfig {
  maxMemoryEntries?: number;
  maxMemorySize?: number; // in bytes
  maxIndexedDBEntries?: number;
  defaultTTL?: number; // in ms
  evictionPolicy?: 'lru' | 'lfu' | 'fifo';
  enableCompression?: boolean;
  enableVersioning?: boolean;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  entries: number;
  memoryEntries: number;
  indexedDBEntries: number;
  memorySize: number;
  indexedDBSize: number;
  evictions: number;
}

// =============================================================================
// DEPENDENCY MANAGEMENT
// =============================================================================

/**
 * Asset dependency
 */
export interface AssetDependency {
  assetId: string;
  required: boolean;
  loadAfter?: string[]; // Asset IDs that must load before this one
}

/**
 * Dependency graph node
 */
export interface DependencyNode {
  assetId: string;
  dependencies: AssetDependency[];
  dependents: string[]; // Asset IDs that depend on this one
  loadOrder: number;
  priority: AssetPriority;
}

// =============================================================================
// PRELOADING SYSTEM
// =============================================================================

/**
 * Preload group configuration
 */
export interface PreloadGroup {
  id: string;
  assets: string[];
  priority: AssetPriority;
  dependencies: AssetDependency[];
  parallel?: boolean;
  timeout?: number;
}

/**
 * Preload progress tracking
 */
export interface PreloadProgress {
  groupId: string;
  totalAssets: number;
  loadedAssets: number;
  failedAssets: number;
  currentAsset?: string;
  stage: 'initializing' | 'loading' | 'resolving-dependencies' | 'complete' | 'error';
  errors: Error[];
  startTime: number;
  estimatedTimeRemaining?: number;
}

// =============================================================================
// STREAMING MANAGER
// =============================================================================

/**
 * Streaming configuration
 */
export interface StreamingConfig {
  chunkSize?: number;
  bufferSize?: number;
  maxConcurrent?: number;
  retryAttempts?: number;
  backoffStrategy?: 'linear' | 'exponential';
  enablePriorityQueue?: boolean;
}

/**
 * Stream state
 */
export interface StreamState {
  assetId: string;
  loaded: number;
  total: number;
  chunks: Array<{
    index: number;
    data: ArrayBuffer;
    loaded: boolean;
  }>;
  isComplete: boolean;
  error?: Error;
}

// =============================================================================
// ASSET MANAGER CONFIGURATION
// =============================================================================

/**
 * Asset Manager configuration
 */
export interface AssetManagerConfig {
  maxConcurrentLoads?: number;
  defaultTimeout?: number;
  defaultRetryCount?: number;
  enablePreloading?: boolean;
  enableStreaming?: boolean;
  enableCache?: boolean;
  cacheConfig?: CacheConfig;
  streamingConfig?: StreamingConfig;
  enableMetrics?: boolean;
  enableProgressTracking?: boolean;
  assetRoot?: string;
  retryDelay?: number;
  networkTimeout?: number;
}

// =============================================================================
// ASSET REGISTRY
// =============================================================================

/**
 * Asset registry entry
 */
export interface AssetRegistryEntry {
  asset: Asset;
  state: AssetLoadState;
  loadOptions: LoadOptions;
  dependencies: string[];
  loadCount: number;
  lastLoaded?: number;
  loadTime?: number;
  error?: Error;
  progress?: AssetProgress;
  data?: unknown;
}

// =============================================================================
// EVENT TYPES
// =============================================================================

/**
 * Asset Manager events
 */
export interface AssetManagerEvents {
  'asset:load:start': { assetId: string; asset: Asset };
  'asset:load:progress': AssetProgress;
  'asset:load:complete': { assetId: string; result: LoadResult };
  'asset:load:error': { assetId: string; error: Error; asset?: Asset };
  'asset:load:retry': { assetId: string; attempt: number; error: Error };
  'asset:unload': { assetId: string };
  'cache:hit': { assetId: string; storageType: CacheStorageType };
  'cache:miss': { assetId: string };
  'cache:evict': { assetId: string; reason: string };
  'cache:clear': { storageType: CacheStorageType };
  'preload:start': { groupId: string };
  'preload:progress': PreloadProgress;
  'preload:complete': { groupId: string; duration: number };
  'preload:error': { groupId: string; errors: Error[] };
  'stream:start': { assetId: string };
  'stream:progress': { assetId: string; loaded: number; total: number };
  'stream:complete': { assetId: string };
  'stream:error': { assetId: string; error: Error };
  'metrics:update': { stats: AssetManagerStats };
}

// =============================================================================
// METRICS AND STATISTICS
// =============================================================================

/**
 * Asset loading metrics
 */
export interface AssetMetrics {
  totalLoads: number;
  successfulLoads: number;
  failedLoads: number;
  cacheHits: number;
  cacheMisses: number;
  totalBytesLoaded: number;
  averageLoadTime: number;
  minLoadTime: number;
  maxLoadTime: number;
  preloadTime: number;
  streamTime: number;
  networkRequests: number;
  retryCount: number;
}

/**
 * Performance metrics
 */
export interface AssetPerformanceMetrics {
  initialLoadTime: number;
  timeToInteractive: number;
  timeToFirstByte: number;
  cacheHitRate: number;
  bandwidthUtilization: number;
  averageLatency: number;
  throughput: number; // bytes per second
  errorRate: number;
  averageProgressAccuracy: number;
}

/**
 * Comprehensive statistics
 */
export interface AssetManagerStats {
  assets: AssetMetrics;
  cache: CacheStats;
  performance: AssetPerformanceMetrics;
  timestamp: number;
}

// =============================================================================
// FACTORY TYPES
// =============================================================================

/**
 * Asset factory function
 */
export interface AssetFactory<T = unknown> {
  canLoad(url: string): boolean;
  load(url: string, options: LoadOptions): Promise<LoadResult<T>>;
  unload?(assetId: string): void;
}

/**
 * Cache strategy interface
 */
export interface CacheStrategy<T = unknown> {
  get(key: string): Promise<CacheEntry<T> | null>;
  set(key: string, entry: CacheEntry<T>): Promise<void>;
  delete(key: string): Promise<boolean>;
  clear(): Promise<void>;
  has(key: string): Promise<boolean>;
  getStats(): Promise<CacheStats>;
  size(): Promise<number>;
}

// =============================================================================
// INTEGRATION TYPES
// =============================================================================

/**
 * Game integration configuration
 */
export interface GameIntegrationConfig {
  eventEmitter: EventEmitter;
  gameLoopIntegration?: boolean;
  enableAsyncLoading?: boolean;
  progressUpdateInterval?: number;
}

// =============================================================================
// UTILITY TYPES
// =============================================================================

/**
 * Load result with error handling
 */
export type AssetLoadResult<T = unknown> = LoadResult<T> | Error;

/**
 * Preload group result
 */
export interface PreloadGroupResult {
  group: PreloadGroup;
  success: boolean;
  errors: Error[];
  duration: number;
  results: Map<string, LoadResult>;
}

// =============================================================================
// CONSTANTS
// =============================================================================

/**
 * Default configuration values
 */
export const DEFAULT_ASSET_MANAGER_CONFIG: Required<AssetManagerConfig> = {
  maxConcurrentLoads: 6,
  defaultTimeout: 30000,
  defaultRetryCount: 3,
  enablePreloading: true,
  enableStreaming: false,
  enableCache: true,
  cacheConfig: {
    maxMemoryEntries: 100,
    maxMemorySize: 50 * 1024 * 1024, // 50MB
    maxIndexedDBEntries: 1000,
    defaultTTL: 24 * 60 * 60 * 1000, // 24 hours
    evictionPolicy: 'lru',
    enableCompression: false,
    enableVersioning: true
  },
  streamingConfig: {
    chunkSize: 64 * 1024, // 64KB
    bufferSize: 256 * 1024, // 256KB
    maxConcurrent: 3,
    retryAttempts: 3,
    backoffStrategy: 'exponential',
    enablePriorityQueue: true
  },
  enableMetrics: true,
  enableProgressTracking: true,
  assetRoot: '',
  retryDelay: 1000,
  networkTimeout: 10000
};

export const DEFAULT_CACHE_CONFIG: Required<CacheConfig> = {
  maxMemoryEntries: 100,
  maxMemorySize: 50 * 1024 * 1024,
  maxIndexedDBEntries: 1000,
  defaultTTL: 24 * 60 * 60 * 1000,
  evictionPolicy: 'lru',
  enableCompression: false,
  enableVersioning: true
};

/**
 * Performance thresholds
 */
export const ASSET_LOADING_THRESHOLDS = {
  INITIAL_LOAD_TIME: 2000, // 2 seconds
  PROGRESS_ACCURACY: 1, // 1%
  CACHE_HIT_RATE: 80, // 80%
  BUNDLE_SIZE: 50 * 1024, // 50KB
  MAX_MEMORY_LEAKS: 0,
  LATENCY: 50 // 50ms
} as const;
