/**
 * SchemaVersionManager - Handles schema versioning and migration
 * Manages data format evolution across game versions
 */

import type { SerializedGame } from '../engine/core/GameEngine';
import type { MigrationResult } from './types';

export const SCHEMA_VERSION = 2;

/**
 * Migration function type
 */
type MigrationFn = (data: any) => any;

/**
 * SchemaVersionManager
 * Manages schema versioning, migration, and validation
 */
export class SchemaVersionManager {
  private migrations: Map<string, MigrationFn> = new Map();
  private currentVersion: number = SCHEMA_VERSION;

  constructor() {
    this.initializeMigrations();
  }

  /**
   * Initialize migration functions
   */
  private initializeMigrations(): void {
    // Migration from implicit v1 (no version field) to v2
    this.migrations.set('1->2', (data: any) => {
      if (!data) {
        throw new Error('Invalid data: null or undefined');
      }

      // Check for circular references
      this.checkCircularReference(data);

      // If already has version, ensure it's the right format
      const migrated = { ...data };

      // Add version field
      migrated._schemaVersion = 2;

      // Ensure state exists and is valid
      if (!migrated.state) {
        migrated.state = {
          grid: [],
          isWon: false,
          moves: 0,
          status: 'playing',
          timestamp: Date.now()
        };
      }

      // Add timestamp if missing
      if (!migrated.state.timestamp) {
        migrated.state.timestamp = Date.now();
      }

      // Normalize status
      if (migrated.state.status === 'active') {
        migrated.state.status = 'playing';
      } else if (!['playing', 'won', 'lost', 'paused'].includes(migrated.state.status)) {
        migrated.state.status = 'playing';
      }

      // Normalize grid structure
      if (!Array.isArray(migrated.state.grid)) {
        migrated.state.grid = [];
      }

      // Ensure history is array
      if (!Array.isArray(migrated.history)) {
        migrated.history = [];
      } else {
        // Migrate history format from v1
        migrated.history = migrated.history.map(this.migrateMoveHistory);
      }

      // Ensure board exists
      if (!migrated.board) {
        migrated.board = {};
      }

      // Add migration metadata
      migrated._migratedAt = Date.now();
      migrated._migrationHistory = [
        ...(migrated._migrationHistory || []),
        { from: 1, to: 2, at: Date.now() }
      ];

      return migrated;
    });
  }

  /**
   * Migrate move history from v1 to v2
   * v1: { fromRow, fromCol, toRow, toCol, moveType }
   * v2: { from, to, type }
   */
  private migrateMoveHistory(move: any): any {
    if (!move) return move;

    // If already in v2 format, return as is
    if (move.from && move.to && move.type) {
      return move;
    }

    // Migrate from v1 format
    return {
      from: { row: move.fromRow || 0, col: move.fromCol || 0 },
      to: { row: move.toRow || 0, col: move.toCol || 0 },
      type: move.moveType || 'custom',
      timestamp: move.timestamp || Date.now()
    };
  }

