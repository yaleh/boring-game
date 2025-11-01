/**
 * PersistenceManager - Main facade for persistence operations
 * Coordinates storage strategies, schema migration, and cross-tab sync
 */

import type { SerializedGame } from '../engine/core/GameEngine';
import type { StorageStrategy, PersistenceResult, GameMetadata, ExportedGameData } from './types';
import type { SchemaVersionManager } from './SchemaVersionManager';
import type { CrossTabSync } from './CrossTabSync';
import { LocalStorageStrategy } from './strategies/LocalStorageStrategy';
import { IndexedDBStrategy } from './strategies/IndexedDBStrategy';
import { SchemaVersionManager } from './SchemaVersionManager';
import { CrossTabSync } from './CrossTabSync';
import { STORAGE_THRESHOLD, CURRENT_SCHEMA_VERSION } from './types';

export interface PersistenceManagerConfig {
  localStorageStrategy?: StorageStrategy;
  indexedDBStrategy?: StorageStrategy;
  schemaManager?: SchemaVersionManager;
  crossTabSync?: CrossTabSync;
}

/**
 * PersistenceManager
 */
export class PersistenceManager {
  private localStorage: StorageStrategy;
  private indexedDB: StorageStrategy;
  private schemaManager: SchemaVersionManager;
  private crossTabSync: CrossTabSync;
  private initialized: boolean = false;

  constructor(config: PersistenceManagerConfig = {}) {
    this.localStorage = config.localStorageStrategy || new LocalStorageStrategy();
    this.indexedDB = config.indexedDBStrategy || new IndexedDBStrategy();
    this.schemaManager = config.schemaManager || new SchemaVersionManager();
    this.crossTabSync = config.crossTabSync || new CrossTabSync('boring-game-persistence');

    this.initialize();
  }

  /**
   * Initialize persistence manager
   */
  private initialize(): void {
    // Initialize cross-tab synchronization
    this.crossTabSync.initialize?.();

    this.initialized = true;
  }

  /**
   * Select appropriate storage strategy
   */
  private selectStrategy(
    gameId: string,
    data: SerializedGame,
    currentSize?: number
  ): { strategy: StorageStrategy; reason: string } {
    // If size is known, use it
    if (currentSize !== undefined) {
      if (currentSize > STORAGE_THRESHOLD) {
        return {
          strategy: this.indexedDB,
          reason: `Data size (${currentSize} bytes) exceeds threshold (${STORAGE_THRESHOLD} bytes)`
        };
      }
      return {
        strategy: this.localStorage,
        reason: `Data size (${currentSize} bytes) within threshold`
      };
    }

    // Estimate size based on data
    const estimatedSize = JSON.stringify(data).length * 2;

    if (estimatedSize > STORAGE_THRESHOLD) {
      return {
        strategy: this.indexedDB,
        reason: `Estimated size (${estimatedSize} bytes) exceeds threshold`
      };
    }

    return {
      strategy: this.localStorage,
      reason: `Estimated size (${estimatedSize} bytes) within threshold`
    };
  }

