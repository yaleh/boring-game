/**
 * Asset Manager & Loading System - Main Exports
 * Complete asset loading, caching, preloading, and streaming solution
 */

// Core Asset Manager
export { AssetManager } from './AssetManager.js';

// Supporting Systems
export { AssetRegistry } from './AssetRegistry.js';
export { CacheLayer } from './CacheLayer.js';
export { PreloadingSystem } from './PreloadingSystem.js';
export { StreamingManager } from './StreamingManager.js';

// Types and Interfaces
export type * from './types.js';

// Constants
export {
  DEFAULT_ASSET_MANAGER_CONFIG,
  DEFAULT_CACHE_CONFIG,
  ASSET_LOADING_THRESHOLDS
} from './types.js';

// Re-export common types for convenience
export type {
  Asset,
  LoadOptions,
  LoadResult,
  AssetManagerConfig,
  AssetManagerStats,
  PreloadGroup,
  CacheEntry,
  StreamState
} from './types.js';

// Re-export enums
export {
  AssetType,
  AssetLoadState,
  AssetPriority,
  CacheStorageType,
  LoadingStrategy
} from './types.js';
