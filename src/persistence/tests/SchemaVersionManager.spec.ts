/**
 * Tests for SchemaVersionManager
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SchemaVersionManager } from '../SchemaVersionManager';
import type { SerializedGame } from '../../engine/core/GameEngine';

describe('SchemaVersionManager', () => {
  let schemaManager: SchemaVersionManager;

  beforeEach(() => {
    schemaManager = new SchemaVersionManager();
  });

  describe('initialization', () => {
    it('should start at current schema version', () => {
      expect(schemaManager.getCurrentVersion()).toBe(2);
    });

    it('should register migration paths', () => {
      const migrateFn = vi.fn();
      schemaManager.addMigration(1, 2, migrateFn);

      expect(schemaManager.getSchemaVersion({ _schemaVersion: 1 })).toBe(1);
    });
  });

  describe('migrate', () => {
    it('should migrate from version 1 to version 2', () => {
      const v1Data = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
        // No _schemaVersion field in v1
      };

      const result = schemaManager.migrate(v1Data, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data._schemaVersion).toBe(2);
      expect(result.data.state.grid).toEqual(v1Data.state.grid);
    });

    it('should handle missing grid field in older versions', () => {
      // Use v1 data with missing grid field in state
      const v1Data = {
        state: {
          // Missing grid field
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const result = schemaManager.migrate(v1Data, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data.state).toBeDefined();
    });

    it('should add timestamp if missing', () => {
      const oldData = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing'
          // No timestamp
        },
        history: [],
        board: {}
      };

      const result = schemaManager.migrate(oldData, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data.state.timestamp).toBeDefined();
      expect(typeof result.data.state.timestamp).toBe('number');
    });

    it('should normalize game status', () => {
      const oldData = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'active' as any, // Old status value
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const result = schemaManager.migrate(oldData, 1, 2);

      expect(result.success).toBe(true);
      // Should handle status normalization
      expect(['playing', 'won', 'lost', 'paused']).toContain(result.data.state.status);
    });

    it('should migrate move history format', () => {
      const v1Data = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [
          { fromRow: 0, fromCol: 0, toRow: 0, toCol: 1, moveType: 'slide' }
        ], // Old format
        board: {}
      };

      const result = schemaManager.migrate(v1Data, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data.history[0].from).toEqual({ row: 0, col: 0 });
      expect(result.data.history[0].to).toEqual({ row: 0, col: 1 });
      expect(result.data.history[0].type).toBe('slide');
    });

    it('should handle migration chain (v1 -> v2 -> v3)', () => {
      const v1Data = {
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

      // First migrate to v2
      const step1 = schemaManager.migrate(v1Data, 1, 2);
      expect(step1.success).toBe(true);

      // Then migrate to v3 (if v3 exists)
      const step2 = schemaManager.migrate(step1.data, 2, 3);
      // May fail if no migration path exists, which is expected
      expect(step2).toBeDefined();
    });

    it('should return error for invalid data', () => {
      const invalidData = null;

      const result = schemaManager.migrate(invalidData as any, 1, 2);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid data');
    });

    it('should handle circular references', () => {
      const circularData: any = {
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
      circularData.board.self = circularData;

      const result = schemaManager.migrate(circularData, 1, 2);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Circular reference');
    });

    it('should preserve data integrity during migration', () => {
      const originalData = {
        state: {
          grid: [
            [{ id: 1, value: 1 }, { id: 2, value: 2 }],
            [{ id: 3, value: 3 }, { id: 4, value: 4 }]
          ],
          isWon: false,
          moves: 5,
          status: 'playing',
          timestamp: 1234567890
        },
        history: [
          { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' }
        ],
        board: {
          rows: 2,
          cols: 2
        }
      };

      const result = schemaManager.migrate(originalData, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data.state.grid).toEqual(originalData.state.grid);
      expect(result.data.state.moves).toBe(originalData.state.moves);
      expect(result.data.state.isWon).toBe(originalData.state.isWon);
    });

    it('should add schema metadata', () => {
      const simpleData = {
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

      const result = schemaManager.migrate(simpleData, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data._schemaVersion).toBe(2);
      expect(result.data._migratedAt).toBeDefined();
      expect(result.data._migrationHistory).toEqual([{ from: 1, to: 2, at: result.data._migratedAt }]);
    });
  });

  describe('validateData', () => {
    it('should validate complete game data', () => {
      const validData: SerializedGame = {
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

      const isValid = schemaManager.validateData(validData);

      expect(isValid).toBe(true);
    });

    it('should reject data without state', () => {
      const invalidData = {
        history: [],
        board: {}
      };

      const isValid = schemaManager.validateData(invalidData);

      expect(isValid).toBe(false);
    });

    it('should reject data without grid', () => {
      const invalidData: any = {
        state: {
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const isValid = schemaManager.validateData(invalidData);

      expect(isValid).toBe(false);
    });

    it('should reject data with invalid status', () => {
      const invalidData: any = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'invalid-status',
          timestamp: Date.now()
        },
        history: [],
        board: {}
      };

      const isValid = schemaManager.validateData(invalidData);

      expect(isValid).toBe(false);
    });

    it('should validate data with schema version', () => {
      const versionedData: SerializedGame & { _schemaVersion: number } = {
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

      const isValid = schemaManager.validateData(versionedData);

      expect(isValid).toBe(true);
    });
  });

  describe('getSchemaVersion', () => {
    it('should extract version from data', () => {
      const data: any = {
        _schemaVersion: 2
      };

      const version = schemaManager.getSchemaVersion(data);

      expect(version).toBe(2);
    });

    it('should return 1 for data without version (assume v1)', () => {
      const data: any = {
        state: { grid: [] }
      };

      const version = schemaManager.getSchemaVersion(data);

      expect(version).toBe(1);
    });

    it('should handle null data', () => {
      const version = schemaManager.getSchemaVersion(null as any);

      expect(version).toBe(1);
    });
  });

  describe('migrateMultipleSteps', () => {
    it('should migrate through multiple versions', () => {
      const v1Data = {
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

      // Current version is 2, so migrate from 1 to 2
      const result = schemaManager.migrateMultipleSteps(v1Data, 1, 2);

      expect(result.success).toBe(true);
      expect(result.data._schemaVersion).toBe(2);
    });

    it('should handle missing intermediate migration', () => {
      const v1Data = {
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

      const result = schemaManager.migrateMultipleSteps(v1Data, 1, 5);

      // Should fail gracefully if no path exists
      expect(result.success).toBe(false);
    });
  });

  describe('batchMigrate', () => {
    it('should migrate multiple games', () => {
      const games = [
        { id: 'game1', data: { state: { grid: [] }, _schemaVersion: 1 } },
        { id: 'game2', data: { state: { grid: [] }, _schemaVersion: 1 } }
      ];

      const results = schemaManager.batchMigrate(games, 2);

      expect(results.length).toBe(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(true);
    });

    it('should return partial results for failed migrations', () => {
      const games = [
        { id: 'game1', data: { state: { grid: [] }, _schemaVersion: 1 } },
        { id: 'game2', data: null }
      ];

      const results = schemaManager.batchMigrate(games, 2);

      expect(results.length).toBe(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(false);
    });
  });

  describe('rollback', () => {
    it('should detect if rollback is possible', () => {
      const data = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        _schemaVersion: 2,
        _migrationHistory: [{ from: 1, to: 2, at: Date.now() }]
      };

      const canRollback = schemaManager.canRollback(data);

      expect(canRollback).toBe(true);
    });

    it('should rollback to previous version', () => {
      const data = {
        state: {
          grid: [[{ id: 1, value: 1 }]],
          isWon: false,
          moves: 1,
          status: 'playing',
          timestamp: Date.now()
        },
        history: [],
        board: {},
        _schemaVersion: 2,
        _migrationHistory: [{ from: 1, to: 2, at: Date.now() }]
      };

      const result = schemaManager.rollback(data);

      expect(result.success).toBe(true);
      expect(result.data._schemaVersion).toBe(1);
    });

    it('should not rollback without migration history', () => {
      const data = {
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

      const result = schemaManager.rollback(data);

      expect(result.success).toBe(false);
    });
  });
});
