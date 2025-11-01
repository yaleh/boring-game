/**
 * Persistence Layer Exports
 * Main facade and utilities for game data persistence
 */

// Main facade
export { PersistenceManager } from './PersistenceManager';
export type { PersistenceManagerConfig } from './PersistenceManager';

// Storage strategies
export { LocalStorageStrategy } from './strategies/LocalStorageStrategy';
export { IndexedDBStrategy } from './strategies/IndexedDBStrategy';
export type { StorageStrategy } from './types';

// Schema management
export { SchemaVersionManager } from './SchemaVersionManager';

// Cross-tab synchronization
export { CrossTabSync } from './CrossTabSync';

// Types and utilities
export {
  STORAGE_THRESHOLD,
  CURRENT_SCHEMA_VERSION,
  type ExportedGameData,
  type GameMetadata,
  type PersistenceResult,
  type MigrationResult,
  type CrossTabUpdateEvent,
  type StrategySelection,
  type StorageQuotaInfo,
  PersistenceErrorType,
  type PersistenceError
} from './types';
