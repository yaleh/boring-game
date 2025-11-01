/**
 * Tests for PersistenceManager
 * Tests the main facade for persistence operations
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PersistenceManager } from '../PersistenceManager';
import { LocalStorageStrategy } from '../strategies/LocalStorageStrategy';
import { IndexedDBStrategy } from '../strategies/IndexedDBStrategy';
import { SchemaVersionManager } from '../SchemaVersionManager';
import { CrossTabSync } from '../CrossTabSync';
import type { GameState } from '../../engine/types';
import type { SerializedGame } from '../../engine/core/GameEngine';

describe('PersistenceManager', () => {
  let persistenceManager: PersistenceManager;
  let mockLocalStorage: any;
  let mockIndexedDB: any;
  let mockSchemaManager: any;
  let mockSync: any;

  beforeEach(() => {
    // Mock strategies
    mockLocalStorage = {
      save: vi.fn().mockResolvedValue(true),
      load: vi.fn().mockResolvedValue({ data: 'test' }),
      delete: vi.fn().mockResolvedValue(true),
      clear: vi.fn().mockResolvedValue(true),
      getStorageSize: vi.fn().mockResolvedValue(1024),
      listGames: vi.fn().mockResolvedValue([{ id: 'game1', size: 1024, lastModified: Date.now() }]),
      exportData: vi.fn().mockResolvedValue({ exported: true }),
      importData: vi.fn().mockResolvedValue(true)
    };

    mockIndexedDB = {
      save: vi.fn().mockResolvedValue(true),
      load: vi.fn().mockResolvedValue({ data: 'test' }),
      delete: vi.fn().mockResolvedValue(true),
      clear: vi.fn().mockResolvedValue(true),
      getStorageSize: vi.fn().mockResolvedValue(1024 * 1024),
      listGames: vi.fn().mockResolvedValue([{ id: 'game2', size: 1024 * 1024, lastModified: Date.now() }]),
      exportData: vi.fn().mockResolvedValue({ exported: true }),
      importData: vi.fn().mockResolvedValue(true)
    };

    mockSchemaManager = {
      migrate: vi.fn().mockImplementation((data, from, to) => ({
        success: true,
        data: { ...data, _schemaVersion: to }
      })),
      getCurrentVersion: vi.fn().mockReturnValue(2),
      getSchemaVersion: vi.fn().mockImplementation((data) => data?._schemaVersion || 2),
      validateData: vi.fn().mockReturnValue(true)
    };

    mockSync = {
      initialize: vi.fn(),
      broadcastUpdate: vi.fn(),
      onUpdate: vi.fn(),
      cleanup: vi.fn()
    };

    // Create instance with mocked dependencies
    persistenceManager = new PersistenceManager({
      localStorageStrategy: mockLocalStorage,
      indexedDBStrategy: mockIndexedDB,
      schemaManager: mockSchemaManager,
      crossTabSync: mockSync
    });
  });

  describe('initialization', () => {
    it('should initialize with all dependencies', () => {
      expect(persistenceManager).toBeDefined();
      expect(persistenceManager).toHaveProperty('saveGame');
      expect(persistenceManager).toHaveProperty('loadGame');
      expect(persistenceManager).toHaveProperty('deleteGame');
    });

    it('should initialize cross-tab sync', () => {
      expect(mockSync.initialize).toHaveBeenCalled();
    });
  });

  describe('saveGame', () => {
    it('should save game using appropriate strategy based on size', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      await persistenceManager.saveGame('test-game', gameData);

      // Should use IndexedDB for larger data
      expect(mockIndexedDB.save).toHaveBeenCalledWith('test-game', gameData, 2);
    });

    it('should use localStorage for small data', async () => {
      // Create small game data
      const smallData: SerializedGame = {
        state: {
          grid: [],
          isWon: false,
          moves: 0,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      await persistenceManager.saveGame('small-game', smallData);

      // Should use localStorage for small data
      expect(mockLocalStorage.save).toHaveBeenCalledWith('small-game', smallData, 2);
    });

    it('should migrate data if schema version is outdated', async () => {
      const gameData: any = {
        state: { grid: [], isWon: false, moves: 0, status: 'playing', timestamp: Date.now() },
        history: [],
        board: {},
        _schemaVersion: 1
      };

      mockLocalStorage.load.mockResolvedValueOnce(gameData);

      const result = await persistenceManager.loadGame('test-game');

      expect(mockSchemaManager.migrate).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    it('should handle storage quota exceeded', async () => {
      const quotaError = new Error('QuotaExceededError');
      mockIndexedDB.save.mockRejectedValueOnce(quotaError);

      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const result = await persistenceManager.saveGame('test-game', gameData);

      expect(result.success).toBe(false);
      expect(result.error).toContain('quota');
    });

    it('should broadcast update to other tabs', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      await persistenceManager.saveGame('test-game', gameData);

      expect(mockSync.broadcastUpdate).toHaveBeenCalledWith('test-game', 'save');
    });
  });

  describe('loadGame', () => {
    it('should load game from storage', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      mockLocalStorage.load.mockResolvedValueOnce(gameData);

      const result = await persistenceManager.loadGame('test-game');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(gameData);
    });

    it('should return error when game not found', async () => {
      mockLocalStorage.load.mockResolvedValueOnce(null);

      const result = await persistenceManager.loadGame('nonexistent');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should handle corrupted data gracefully', async () => {
      const corruptedData = { invalid: 'data' };

      const result = await persistenceManager.loadGame('corrupted-game');

      expect(result.success).toBe(false);
      expect(result.error).toContain('corrupted');
    });

    it('should try IndexedDB when localStorage fails', async () => {
      mockLocalStorage.load.mockRejectedValueOnce(new Error('Not found'));
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };
      mockIndexedDB.load.mockResolvedValueOnce(gameData);

      const result = await persistenceManager.loadGame('test-game');

      expect(mockIndexedDB.load).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });
  });

  describe('deleteGame', () => {
    it('should delete game from storage', async () => {
      mockLocalStorage.load.mockResolvedValueOnce({
        state: { grid: [], isWon: false, moves: 0, status: 'playing', timestamp: Date.now() },
        history: [],
        board: {}
      });

      const result = await persistenceManager.deleteGame('test-game');

      expect(result.success).toBe(true);
      expect(mockLocalStorage.delete).toHaveBeenCalledWith('test-game');
    });

    it('should broadcast deletion to other tabs', async () => {
      mockLocalStorage.load.mockResolvedValueOnce({
        state: { grid: [], isWon: false, moves: 0, status: 'playing', timestamp: Date.now() },
        history: [],
        board: {}
      });

      await persistenceManager.deleteGame('test-game');

      expect(mockSync.broadcastUpdate).toHaveBeenCalledWith('test-game', 'delete');
    });
  });

  describe('export/import', () => {
    it('should export game data', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      mockLocalStorage.load.mockResolvedValueOnce(gameData);

      const exported = await persistenceManager.exportGame('test-game');

      expect(exported).toBeDefined();
      expect(exported.data).toEqual(gameData);
      expect(exported.schemaVersion).toBe(2);
      expect(exported.exportedAt).toBeDefined();
    });

    it('should import game data', async () => {
      const exportData = {
        gameId: 'test-game',
        schemaVersion: 2,
        data: {
          state: {
            grid: [[{ id: 1, value: 1 }]],
            isWon: false,
            moves: 1,
            status: 'playing',
            timestamp: Date.now()
          },
          history: [],
          board: {}
        },
        exportedAt: Date.now()
      };

      const result = await persistenceManager.importGame('imported-game', exportData);

      expect(result.success).toBe(true);
      expect(mockLocalStorage.save).toHaveBeenCalled();
    });

    it('should handle import with schema mismatch', async () => {
      const exportData = {
        gameId: 'test-game',
        schemaVersion: 1, // Old version
        data: { old: 'data' },
        exportedAt: Date.now()
      };

      mockSchemaManager.migrate.mockReturnValueOnce({
        migrated: true,
        data: { new: 'data' }
      });

      const result = await persistenceManager.importGame('imported-game', exportData);

      expect(mockSchemaManager.migrate).toHaveBeenCalled();
      expect(result.success).toBe(true);
    });
  });

  describe('cross-tab synchronization', () => {
    it('should handle cross-tab updates', async () => {
      const handler = vi.fn();
      persistenceManager.onCrossTabUpdate(handler);

      // Simulate cross-tab update
      mockSync.onUpdate.mock.calls[0][0]('test-game', 'save');

      expect(handler).toHaveBeenCalledWith('test-game', 'save');
    });
  });

  describe('listGames', () => {
    it('should list all saved games', async () => {
      mockLocalStorage.getStorageSize.mockResolvedValue(1024);
      mockIndexedDB.getStorageSize.mockResolvedValue(1024 * 1024);

      const games = await persistenceManager.listGames();

      expect(games).toHaveLength(2);
      expect(games[0]).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          size: expect.any(Number),
          lastModified: expect.any(Number),
          storageType: expect.any(String)
        })
      );
    });
  });

  describe('clearAll', () => {
    it('should clear all saved games', async () => {
      const result = await persistenceManager.clearAll();

      expect(result.success).toBe(true);
      expect(mockLocalStorage.clear).toHaveBeenCalled();
      expect(mockIndexedDB.clear).toHaveBeenCalled();
    });

    it('should broadcast clear to other tabs', async () => {
      await persistenceManager.clearAll();

      expect(mockSync.broadcastUpdate).toHaveBeenCalledWith('all', 'clear');
    });
  });
});