  /**
   * Check for circular references in data
   */
  private checkCircularReference(obj: any, seen: WeakSet<object> = new WeakSet()): void {
    if (!obj || typeof obj !== 'object') return;

    if (seen.has(obj)) {
      throw new Error('Circular reference detected in data');
    }

    seen.add(obj);

    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        this.checkCircularReference(obj[key], seen);
      }
    }
  }

  /**
   * Get current schema version
   */
  getCurrentVersion(): number {
    return this.currentVersion;
  }

  /**
   * Extract schema version from data
   */
  getSchemaVersion(data: any): number {
    if (!data) return 1;
    return data._schemaVersion || 1;
  }

  /**
   * Migrate data from one version to another
   */
  migrate(data: any, fromVersion: number, toVersion: number): MigrationResult {
    try {
      if (!data) {
        return {
          success: false,
          error: 'Invalid data: null or undefined'
        };
      }

      if (fromVersion === toVersion) {
        return {
          success: true,
          data: { ...data, _schemaVersion: fromVersion }
        };
      }

      if (fromVersion > toVersion) {
        return {
          success: false,
          error: 'Cannot migrate to older version'
        };
      }

      let migratedData = { ...data };
      let currentVersion = fromVersion;

      // Migrate step by step
      for (let targetVersion = fromVersion + 1; targetVersion <= toVersion; targetVersion++) {
        const migrationKey = `${currentVersion}->${targetVersion}`;
        const migrationFn = this.migrations.get(migrationKey);

        if (!migrationFn) {
          return {
            success: false,
            error: `No migration path from version ${currentVersion} to ${targetVersion}`
          };
        }

        migratedData = migrationFn(migratedData);
        currentVersion = targetVersion;
      }

      return {
        success: true,
        data: migratedData as SerializedGame & { _schemaVersion: number }
      };
    } catch (error) {
      return {
        success: false,
        error: `Migration failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Migrate through multiple versions
   */
  migrateMultipleSteps(data: any, fromVersion: number, toVersion: number): MigrationResult {
    return this.migrate(data, fromVersion, toVersion);
  }

  /**
   * Batch migrate multiple games
   */
  batchMigrate(
    games: Array<{ id: string; data: any }>,
    targetVersion: number
  ): Array<{ id: string; success: boolean; data?: any; error?: string }> {
    return games.map(game => {
      const version = this.getSchemaVersion(game.data);
      const result = this.migrate(game.data, version, targetVersion);

      return {
        id: game.id,
        success: result.success,
        data: result.data,
        error: result.error
      };
    });
  }

  /**
   * Validate game data structure
   */
  validateData(data: any): boolean {
    try {
      if (!data) return false;

      // Check state
      if (!data.state) return false;
      if (!Array.isArray(data.state.grid)) return false;
      if (typeof data.state.moves !== 'number') return false;
      if (typeof data.state.isWon !== 'boolean') return false;
      if (!['playing', 'won', 'lost', 'paused'].includes(data.state.status)) return false;
      if (typeof data.state.timestamp !== 'number') return false;

      // Check history
      if (!Array.isArray(data.history)) return false;

      // Check board
      if (!data.board || typeof data.board !== 'object') return false;

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if data can be rolled back
   */
  canRollback(data: any): boolean {
    return !!(data && data._migrationHistory && data._migrationHistory.length > 0);
  }

  /**
   * Rollback to previous version
   */
  rollback(data: any): MigrationResult {
    try {
      if (!this.canRollback(data)) {
        return {
          success: false,
          error: 'Cannot rollback: no migration history'
        };
      }

      // Get the last migration
      const lastMigration = data._migrationHistory[data._migrationHistory.length - 1];
      const targetVersion = lastMigration.from;

      // Remove migration metadata
      const { _migrationHistory, _migratedAt, ...rollbackData } = data;

      // Note: True rollback would require storing original data
      // For now, we just update the version
      const result = {
        ...rollbackData,
        _schemaVersion: targetVersion
      };

      return {
        success: true,
        data: result as SerializedGame & { _schemaVersion: number }
      };
    } catch (error) {
      return {
        success: false,
        error: `Rollback failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }

  /**
   * Add a new migration path
   */
  addMigration(fromVersion: number, toVersion: number, migrationFn: MigrationFn): void {
    const key = `${fromVersion}->${toVersion}`;
    this.migrations.set(key, migrationFn);
  }

  /**
   * Get migration history for data
   */
  getMigrationHistory(data: any): Array<{ from: number; to: number; at: number }> {
    return data._migrationHistory || [];
  }

  /**
   * Create a deep copy of data
   */
  private deepCopy<T>(obj: T): T {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime()) as any;
    if (obj instanceof Array) return obj.map(item => this.deepCopy(item)) as any;
    if (typeof obj === 'object') {
      const copy: any = {};
      Object.keys(obj).forEach(key => {
        copy[key] = this.deepCopy((obj as any)[key]);
      });
      return copy;
    }
    return obj;
  }
}
