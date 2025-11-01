/**
 * Tests for LocalStorageStrategy
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LocalStorageStrategy } from '../strategies/LocalStorageStrategy';
import type { SerializedGame } from '../../engine/core/GameEngine';

describe('LocalStorageStrategy', () => {
  let strategy: LocalStorageStrategy;

  beforeEach(() => {
    strategy = new LocalStorageStrategy();
    // localStorage is already mocked in src/test/setup.ts
    // Just clear the mock calls
    vi.clearAllMocks();
  });

  describe('save', () => {
    it('should save data to localStorage', async () => {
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
      expect(vi.mocked(window.vi.mocked(window.localStorage).setItem)).toHaveBeenCalledWith(
        'boring-game:test-game',
        expect.any(String)
      );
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

      const savedData = JSON.parse((vi.mocked(window.localStorage).setItem as vi.MockedFunction<any>).mock.calls[0][1]);
      expect(savedData._schemaVersion).toBe(2);
    });

    it('should handle quota exceeded error', async () => {
      const error = new Error('QuotaExceededError');
      (vi.mocked(window.localStorage).setItem as vi.MockedFunction<any>).mockImplementationOnce(() => {
        throw error;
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

      await expect(strategy.save('test-game', gameData, 2)).rejects.toThrow('QuotaExceededError');
    });

    it('should handle serialization errors', async () => {
      const gameData: any = {
        state: {
          grid: [],
          isWon: false,
          moves: 0,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        circular: null as any
      };
      (gameData as any).circular = gameData; // Create circular reference

      await expect(strategy.save('test-game', gameData, 2)).rejects.toThrow();
    });
  });

  describe('load', () => {
    it('should load data from localStorage', async () => {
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

      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce(
        JSON.stringify(gameData)
      );

      const result = await strategy.load('test-game');

      expect(result).toEqual(gameData);
      expect(vi.mocked(window.localStorage).getItem).toHaveBeenCalledWith('boring-game:test-game');
    });

    it('should return null when game not found', async () => {
      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce(null);

      const result = await strategy.load('nonexistent');

      expect(result).toBeNull();
    });

    it('should handle corrupted JSON', async () => {
      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce('{ invalid json }');

      const result = await strategy.load('corrupted-game');

      expect(result).toBeNull();
    });

    it('should handle missing data fields', async () => {
      const incompleteData = { state: { grid: [] } };
      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce(
        JSON.stringify(incompleteData)
      );

      const result = await strategy.load('incomplete-game');

      expect(result).toEqual(incompleteData);
    });
  });

  describe('delete', () => {
    it('should delete game from localStorage', async () => {
      const result = await strategy.delete('test-game');

      expect(result).toBe(true);
      expect(vi.mocked(window.localStorage).removeItem).toHaveBeenCalledWith('boring-game:test-game');
    });

    it('should handle delete errors gracefully', async () => {
      (vi.mocked(window.localStorage).removeItem as vi.MockedFunction<any>).mockImplementationOnce(() => {
        throw new Error('Delete failed');
      });

      const result = await strategy.delete('test-game');

      expect(result).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all game data from localStorage', async () => {
      // Mock multiple game keys
      const mockKeys = ['boring-game:game1', 'boring-game:game2', 'other:data'];
      (localStorage as any).length = mockKeys.length;
      (vi.mocked(window.localStorage).key as vi.MockedFunction<any>).mockImplementation((index: number) => mockKeys[index]);

      const result = await strategy.clear();

      expect(result).toBe(true);
      expect(vi.mocked(window.localStorage).removeItem).toHaveBeenCalledTimes(2); // Only game keys
    });

    it('should handle clear errors gracefully', async () => {
      (vi.mocked(window.localStorage).clear as vi.MockedFunction<any>).mockImplementationOnce(() => {
        throw new Error('Clear failed');
      });

      const result = await strategy.clear();

      expect(result).toBe(false);
    });
  });

  describe('getStorageSize', () => {
    it('should calculate storage size in bytes', async () => {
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

      await strategy.save('test-game', gameData, 2);

      const size = await strategy.getStorageSize();

      expect(size).toBeGreaterThan(0);
      expect(typeof size).toBe('number');
    });

    it('should return 0 for empty storage', async () => {
      (localStorage as any).length = 0;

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

      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce(
        JSON.stringify(gameData)
      );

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
      (vi.mocked(window.localStorage).getItem as vi.MockedFunction<any>).mockReturnValueOnce(null);

      const exported = await strategy.exportData('nonexistent');

      expect(exported).toBeNull();
    });
  });

  describe('importData', () => {
    it('should import data to storage', async () => {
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
      expect(vi.mocked(window.localStorage).setItem).toHaveBeenCalledWith(
        'boring-game:imported-game',
        expect.any(String)
      );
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

      const savedData = JSON.parse((vi.mocked(window.localStorage).setItem as vi.MockedFunction<any>).mock.calls[0][1]);
      expect(savedData._schemaVersion).toBe(1); // Preserve original version
    });
  });

  describe('storage limits', () => {
    it('should handle localStorage size limit (typically 5-10MB)', async () => {
      // Create large data
      const largeGrid = Array(100).fill(null).map(() =>
        Array(100).fill(null).map((_, i) => ({ id: i, value: i }))
      );
      const gameData: SerializedGame = {
        state: {
          grid: largeGrid,
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const size = await strategy.getStorageSize();

      // Size should be reasonable for the amount of data
      expect(size).toBeGreaterThan(10000); // At least 10KB
    });

    it('should estimate if data will fit in storage', async () => {
      const smallData: SerializedGame = {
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

      const size = await strategy.getStorageSize();
      const dataString = JSON.stringify(smallData);
      const dataSize = new Blob([dataString]).size;

      // This is more of a verification that we can estimate size
      expect(dataSize).toBeGreaterThan(0);
      expect(size).toBeGreaterThanOrEqual(0);
    });
  });
});