  /**
   * Save game with automatic strategy selection
   */
  async saveGame(gameId: string, data: SerializedGame): Promise<PersistenceResult> {
    try {
      if (!this.initialized) {
        return { success: false, error: 'Persistence manager not initialized' };
      }

      // Check if game exists and get its size
      const existingGame = await this.localStorage.load(gameId);
      let currentSize: number | undefined;

      if (existingGame) {
        currentSize = JSON.stringify(existingGame).length * 2;
      }

      // Select strategy
      const { strategy, reason } = this.selectStrategy(gameId, data, currentSize);

      // Get schema version
      const schemaVersion = this.schemaManager.getCurrentVersion();

      // Save using selected strategy
      const success = await strategy.save(gameId, data, schemaVersion);

      if (!success) {
        return { success: false, error: 'Failed to save game' };
      }

      // Broadcast to other tabs
      this.crossTabSync.broadcastUpdate(gameId, 'save');

      return {
        success: true,
        data: { strategy: reason }
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      if (errorMessage.includes('quota') || errorMessage.includes('quota')) {
        // Try fallback to IndexedDB if localStorage fails
        try {
          const schemaVersion = this.schemaManager.getCurrentVersion();
          await this.indexedDB.save(gameId, data, schemaVersion);
          this.crossTabSync.broadcastUpdate(gameId, 'save');
          return {
            success: true,
            data: { strategy: 'Fallback to IndexedDB due to quota' }
          };
        } catch (fallbackError) {
          return {
            success: false,
            error: `Storage quota exceeded: ${errorMessage}`
          };
        }
      }

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Load game with automatic strategy selection
   */
  async loadGame(gameId: string): Promise<PersistenceResult<SerializedGame>> {
    try {
      if (!this.initialized) {
        return { success: false, error: 'Persistence manager not initialized' };
      }

      // Try localStorage first
      let data = await this.localStorage.load(gameId);

      // If not found in localStorage, try IndexedDB
      if (!data) {
        data = await this.indexedDB.load(gameId);
      }

      if (!data) {
        return {
          success: false,
          error: 'Game not found'
        };
      }

      // Check schema version and migrate if needed
      const schemaVersion = this.schemaManager.getSchemaVersion(data);
      const currentVersion = this.schemaManager.getCurrentVersion();

      if (schemaVersion < currentVersion) {
        const migrationResult = this.schemaManager.migrate(data, schemaVersion, currentVersion);

        if (!migrationResult.success) {
          return {
            success: false,
            error: `Data migration failed: ${migrationResult.error}`
          };
        }

        data = migrationResult.data!;

        // Save migrated data
        await this.saveGame(gameId, data);
      }

      // Validate data
      if (!this.schemaManager.validateData(data)) {
        return {
          success: false,
          error: 'Game data is corrupted'
        };
      }

      return {
        success: true,
        data
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to load game: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Delete game
   */
  async deleteGame(gameId: string): Promise<PersistenceResult> {
    try {
      if (!this.initialized) {
        return { success: false, error: 'Persistence manager not initialized' };
      }

      // Try both strategies
      await this.localStorage.delete(gameId);
      await this.indexedDB.delete(gameId);

      // Broadcast to other tabs
      this.crossTabSync.broadcastUpdate(gameId, 'delete');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: `Failed to delete game: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Clear all saved games
   */
  async clearAll(): Promise<PersistenceResult> {
    try {
      if (!this.initialized) {
        return { success: false, error: 'Persistence manager not initialized' };
      }

      await this.localStorage.clear();
      await this.indexedDB.clear();

      // Broadcast to other tabs
      this.crossTabSync.broadcastUpdate('all', 'clear');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: `Failed to clear all games: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * List all saved games
   */
  async listGames(): Promise<GameMetadata[]> {
    try {
      const localGames = await this.localStorage.listGames();
      const indexedDBGames = await this.indexedDB.listGames();

      const allGames: GameMetadata[] = [];

      // Add localStorage games
      localGames.forEach(game => {
        allGames.push({
          id: game.id,
          lastModified: game.lastModified,
          size: game.size,
          schemaVersion: 1, // Assume v1 for localStorage
          storageType: 'localStorage'
        });
      });

      // Add IndexedDB games
      indexedDBGames.forEach(game => {
        // Avoid duplicates
        const exists = allGames.find(g => g.id === game.id);
        if (!exists) {
          allGames.push({
            id: game.id,
            lastModified: game.lastModified,
            size: game.size,
            schemaVersion: 2, // Assume v2 for IndexedDB
            storageType: 'IndexedDB'
          });
        }
      });

      return allGames;
    } catch (error) {
      console.error('Failed to list games:', error);
      return [];
    }
  }

  /**
   * Export game for backup
   */
  async exportGame(gameId: string): Promise<PersistenceResult<ExportedGameData>> {
    try {
      // Try IndexedDB first (likely to have larger games)
      let exported = await this.indexedDB.exportData(gameId);

      // If not found, try localStorage
      if (!exported) {
        exported = await this.localStorage.exportData(gameId);
      }

      if (!exported) {
        return {
          success: false,
          error: 'Game not found'
        };
      }

      return {
        success: true,
        data: exported
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to export game: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Import game from backup
   */
  async importGame(gameId: string, data: ExportedGameData): Promise<PersistenceResult> {
    try {
      if (!this.initialized) {
        return { success: false, error: 'Persistence manager not initialized' };
      }

      // Migrate if necessary
      const currentVersion = this.schemaManager.getCurrentVersion();
      if (data.schemaVersion < currentVersion) {
        const migrationResult = this.schemaManager.migrate(data.data, data.schemaVersion, currentVersion);

        if (!migrationResult.success) {
          return {
            success: false,
            error: `Migration failed: ${migrationResult.error}`
          };
        }

        data = {
          ...data,
          data: migrationResult.data!,
          schemaVersion: currentVersion
        };
      }

      // Save using appropriate strategy
      const dataSize = JSON.stringify(data.data).length * 2;
      const strategy = dataSize > STORAGE_THRESHOLD ? this.indexedDB : this.localStorage;

      const success = await strategy.importData(gameId, data);

      if (!success) {
        return { success: false, error: 'Failed to import game' };
      }

      // Broadcast to other tabs
      this.crossTabSync.broadcastUpdate(gameId, 'save');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: `Failed to import game: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Get storage statistics
   */
  async getStorageStats(): Promise<{
    localStorage: { used: number; quota: number };
    indexedDB: { used: number; estimated: number };
  }> {
    try {
      const localSize = await this.localStorage.getStorageSize();
      const localQuota = 5 * 1024 * 1024; // 5MB

      const indexedDBSize = await this.indexedDB.getStorageSize();

      return {
        localStorage: {
          used: localSize,
          quota: localQuota
        },
        indexedDB: {
          used: indexedDBSize,
          estimated: indexedDBSize
        }
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {
        localStorage: { used: 0, quota: 0 },
        indexedDB: { used: 0, estimated: 0 }
      };
    }
  }

  /**
   * Register cross-tab update handler
   */
  onCrossTabUpdate(handler: (gameId: string, action: string, data?: any) => void): void {
    this.crossTabSync.onUpdate(handler);
  }

  /**
   * Get schema manager for advanced operations
   */
  getSchemaManager(): SchemaVersionManager {
    return this.schemaManager;
  }

  /**
   * Get cross-tab sync for advanced operations
   */
  getCrossTabSync(): CrossTabSync {
    return this.crossTabSync;
  }

  /**
   * Cleanup resources
   */
  cleanup(): void {
    this.crossTabSync.cleanup();
    this.initialized = false;
  }
}
