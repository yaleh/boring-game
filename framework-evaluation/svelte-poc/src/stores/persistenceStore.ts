/**
 * Persistence Store - localStorage Implementation
 *
 * Provides:
 * - Automatic state persistence with debouncing
 * - Manual save/load operations
 * - Data integrity verification via checksums
 * - Error handling and recovery
 * - Multi-tab synchronization
 */

import { writable, get } from 'svelte/store';
import type {
  GameState,
  PersistedState,
  PersistenceOptions,
  RecoveryResult,
  PersistenceError
} from './types';
import { PersistenceErrorType } from './types';

const STORAGE_PREFIX = 'puzzle-game';
const CURRENT_VERSION = '1.0.0';

// ============================================================
// Utility Functions
// ============================================================

function generateStorageKey(persistenceId: string): string {
  return `${STORAGE_PREFIX}-${persistenceId}`;
}

async function calculateChecksum(state: GameState): Promise<string> {
  // Create canonical JSON (sorted keys)
  const canonical = JSON.stringify(state, Object.keys(state).sort());
  const encoder = new TextEncoder();
  const data = encoder.encode(canonical);

  try {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (error) {
    // Fallback to simple hash if SubtleCrypto not available
    let hash = 0;
    for (let i = 0; i < canonical.length; i++) {
      const char = canonical.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
  }
}

// ============================================================
// Persistence Manager
// ============================================================

export class PersistenceManager {
  private key: string;
  private autoSave: boolean;
  private saveInterval: number;
  private includeHistory: boolean;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private subscribers: Set<(state: GameState) => void> = new Set();

  constructor(
    private gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void },
    private options: PersistenceOptions = {}
  ) {
    this.key = generateStorageKey(gameStore.get().metadata.persistenceId);
    this.autoSave = options.autoSave ?? true;
    this.saveInterval = options.saveInterval ?? 500;
    this.includeHistory = options.includeHistory ?? false;

    // Subscribe to state changes for auto-save
    if (this.autoSave) {
      gameStore.subscribe(state => {
        if (state.metadata.isDirty) {
          this.scheduleSave();
        }
      });
    }
  }

  /**
   * Save current state to localStorage
   */
  async save(): Promise<void> {
    const state = this.gameStore.get();

    try {
      const persistedState: PersistedState = {
        version: CURRENT_VERSION,
        timestamp: Date.now(),
        gameId: state.progress.gameId,
        data: this.includeHistory ? state : this.serializeState(state),
        checksum: await calculateChecksum(state)
      };

      const serialized = JSON.stringify(persistedState);
      localStorage.setItem(this.key, serialized);

      // Update metadata to mark as saved
      state.metadata = {
        ...state.metadata,
        lastSaved: Date.now(),
        isDirty: false,
        checksum: persistedState.checksum
      };

    } catch (error) {
      console.error('Failed to save game state:', error);
      throw this.handleSaveError(error as Error);
    }
  }

  /**
   * Load state from localStorage
   */
  async load(): Promise<GameState | null> {
    try {
      const stored = localStorage.getItem(this.key);
      if (!stored) {
        return null;
      }

      const parsed: PersistedState = JSON.parse(stored);

      // Verify version
      if (parsed.version !== CURRENT_VERSION) {
        console.warn('Version mismatch:', parsed.version, 'vs', CURRENT_VERSION);
        // TODO: Implement migration logic
        return null;
      }

      // Verify checksum
      if (parsed.checksum) {
        const calculatedChecksum = await calculateChecksum(parsed.data);
        if (calculatedChecksum !== parsed.checksum) {
          console.error('Checksum mismatch - data may be corrupted');
          throw new PersistenceError(PersistenceErrorType.CORRUPTED_DATA);
        }
      }

      // Restore history if not included
      let restoredState = parsed.data;
      if (!this.includeHistory) {
        restoredState = {
          ...restoredState,
          history: {
            past: [],
            present: restoredState,
            future: [],
            maxHistory: 100
          }
        };
      }

      // Mark as clean (not dirty)
      restoredState.metadata = {
        ...restoredState.metadata,
        isDirty: false
      };

      return restoredState;

    } catch (error) {
      console.error('Failed to load game state:', error);
      throw this.handleLoadError(error as Error);
    }
  }

  /**
   * Auto-save current state (debounced)
   */
  private scheduleSave(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }

    this.saveTimer = setTimeout(() => {
      this.save().catch(error => {
        console.error('Auto-save failed:', error);
      });
    }, this.saveInterval);
  }

  /**
   * Export game to JSON string
   */
  async exportGame(): Promise<string> {
    const state = this.gameStore.get();
    const exportData = {
      version: CURRENT_VERSION,
      exportedAt: Date.now(),
      state
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import game from JSON string
   */
  async importGame(jsonString: string): Promise<GameState | null> {
    try {
      const imported = JSON.parse(jsonString);

      if (imported.version !== CURRENT_VERSION) {
        console.warn('Version mismatch during import:', imported.version);
      }

      const state = imported.state;
      if (!state) {
        throw new Error('Invalid game data');
      }

      // Validate state structure
      if (!state.board || !state.tiles || !state.player || !state.progress) {
        throw new Error('Incomplete game state');
      }

      // Mark as dirty to trigger save
      state.metadata.isDirty = true;

      return state;

    } catch (error) {
      console.error('Failed to import game:', error);
      return null;
    }
  }

  /**
   * Clear saved game data
   */
  clear(): void {
    localStorage.removeItem(this.key);
  }

  /**
   * Get storage size in bytes
   */
  getStorageSize(): number {
    const data = localStorage.getItem(this.key);
    return data ? new Blob([data]).size : 0;
  }

  /**
   * Check if data exists in storage
   */
  hasSavedGame(): boolean {
    return localStorage.getItem(this.key) !== null;
  }

  /**
   * Handle save errors
   */
  private handleSaveError(error: Error): PersistenceError {
    if (error.name === 'QuotaExceededError' || error.message.includes('quota')) {
      return new PersistenceError(PersistenceErrorType.QUOTA_EXCEEDED, error);
    }

    return new PersistenceError(PersistenceErrorType.SAVE_FAILED, error);
  }

  /**
   * Handle load errors
   */
  private handleLoadError(error: Error): PersistenceError {
    if (error instanceof PersistenceError) {
      return error;
    }

    return new PersistenceError(PersistenceErrorType.LOAD_FAILED, error);
  }

  /**
   * Serialize state for persistence (exclude volatile data)
   */
  private serializeState(state: GameState): Omit<GameState, 'history'> {
    const { history, ...serializableState } = state;
    return serializableState;
  }

  /**
   * Enable/disable auto-save
   */
  setAutoSave(enabled: boolean): void {
    this.autoSave = enabled;
  }

  /**
   * Subscribe to save events
   */
  onSave(callback: (state: GameState) => void): () => void {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  /**
   * Get list of available saved games
   */
  getSavedGames(): Array<{
    gameId: string;
    timestamp: number;
    size: number;
  }> {
    const games: Array<{
      gameId: string;
      timestamp: number;
      size: number;
    }> = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        try {
          const data = localStorage.getItem(key);
          if (data) {
            const parsed: PersistedState = JSON.parse(data);
            games.push({
              gameId: parsed.gameId,
              timestamp: parsed.timestamp,
              size: new Blob([data]).size
            });
          }
        } catch (error) {
          // Skip invalid entries
        }
      }
    }

    return games.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Delete a saved game by gameId
   */
  deleteSavedGame(gameId: string): boolean {
    const key = generateStorageKey(gameId);
    if (localStorage.getItem(key)) {
      localStorage.removeItem(key);
      return true;
    }
    return false;
  }

  /**
   * Verify checksum of stored data
   */
  async verifyChecksum(gameId?: string): Promise<boolean> {
    const key = gameId ? generateStorageKey(gameId) : this.key;
    const stored = localStorage.getItem(key);

    if (!stored) {
      return false;
    }

    try {
      const parsed: PersistedState = JSON.parse(stored);
      if (!parsed.checksum) {
        return false;
      }

      const calculated = await calculateChecksum(parsed.data);
      return calculated === parsed.checksum;
    } catch (error) {
      return false;
    }
  }

  /**
   * Force immediate save (bypass debouncing)
   */
  async forceSave(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.save();
  }
}

// ============================================================
// Persistence Store Factory
// ============================================================

export function createPersistenceStore(
  gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void },
  options: PersistenceOptions = {}
): PersistenceManager {
  return new PersistenceManager(gameStore, options);
}

// ============================================================
// Reactive Persistence Store
// ============================================================

export const persistenceStore = writable<PersistenceManager | null>(null);

export function initializePersistence(
  gameStore: { get: () => GameState; subscribe: (fn: (state: GameState) => void) => () => void },
  options: PersistenceOptions = {}
): PersistenceManager {
  const manager = new PersistenceManager(gameStore, options);
  persistenceStore.set(manager);
  return manager;
}

// ============================================================
// Multi-tab Synchronization
// ============================================================

export class MultiTabSync {
  private channel: BroadcastChannel;
  private listeners: Set<(data: any) => void> = new Set();

  constructor(private gameStore: { get: () => GameState }) {
    this.channel = new BroadcastChannel('puzzle-game-sync');

    this.channel.onmessage = (event) => {
      if (event.data.type === 'STATE_UPDATE') {
        this.listeners.forEach(listener => listener(event.data));
      }
    };
  }

  /**
   * Broadcast state update to other tabs
   */
  broadcastUpdate(state: GameState): void {
    this.channel.postMessage({
      type: 'STATE_UPDATE',
      state: {
        gameId: state.progress.gameId,
        lastModified: state.board.lastModified,
        isDirty: state.metadata.isDirty
      },
      timestamp: Date.now()
    });
  }

  /**
   * Listen for updates from other tabs
   */
  onUpdate(callback: (data: any) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Close the sync channel
   */
  close(): void {
    this.channel.close();
  }
}
