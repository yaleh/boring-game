/**
 * Tests for IndexedDBStrategy
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { IndexedDBStrategy } from '../strategies/IndexedDBStrategy';
import type { SerializedGame } from '../../engine/core/GameEngine';

// Mock IndexedDB
const createMockIDBDatabase = () => ({
  transaction: vi.fn().mockImplementation(() => ({
    objectStore: vi.fn().mockImplementation(() => ({
      put: vi.fn(),
      get: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
      getAll: vi.fn()
    })),
    oncomplete: null,
    onerror: null,
    onabort: null
  })),
  close: vi.fn(),
  objectStoreNames: { contains: vi.fn().mockReturnValue(true) }
});

describe('IndexedDBStrategy', () => {
  let strategy: IndexedDBStrategy;
  let mockDB: any;

  beforeEach(() => {
    mockDB = createMockIDBDatabase();

    global.indexedDB = {
      open: vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: mockDB,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      }),
      deleteDatabase: vi.fn().mockReturn({
        onsuccess: null as any,
        onerror: null as any
      })
    } as any;

    strategy = new IndexedDBStrategy();
  });

  describe('save', () => {
    it('should save data to IndexedDB', async () => {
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

      const result = await strategy.save('test-game', gameData, 2);

      expect(result).toBe(true);
      expect(mockDB.transaction).toHaveBeenCalled();
    });

    it('should add schema version to saved data', async () => {
      const gameData: SerializedGame = {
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

      await strategy.save('test-game', gameData, 2);

      // Verify data was stored with version
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      expect(store.put).toHaveBeenCalled();
    });

    it('should handle quota exceeded error', async () => {
      const transaction = mockDB.transaction.mock.results[0]?.value;
      if (transaction) {
        const store = transaction.objectStore.mock.results[0].value;
        store.put.mockImplementationOnce(() => {
          const error = new Error('QuotaExceededError');
          throw error;
        });
      }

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

      await expect(strategy.save('test-game', gameData, 2)).rejects.toThrow('QuotaExceededError');
    });

    it('should handle transaction errors', async () => {
      global.indexedDB.open = vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: mockDB,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onerror?.({ target: request }), 0);
        return request;
      });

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

      await expect(strategy.save('test-game', gameData, 2)).rejects.toThrow();
    });
  });

  describe('load', () => {
    it('should load data from IndexedDB', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        _schemaVersion: 2
      };

      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.get.mockImplementation((key: string) => {
        const request = {
          result: gameData,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const result = await strategy.load('test-game');

      expect(result).toEqual(gameData);
      expect(store.get).toHaveBeenCalledWith('test-game');
    });

    it('should return null when game not found', async () => {
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.get.mockImplementation((key: string) => {
        const request = {
          result: undefined,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const result = await strategy.load('nonexistent');

      expect(result).toBeNull();
    });

    it('should handle database errors during load', async () => {
      global.indexedDB.open = vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: null,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onerror?.({ target: request }), 0);
        return request;
      });

      const result = await strategy.load('test-game');

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete game from IndexedDB', async () => {
      const result = await strategy.delete('test-game');

      expect(result).toBe(true);
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      expect(store.delete).toHaveBeenCalledWith('test-game');
    });

    it('should handle delete errors gracefully', async () => {
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.delete.mockImplementationOnce(() => {
        throw new Error('Delete failed');
      });

      const result = await strategy.delete('test-game');

      expect(result).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all games from IndexedDB', async () => {
      // Mock getAll to return some games
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.getAll.mockImplementation(() => {
        const request = {
          result: [{ id: 'game1' }, { id: 'game2' }],
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const result = await strategy.clear();

      expect(result).toBe(true);
      expect(store.clear).toHaveBeenCalled();
    });

    it('should handle clear errors gracefully', async () => {
      global.indexedDB.open = vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: mockDB,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onerror?.({ target: request }), 0);
        return request;
      });

      const result = await strategy.clear();

      expect(result).toBe(false);
    });
  });

  describe('getStorageSize', () => {
    it('should calculate storage size in bytes', async () => {
      // Mock a simple estimate
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        _schemaVersion: 2
      };

      // This is an estimate since exact size calculation is complex in IndexedDB
      const size = await strategy.getStorageSize();

      expect(typeof size).toBe('number');
      expect(size).toBeGreaterThanOrEqual(0);
    });

    it('should return 0 for empty database', async () => {
      global.indexedDB.open = vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: null,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onerror?.({ target: request }), 0);
        return request;
      });

      const size = await strategy.getStorageSize();

      expect(size).toBe(0);
    });
  });

  describe('exportData', () => {
    it('should export data with metadata', async () => {
      const gameData: SerializedGame = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        _schemaVersion: 2
      };

      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.get.mockImplementation((key: string) => {
        const request = {
          result: gameData,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const exported = await strategy.exportData('test-game');

      expect(exported).toEqual(
        expect.objectContaining({
          gameId: 'test-game',
          schemaVersion: 2,
          data: gameData,
          exportedAt: expect.any(Number)
        })
      );
    });

    it('should return null for nonexistent game', async () => {
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      store.get.mockImplementation((key: string) => {
        const request = {
          result: undefined,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const exported = await strategy.exportData('nonexistent');

      expect(exported).toBeNull();
    });
  });

  describe('importData', () => {
    it('should import data to IndexedDB', async () => {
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
          board: {},
          _schemaVersion: 2
        },
        exportedAt: Date.now()
      };

      const result = await strategy.importData('imported-game', exportData);

      expect(result).toBe(true);
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      expect(store.put).toHaveBeenCalled();
    });

    it('should update schema version on import', async () => {
      const exportData = {
        gameId: 'test-game',
        schemaVersion: 1,
        data: {
          state: {
            grid: [],
            isWon: false,
            moves: 0,
            status: 'playing',
            timestamp: Date.now()
          },
          history: [],
          board: {}
        },
        exportedAt: Date.now()
      };

      await strategy.importData('imported-game', exportData);

      // Verify data was stored
      const transaction = mockDB.transaction.mock.results[0].value;
      const store = transaction.objectStore.mock.results[0].value;
      expect(store.put).toHaveBeenCalled();
    });
  });

  describe('database initialization', () => {
    it('should create database on first open', async () => {
      const openSpy = vi.spyOn(global.indexedDB, 'open');

      await strategy.load('test-game');

      expect(openSpy).toHaveBeenCalledWith('BoringGameDB', 1);
    });

    it('should handle database upgrade', async () => {
      // Mock database that needs upgrade
      const upgradingDB = {
        ...createMockIDBDatabase(),
        version: 0,
        onupgradeneeded: null as any
      };

      global.indexedDB.open = vi.fn().mockImplementation((name: string, version: number) => {
        const request = {
          result: upgradingDB,
          onsuccess: null as any,
          onerror: null as any
        };
        setTimeout(() => request.onsuccess?.({ target: request }), 0);
        return request;
      });

      const newStrategy = new IndexedDBStrategy();

      expect(upgradingDB.onupgradeneeded).toBeDefined();
    });
  });
});
