/**
 * LocalStorageStrategy - Storage strategy using browser's localStorage
 * Suitable for small game saves (< 5MB)
 */

import type { SerializedGame } from '../../engine/core/GameEngine';
import type { ExportedGameData } from '../types';

const STORAGE_PREFIX = 'boring-game:';

/**
 * LocalStorageStrategy
 */
export class LocalStorageStrategy {
  /**
   * Save game data to localStorage
   */
  async save(gameId: string, data: SerializedGame, schemaVersion: number): Promise<boolean> {
    try {
      // Add schema version to data
      const dataToSave = {
        ...data,
        _schemaVersion: schemaVersion
      };

      // Serialize data
      const serialized = JSON.stringify(dataToSave);
      const key = STORAGE_PREFIX + gameId;

      // Save to localStorage
      localStorage.setItem(key, serialized);

      return true;
    } catch (error) {
      // Handle quota exceeded
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please free up some space.');
      }

      // Handle serialization errors (circular references, etc.)
      if (error instanceof TypeError) {
        throw new Error('Failed to serialize game data. Data may contain circular references.');
      }

      throw error;
    }
  }

  /**
   * Load game data from localStorage
   */
  async load(gameId: string): Promise<SerializedGame | null> {
    try {
      const key = STORAGE_PREFIX + gameId;
      const stored = localStorage.getItem(key);

      if (!stored) {
        return null;
      }

      // Parse JSON
      let data: SerializedGame;
      try {
        data = JSON.parse(stored);
      } catch (error) {
        // Corrupted data
        console.warn(`Corrupted data detected for game: ${gameId}`);
        return null;
      }

      // Validate basic structure
      if (!data || typeof data !== 'object') {
        return null;
      }

      return data;
    } catch (error) {
      console.error('Failed to load game from localStorage:', error);
      return null;
    }
  }

  /**
   * Delete game from localStorage
   */
  async delete(gameId: string): Promise<boolean> {
    try {
      const key = STORAGE_PREFIX + gameId;
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Failed to delete game from localStorage:', error);
      return false;
    }
  }

  /**
   * Clear all games from localStorage
   */
  async clear(): Promise<boolean> {
    try {
      const keys: string[] = [];

      // Collect all game keys
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keys.push(key);
        }
      }

      // Remove all game keys
      keys.forEach(key => localStorage.removeItem(key));

      return true;
    } catch (error) {
      console.error('Failed to clear localStorage:', error);
      return false;
    }
  }

  /**
   * Get total storage size in bytes
   */
  async getStorageSize(): Promise<number> {
    try {
      let totalSize = 0;

      // Calculate size of all game data
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          const value = localStorage.getItem(key);
          if (value) {
            totalSize += key.length + value.length;
          }
        }
      }

      // Rough estimate of bytes (localStorage uses UTF-16, so multiply by 2)
      return totalSize * 2;
    } catch (error) {
      console.error('Failed to calculate localStorage size:', error);
      return 0;
    }
  }

  /**
   * Export game data with metadata
   */
  async exportData(gameId: string): Promise<ExportedGameData | null> {
    try {
      const data = await this.load(gameId);
      if (!data) {
        return null;
      }

      const schemaVersion = data._schemaVersion || 1;

      return {
        gameId,
        schemaVersion,
        data,
        exportedAt: Date.now()
      };
    } catch (error) {
      console.error('Failed to export game from localStorage:', error);
      return null;
    }
  }

  /**
   * Import game data
   */
  async importData(gameId: string, exportData: ExportedGameData): Promise<boolean> {
    try {
      const data: SerializedGame = {
        ...exportData.data,
        _schemaVersion: exportData.schemaVersion
      };

      return await this.save(gameId, data, exportData.schemaVersion);
    } catch (error) {
      console.error('Failed to import game to localStorage:', error);
      return false;
    }
  }

  /**
   * List all saved games
   */
  async listGames(): Promise<Array<{ id: string; size: number; lastModified: number }>> {
    try {
      const games: Array<{ id: string; size: number; lastModified: number }> = [];

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          const value = localStorage.getItem(key);
          const gameId = key.substring(STORAGE_PREFIX.length);
          const size = key.length + (value ? value.length : 0);

          games.push({
            id: gameId,
            size,
            lastModified: Date.now() // localStorage doesn't track modification time
          });
        }
      }

      return games;
    } catch (error) {
      console.error('Failed to list games from localStorage:', error);
      return [];
    }
  }

  /**
   * Check if localStorage is available
   */
  isAvailable(): boolean {
    try {
      const testKey = '__localStorage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Estimate if data will fit in available storage
   */
  async estimateFit(data: SerializedGame): Promise<{ willFit: boolean; estimatedSize: number }> {
    try {
      const serialized = JSON.stringify(data);
      const estimatedSize = serialized.length * 2; // UTF-16 encoding

      // Get available space (rough estimate)
      const currentSize = await this.getStorageSize();

      // Estimate total size after adding new data
      const totalAfter = currentSize + estimatedSize;

      // Assume 5MB limit (typical for localStorage)
      const maxSize = 5 * 1024 * 1024;

      return {
        willFit: totalAfter < maxSize,
        estimatedSize
      };
    } catch (error) {
      return {
        willFit: false,
        estimatedSize: 0
      };
    }
  }

  /**
   * Get storage quota information
   */
  async getStorageQuota(): Promise<{ used: number; quota: number; percentage: number }> {
    const used = await this.getStorageSize();
    const quota = 5 * 1024 * 1024; // Typical localStorage limit
    const percentage = (used / quota) * 100;

    return { used, quota, percentage };
  }
}
