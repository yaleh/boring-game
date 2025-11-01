/**
 * IndexedDBStrategy - Storage strategy using IndexedDB
 * Suitable for larger game saves (> 5MB)
 */

import type { SerializedGame } from '../../engine/core/GameEngine';
import type { ExportedGameData } from '../types';

const DB_NAME = 'BoringGameDB';
const DB_VERSION = 1;
const STORE_NAME = 'games';

/**
 * Promise wrapper for IndexedDB operations
 */
class IndexedDBPromise {
  private request: IDBRequest;

  constructor(request: IDBRequest) {
    this.request = request;
  }

  promise(): Promise<any> {
    return new Promise((resolve, reject) => {
      this.request.onsuccess = () => resolve(this.request.result);
      this.request.onerror = () => reject(this.request.error);
    });
  }
}

/**
 * Open IndexedDB database
 */
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create games object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('lastModified', 'lastModified', { unique: false });
      }
    };
  });
}

/**
 * IndexedDBStrategy
 */
export class IndexedDBStrategy {
  private db: IDBDatabase | null = null;

  /**
   * Ensure database is open
   */
  private async ensureDB(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }

    this.db = await openDatabase();
    return this.db;
  }

  /**
   * Save game data to IndexedDB
   */
  async save(gameId: string, data: SerializedGame, schemaVersion: number): Promise<boolean> {
    try {
      const db = await this.ensureDB();

      // Add metadata
      const dataToSave = {
        id: gameId,
        ...data,
        _schemaVersion: schemaVersion,
        lastModified: Date.now()
      };

      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.put(dataToSave);

      await new IndexedDBPromise(request).promise();

      return true;
    } catch (error) {
      // Handle quota exceeded
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please free up some space.');
      }

      console.error('Failed to save game to IndexedDB:', error);
      throw error;
    }
  }

  /**
   * Load game data from IndexedDB
   */
  async load(gameId: string): Promise<SerializedGame | null> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.get(gameId);
      const result = await new IndexedDBPromise(request).promise();

      if (!result) {
        return null;
      }

      // Remove metadata fields
      const { id, lastModified, ...gameData } = result;

      return gameData as SerializedGame;
    } catch (error) {
      console.error('Failed to load game from IndexedDB:', error);
      return null;
    }
  }

  /**
   * Delete game from IndexedDB
   */
  async delete(gameId: string): Promise<boolean> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.delete(gameId);
      await new IndexedDBPromise(request).promise();

      return true;
    } catch (error) {
      console.error('Failed to delete game from IndexedDB:', error);
      return false;
    }
  }

  /**
   * Clear all games from IndexedDB
   */
  async clear(): Promise<boolean> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.clear();
      await new IndexedDBPromise(request).promise();

      return true;
    } catch (error) {
      console.error('Failed to clear IndexedDB:', error);
      return false;
    }
  }

  /**
   * Get total storage size in bytes (approximate)
   */
  async getStorageSize(): Promise<number> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.getAll();
      const games = await new IndexedDBPromise(request).promise();

      // Estimate size by serializing data
      let totalSize = 0;
      for (const game of games) {
        totalSize += JSON.stringify(game).length * 2; // UTF-16 encoding
      }

      return totalSize;
    } catch (error) {
      console.error('Failed to calculate IndexedDB size:', error);
      return 0;
    }
  }

  /**
   * Export game data with metadata
   */
  async exportData(gameId: string): Promise<ExportedGameData | null> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.get(gameId);
      const gameData = await new IndexedDBPromise(request).promise();

      if (!gameData) {
        return null;
      }

      const { id, lastModified, ...data } = gameData;

      return {
        gameId,
        schemaVersion: data._schemaVersion || 1,
        data,
        exportedAt: Date.now()
      };
    } catch (error) {
      console.error('Failed to export game from IndexedDB:', error);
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
      console.error('Failed to import game to IndexedDB:', error);
      return false;
    }
  }

  /**
   * List all saved games
   */
  async listGames(): Promise<Array<{ id: string; size: number; lastModified: number }>> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.getAll();
      const games = await new IndexedDBPromise(request).promise();

      return games.map((game: any) => ({
        id: game.id,
        size: JSON.stringify(game).length * 2,
        lastModified: game.lastModified || Date.now()
      }));
    } catch (error) {
      console.error('Failed to list games from IndexedDB:', error);
      return [];
    }
  }

  /**
   * Check if IndexedDB is available
   */
  isAvailable(): boolean {
    try {
      return typeof window.indexedDB !== 'undefined';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<{ count: number; size: number; lastModified?: number }> {
    try {
      const db = await this.ensureDB();

      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);

      const request = store.getAll();
      const games = await new IndexedDBPromise(request).promise();

      const size = await this.getStorageSize();
      const lastModified = games.length > 0
        ? Math.max(...games.map((g: any) => g.lastModified || 0))
        : undefined;

      return {
        count: games.length,
        size,
        lastModified
      };
    } catch (error) {
      console.error('Failed to get IndexedDB stats:', error);
      return { count: 0, size: 0 };
    }
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  /**
   * Delete database entirely
   */
  static async deleteDatabase(): Promise<boolean> {
    return new Promise((resolve) => {
      if (!window.indexedDB) {
        resolve(false);
        return;
      }

      const request = indexedDB.deleteDatabase(DB_NAME);

      request.onsuccess = () => resolve(true);
      request.onerror = () => resolve(false);
    });
  }
}
