/**
 * Core types for persistence layer
 */

import type { SerializedGame } from '../engine/core/GameEngine';

export const STORAGE_THRESHOLD = 5 * 1024 * 1024; // 5MB

export const CURRENT_SCHEMA_VERSION = 2;

/**
 * Strategy interface for different storage backends
 */
export interface StorageStrategy {
  save(gameId: string, data: SerializedGame, schemaVersion: number): Promise<boolean>;
  load(gameId: string): Promise<SerializedGame | null>;
  delete(gameId: string): Promise<boolean>;
  clear(): Promise<boolean>;
  getStorageSize(): Promise<number>;
  listGames(): Promise<Array<{ id: string; size: number; lastModified: number }>>;
  exportData(gameId: string): Promise<ExportedGameData | null>;
  importData(gameId: string, data: ExportedGameData): Promise<boolean>;
}

/**
 * Exported game data with metadata
 */
export interface ExportedGameData {
  gameId: string;
  schemaVersion: number;
  data: SerializedGame;
  exportedAt: number;
}

/**
 * Game metadata for listing
 */
export interface GameMetadata {
  id: string;
  lastModified: number;
  size: number;
  schemaVersion: number;
  storageType: 'localStorage' | 'IndexedDB';
}

/**
 * Operation result
 */
export interface PersistenceResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Migration result
 */
export interface MigrationResult {
  success: boolean;
  data?: SerializedGame & { _schemaVersion: number };
  error?: string;
}

/**
 * Cross-tab update event
 */
export interface CrossTabUpdateEvent {
  gameId: string;
  action: 'save' | 'delete' | 'clear';
  timestamp: number;
  instanceId: string;
  data?: any;
}

/**
 * Strategy selection criteria
 */
export interface StrategySelection {
  strategy: 'localStorage' | 'IndexedDB';
  reason: string;
}

/**
 * Storage quota information
 */
export interface StorageQuotaInfo {
  used: number;
  quota: number;
  available: number;
  percentage: number;
}

/**
 * Error types
 */
export enum PersistenceErrorType {
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  CORRUPTED_DATA = 'CORRUPTED_DATA',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  MIGRATION_FAILED = 'MIGRATION_FAILED',
  UNKNOWN = 'UNKNOWN'
}

/**
 * Persistence error
 */
export class PersistenceError extends Error {
  constructor(
    public type: PersistenceErrorType,
    message: string,
    public originalError?: Error
  ) {
    super(message);
    this.name = 'PersistenceError';
  }
}
