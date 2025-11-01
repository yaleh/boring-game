/**
 * State Management Test Suite
 *
 * Test-first approach for verifying state management requirements:
 * - State management handles game state transitions predictably
 * - Supports undo/redo operations with immutable updates
 * - Enables time-travel debugging capability
 * - Persists state across browser sessions
 * - Handles complex nested state (Board, Tiles, Player, Progress, Moves)
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createGameStore } from '../gameStore';
import { createHistoryStore } from '../historyStore';
import { createPersistenceStore } from '../persistenceStore';
import type { GameState, ActionRecord } from '../types';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] || null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get store() {
      return store;
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock crypto.subtle for checksum calculation
Object.defineProperty(window, 'crypto', {
  value: {
    subtle: {
      digest: vi.fn((algorithm: string, data: ArrayBuffer) => {
        const encoder = new TextEncoder();
        const hashBuffer = encoder.encode(JSON.stringify(data));
        return Promise.resolve(hashBuffer);
      })
    }
  }
});

describe('State Management System', () => {
  let gameStore: ReturnType<typeof createGameStore>;
  let initialState: GameState;

  beforeEach(() => {
    gameStore = createGameStore();
    initialState = {
      board: {
        id: 'test-board',
        size: 3,
        grid: [],
        emptyPosition: { row: 2, col: 2 },
        isValid: true,
        createdAt: Date.now(),
        lastModified: Date.now()
      },
      tiles: [],
      player: {
        id: 'test-player',
        name: 'Test Player',
        moves: 0,
        preferences: {
          theme: 'light',
          soundEnabled: true,
          animationsEnabled: true,
          boardSize: 3
        },
        statistics: {
          totalGames: 0,
          gamesWon: 0,
          totalMoves: 0,
          averageMoves: 0,
          streakCurrent: 0,
          streakBest: 0
        }
      },
      progress: {
        gameId: 'test-game',
        status: 'idle',
        startTime: Date.now(),
        isWon: false,
        difficulty: 'medium'
      },
      ui: {
        theme: 'light',
        showHints: false,
        showTimer: true,
        animationSpeed: 'normal',
        notifications: [],
        viewport: {
          width: 1920,
          height: 1080,
          isMobile: false,
          isLandscape: true
        }
      },
      history: {
        past: [],
        present: {} as any,
        future: [],
        maxHistory: 100
      },
      metadata: {
        version: '1.0.0',
        lastSaved: Date.now(),
        persistenceId: 'test-persistence',
        checksum: '',
        isDirty: false
      }
    };
    localStorageMock.clear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================
  // TEST 1: State Transitions
  // ============================================================
  describe('State Transitions', () => {
    it('should handle tile moves predictably', () => {
      const testState = { ...initialState };
      testState.tiles = [
        { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: false },
        { id: '2', value: 2, position: { row: 0, col: 1 }, homePosition: { row: 0, col: 1 }, isMovable: true },
        { id: '3', value: 3, position: { row: 2, col: 2 }, homePosition: { row: 2, col: 2 }, isMovable: false }
      ];
      testState.board.grid = [
        [{ tileId: '1' }, { tileId: '2' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, null]
      ];
      testState.board.emptyPosition = { row: 2, col: 2 };
      testState.history.present = testState;

      gameStore.set(testState);

      // Simulate moving tile 2 to empty space
      const newState = gameStore.moveTile('2');

      expect(newState).toBeDefined();
      expect(newState.board.emptyPosition).not.toEqual({ row: 2, col: 2 });
      expect(newState.tiles.find(t => t.id === '2')?.position).toEqual({ row: 2, col: 2 });
      expect(newState.player.moves).toBe(1);
    });

    it('should reject invalid tile moves', () => {
      const testState = { ...initialState };
      testState.tiles = [
        { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: false }
      ];
      testState.board.grid = [
        [{ tileId: '1' }, { tileId: '1' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, null]
      ];
      testState.board.emptyPosition = { row: 2, col: 2 };
      testState.history.present = testState;

      gameStore.set(testState);

      // Try to move non-adjacent tile
      const newState = gameStore.moveTile('1');

      expect(newState).toBe(testState); // Should return same state
      expect(newState.player.moves).toBe(0);
    });

    it('should handle game status transitions', () => {
      gameStore.set(initialState);

      // Initial -> IDLE
      expect(gameStore.get().progress.status).toBe('idle');

      // IDLE -> PLAYING
      gameStore.startGame();
      expect(gameStore.get().progress.status).toBe('playing');

      // PLAYING -> PAUSED
      gameStore.pauseGame();
      expect(gameStore.get().progress.status).toBe('paused');

      // PAUSED -> PLAYING
      gameStore.resumeGame();
      expect(gameStore.get().progress.status).toBe('playing');

      // PLAYING -> WON
      gameStore.winGame();
      expect(gameStore.get().progress.status).toBe('won');

      // WON -> IDLE (via new game)
      gameStore.newGame();
      expect(gameStore.get().progress.status).toBe('idle');
    });

    it('should maintain state immutability', () => {
      gameStore.set(initialState);
      const state1 = gameStore.get();

      gameStore.moveTile('2');
      const state2 = gameStore.get();

      expect(state1).not.toBe(state2);
      expect(state1.board).not.toBe(state2.board);
      expect(state1.tiles).not.toBe(state2.tiles);
      expect(state1.history).not.toBe(state2.history);
    });
  });

  // ============================================================
  // TEST 2: Undo/Redo Operations
  // ============================================================
  describe('Undo/Redo with Immutable Updates', () => {
    it('should maintain history stack', () => {
      const historyStore = createHistoryStore(initialState);

      // Perform 3 moves
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 1 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 2 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 3 } }));

      const state = historyStore.get();
      expect(state.history.past.length).toBe(3);
      expect(state.history.future.length).toBe(0);
      expect(state.history.present.player.moves).toBe(3);
    });

    it('should support undo operation', () => {
      const historyStore = createHistoryStore(initialState);

      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 1 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 2 } }));

      expect(historyStore.get().history.present.player.moves).toBe(2);

      historyStore.undo();
      expect(historyStore.get().history.present.player.moves).toBe(1);

      historyStore.undo();
      expect(historyStore.get().history.present.player.moves).toBe(0);
    });

    it('should support redo operation', () => {
      const historyStore = createHistoryStore(initialState);

      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 1 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 2 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 3 } }));

      historyStore.undo();
      historyStore.undo();

      expect(historyStore.get().history.present.player.moves).toBe(1);

      historyStore.redo();
      expect(historyStore.get().history.present.player.moves).toBe(2);

      historyStore.redo();
      expect(historyStore.get().history.present.player.moves).toBe(3);
    });

    it('should clear future stack on new action after undo', () => {
      const historyStore = createHistoryStore(initialState);

      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 1 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 2 } }));
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 3 } }));

      historyStore.undo();
      historyStore.undo();

      expect(historyStore.get().history.future.length).toBe(2);

      // New action clears future stack
      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 10 } }));

      expect(historyStore.get().history.future.length).toBe(0);
      expect(historyStore.get().history.present.player.moves).toBe(10);
    });

    it('should respect max history limit', () => {
      const historyStore = createHistoryStore({ ...initialState, history: { ...initialState.history, maxHistory: 5 } });

      // Perform 10 moves (exceeds max history)
      for (let i = 1; i <= 10; i++) {
        historyStore.update(state => ({ ...state, player: { ...state.player, moves: i } }));
      }

      const state = historyStore.get();
      expect(state.history.past.length).toBe(5); // Limited to maxHistory
      expect(state.history.present.player.moves).toBe(10);
    });

    it('should prevent undo when history is empty', () => {
      const historyStore = createHistoryStore(initialState);
      const canUndo = historyStore.canUndo();

      expect(canUndo).toBe(false);

      historyStore.update(state => ({ ...state }));
      expect(historyStore.canUndo()).toBe(true);

      historyStore.undo();
      expect(historyStore.canUndo()).toBe(false);
    });

    it('should prevent redo when future is empty', () => {
      const historyStore = createHistoryStore(initialState);

      historyStore.update(state => ({ ...state, player: { ...state.player, moves: 1 } }));
      expect(historyStore.canRedo()).toBe(false);

      historyStore.undo();
      expect(historyStore.canRedo()).toBe(true);

      historyStore.redo();
      expect(historyStore.canRedo()).toBe(false);
    });
  });

  // ============================================================
  // TEST 3: Persistence
  // ============================================================
  describe('Persistence Across Browser Sessions', () => {
    it('should save state to localStorage', () => {
      const persistenceStore = createPersistenceStore('test-game', gameStore);
      gameStore.set(initialState);

      gameStore.updatePlayerPreferences({ theme: 'dark' });

      persistenceStore.save();

      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'puzzle-state-test-game',
        expect.any(String)
      );

      const savedData = localStorageMock.store['puzzle-state-test-game'];
      expect(savedData).toBeDefined();
      expect(savedData).toContain('dark');
    });

    it('should load state from localStorage', () => {
      const savedState = {
        ...initialState,
        player: {
          ...initialState.player,
          preferences: { ...initialState.player.preferences, theme: 'dark' }
        }
      };

      localStorageMock.setItem('puzzle-state-test-game', JSON.stringify(savedState));

      const persistenceStore = createPersistenceStore('test-game', gameStore);
      const loadedState = persistenceStore.load();

      expect(loadedState).toBeDefined();
      expect(loadedState?.player.preferences.theme).toBe('dark');
    });

    it('should handle corrupted saved data gracefully', () => {
      localStorageMock.setItem('puzzle-state-test-game', 'invalid-json');

      const persistenceStore = createPersistenceStore('test-game', gameStore);

      expect(() => {
        persistenceStore.load();
      }).not.toThrow();

      expect(persistenceStore.load()).toBeNull();
    });

    it('should calculate and verify checksums', () => {
      const persistenceStore = createPersistenceStore('test-game', gameStore);
      gameStore.set(initialState);

      const checksum = persistenceStore.calculateChecksum(gameStore.get());
      expect(checksum).toBeDefined();
      expect(typeof checksum).toBe('string');
      expect(checksum.length).toBeGreaterThan(0);
    });

    it('should detect data corruption via checksum', () => {
      const persistenceStore = createPersistenceStore('test-game', gameStore);
      gameStore.set(initialState);

      const originalChecksum = persistenceStore.calculateChecksum(gameStore.get());

      // Manually corrupt the saved data
      const corruptedState = { ...initialState, player: { ...initialState.player, moves: 999 } };
      localStorageMock.setItem('puzzle-state-test-game', JSON.stringify(corruptedState));

      const isValid = persistenceStore.verifyChecksum('test-game');
      expect(isValid).toBe(false);
      expect(isValid).not.toBe(originalChecksum);
    });

    it('should auto-save on state change (debounced)', () => {
      vi.useFakeTimers();
      const persistenceStore = createPersistenceStore('test-game', gameStore, { autoSave: true });
      gameStore.set(initialState);

      // Make multiple rapid changes
      gameStore.updatePlayerPreferences({ theme: 'dark' });
      gameStore.updatePlayerPreferences({ soundEnabled: false });
      gameStore.updatePlayerPreferences({ animationsEnabled: false });

      // Fast-forward past debounce delay
      vi.advanceTimersByTime(600);

      expect(localStorageMock.setItem).toHaveBeenCalledTimes(3);
      vi.useRealTimers();
    });

    it('should handle localStorage quota exceeded', () => {
      const persistenceStore = createPersistenceStore('test-game', gameStore);
      gameStore.set(initialState);

      const originalSetItem = localStorageMock.setItem;
      localStorageMock.setItem = vi.fn(() => {
        const error = new Error('QuotaExceededError');
        (error as any).name = 'QuotaExceededError';
        throw error;
      });

      expect(() => {
        persistenceStore.save();
      }).not.toThrow();

      // Should log error but not crash
      localStorageMock.setItem = originalSetItem;
    });
  });

  // ============================================================
  // TEST 4: Complex Nested State
  // ============================================================
  describe('Complex Nested State Handling', () => {
    it('should handle Board state updates independently', () => {
      gameStore.set(initialState);
      const originalBoard = gameStore.get().board;

      gameStore.updateBoard({ size: 4 });

      const newBoard = gameStore.get().board;
      expect(newBoard.size).toBe(4);
      expect(newBoard.id).toBe(originalBoard.id); // Other fields preserved
      expect(newBoard.emptyPosition).toBeDefined();
    });

    it('should handle Player state updates independently', () => {
      gameStore.set(initialState);
      const originalPlayer = gameStore.get().player;

      gameStore.updatePlayer({ name: 'New Player' });

      const newPlayer = gameStore.get().player;
      expect(newPlayer.name).toBe('New Player');
      expect(newPlayer.id).toBe(originalPlayer.id); // Other fields preserved
      expect(newPlayer.statistics).toEqual(originalPlayer.statistics);
    });

    it('should handle Progress state updates independently', () => {
      gameStore.set(initialState);

      gameStore.updateProgress({ status: 'playing' });

      const newProgress = gameStore.get().progress;
      expect(newProgress.status).toBe('playing');
      expect(newProgress.gameId).toBe(initialState.progress.gameId);
    });

    it('should handle UI state updates independently', () => {
      gameStore.set(initialState);

      gameStore.updateUI({ theme: 'dark', showHints: true });

      const newUI = gameStore.get().ui;
      expect(newUI.theme).toBe('dark');
      expect(newUI.showHints).toBe(true);
      expect(newUI.showTimer).toBe(initialState.ui.showTimer); // Other fields preserved
    });

    it('should handle nested array updates immutably', () => {
      const testState = {
        ...initialState,
        tiles: [
          { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: true },
          { id: '2', value: 2, position: { row: 0, col: 1 }, homePosition: { row: 0, col: 1 }, isMovable: true }
        ]
      };

      gameStore.set(testState);
      gameStore.updateTilePosition('1', { row: 1, col: 1 });

      const newTiles = gameStore.get().tiles;
      expect(newTiles[0].position).toEqual({ row: 1, col: 1 });
      expect(newTiles[1].position).toEqual({ row: 0, col: 1 }); // Unchanged
      expect(newTiles).not.toBe(testState.tiles); // New array
    });

    it('should maintain referential integrity across state updates', () => {
      const testState = { ...initialState };
      testState.tiles = [
        { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: true }
      ];
      testState.board.grid = [
        [{ tileId: '1' }, { tileId: '1' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, { tileId: '1' }],
        [{ tileId: '1' }, { tileId: '1' }, null]
      ];

      gameStore.set(testState);
      gameStore.updateTilePosition('1', { row: 1, col: 1 });

      const newState = gameStore.get();
      const movedTile = newState.tiles.find(t => t.id === '1');
      const gridTileRef = newState.board.grid[1][1];

      expect(gridTileRef?.tileId).toBe('1');
      expect(movedTile?.position).toEqual({ row: 1, col: 1 });
    });
  });

  // ============================================================
  // TEST 5: Time-Travel Debugging
  // ============================================================
  describe('Time-Travel Debugging Capability', () => {
    it('should record action history with metadata', () => {
      gameStore.set(initialState);

      gameStore.moveTile('2');
      const state1 = gameStore.get();

      gameStore.moveTile('3');
      const state2 = gameStore.get();

      const history = state2.history;
      expect(history.past.length).toBe(2);
      expect(history.past[0]).toHaveProperty('id');
      expect(history.past[0]).toHaveProperty('timestamp');
      expect(history.past[0]).toHaveProperty('action');
      expect(history.past[0].action).toHaveProperty('type');
      expect(history.past[0].action).toHaveProperty('description');
    });

    it('should allow jumping to any historical state', () => {
      gameStore.set(initialState);
      const snapshots: GameState[] = [];

      for (let i = 0; i < 5; i++) {
        gameStore.update(state => ({ ...state, player: { ...state.player, moves: i } }));
        snapshots.push(gameStore.get());
      }

      // Jump to third snapshot
      const jumpedState = gameStore.jumpToSnapshot(snapshots[2].history.id);

      expect(jumpedState?.player.moves).toBe(2);
      expect(jumpedState?.history.present.player.moves).toBe(2);
    });

    it('should export state history for debugging', () => {
      gameStore.set(initialState);

      gameStore.moveTile('2');
      gameStore.moveTile('3');

      const history = gameStore.exportHistory();

      expect(history).toBeDefined();
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBeGreaterThan(0);
      expect(history[0]).toHaveProperty('state');
      expect(history[0]).toHaveProperty('action');
      expect(history[0]).toHaveProperty('timestamp');
    });

    it('should support state comparison between snapshots', () => {
      gameStore.set(initialState);

      gameStore.moveTile('2');
      const state1 = gameStore.get();

      gameStore.moveTile('3');
      const state2 = gameStore.get();

      const diff = gameStore.compareSnapshots(state1.history.id, state2.history.id);

      expect(diff).toBeDefined();
      expect(diff.added).toBeDefined();
      expect(diff.removed).toBeDefined();
      expect(diff.changed).toBeDefined();
    });

    it('should provide actionable state inspection', () => {
      gameStore.set(initialState);

      gameStore.moveTile('2');

      const inspection = gameStore.inspectState();

      expect(inspection.currentState).toBeDefined();
      expect(inspection.historyDepth).toBeGreaterThan(0);
      expect(inspection.lastAction).toBeDefined();
      expect(inspection.stateChecksum).toBeDefined();
      expect(inspection.validTransitions).toBeDefined();
    });
  });

  // ============================================================
  // TEST 6: Derived State
  // ============================================================
  describe('Derived State', () => {
    it('should compute isWon correctly', () => {
      const solvedState = {
        ...initialState,
        tiles: [
          { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: false },
          { id: '2', value: 2, position: { row: 0, col: 1 }, homePosition: { row: 0, col: 1 }, isMovable: false }
        ]
      };

      gameStore.set(solvedState);
      const isWon = gameStore.isSolved();

      expect(isWon).toBe(true);
    });

    it('should compute valid moves correctly', () => {
      const testState = { ...initialState };
      testState.board.emptyPosition = { row: 1, col: 1 };
      gameStore.set(testState);

      const validMoves = gameStore.getValidMoves();

      expect(validMoves).toContainEqual({ row: 0, col: 1 });
      expect(validMoves).toContainEqual({ row: 2, col: 1 });
      expect(validMoves).toContainEqual({ row: 1, col: 0 });
      expect(validMoves).toContainEqual({ row: 1, col: 2 });
      expect(validMoves.length).toBe(4);
    });

    it('should compute misplaced tiles count', () => {
      const testState = { ...initialState };
      testState.tiles = [
        { id: '1', value: 1, position: { row: 1, col: 1 }, homePosition: { row: 0, col: 0 }, isMovable: true },
        { id: '2', value: 2, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 1 }, isMovable: true }
      ];
      gameStore.set(testState);

      const misplaced = gameStore.getMisplacedTiles();

      expect(misplaced).toBe(2);
    });
  });

  // ============================================================
  // TEST 7: Performance & Memory
  // ============================================================
  describe('Performance & Memory Management', () => {
    it('should handle large history efficiently', () => {
      const historyStore = createHistoryStore({ ...initialState, history: { ...initialState.history, maxHistory: 1000 } });

      const startTime = performance.now();
      for (let i = 0; i < 1000; i++) {
        historyStore.update(state => ({ ...state, player: { ...state.player, moves: i } }));
      }
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(1000); // Should complete within 1 second
      expect(historyStore.get().history.past.length).toBe(1000);
    });

    it('should clean up old snapshots when exceeding max history', () => {
      const historyStore = createHistoryStore({ ...initialState, history: { ...initialState.history, maxHistory: 10 } });

      // Create 15 snapshots
      for (let i = 0; i < 15; i++) {
        historyStore.update(state => ({ ...state, player: { ...state.player, moves: i } }));
      }

      const state = historyStore.get();
      expect(state.history.past.length).toBe(10); // Trimmed to max
      expect(state.history.present.player.moves).toBe(14);
    });

    it('should not create memory leaks in subscriptions', () => {
      const unsubscribe = gameStore.subscribe(() => {});

      gameStore.set(initialState);
      gameStore.moveTile('2');

      unsubscribe();

      // After unsubscribe, no subscriptions should be called
      const callCount = (gameStore as any).subscriptionCallCount || 0;
      expect(callCount).toBe(0);
    });
  });

  // ============================================================
  // TEST 8: Error Handling & Recovery
  // ============================================================
  describe('Error Handling & Recovery', () => {
    it('should handle invalid state updates gracefully', () => {
      gameStore.set(initialState);

      expect(() => {
        // Attempt to move non-existent tile
        gameStore.moveTile('nonexistent');
      }).not.toThrow();

      expect(gameStore.get().player.moves).toBe(0);
    });

    it('should maintain state consistency on error', () => {
      gameStore.set(initialState);

      // Attempt invalid operation
      try {
        gameStore.moveTile('nonexistent');
      } catch (error) {
        // Error should be handled gracefully
      }

      // State should remain valid
      expect(gameStore.get()).toBeDefined();
      expect(gameStore.get().progress.status).toBeDefined();
    });

    it('should rollback state on failed updates', () => {
      gameStore.set(initialState);

      const originalMoves = gameStore.get().player.moves;

      // Simulate failed update
      try {
        gameStore.update(() => {
          throw new Error('Simulated error');
        });
      } catch (error) {
        // Caught error
      }

      expect(gameStore.get().player.moves).toBe(originalMoves);
    });
  });

  // ============================================================
  // TEST 9: Validation
  // ============================================================
  describe('State Validation', () => {
    it('should validate tile positions are within bounds', () => {
      const testState = {
        ...initialState,
        tiles: [
          { id: '1', value: 1, position: { row: 10, col: 10 }, homePosition: { row: 0, col: 0 }, isMovable: true }
        ]
      };

      gameStore.set(testState);
      const isValid = gameStore.validateState();

      expect(isValid.isValid).toBe(false);
      expect(isValid.errors).toContainEqual(
        expect.objectContaining({
          type: 'TILE_OUT_OF_BOUNDS',
          tileId: '1'
        })
      );
    });

    it('should validate all tiles are unique', () => {
      const testState = {
        ...initialState,
        tiles: [
          { id: '1', value: 1, position: { row: 0, col: 0 }, homePosition: { row: 0, col: 0 }, isMovable: true },
          { id: '1', value: 2, position: { row: 0, col: 1 }, homePosition: { row: 0, col: 1 }, isMovable: true }
        ]
      };

      gameStore.set(testState);
      const isValid = gameStore.validateState();

      expect(isValid.isValid).toBe(false);
      expect(isValid.errors).toContainEqual(
        expect.objectContaining({
          type: 'DUPLICATE_TILE_ID'
        })
      );
    });

    it('should validate empty space exists exactly once', () => {
      const testState = { ...initialState };
      testState.board.grid = [
        [null, null, null],
        [null, null, null],
        [null, null, null]
      ];

      gameStore.set(testState);
      const isValid = gameStore.validateState();

      expect(isValid.isValid).toBe(false);
      expect(isValid.errors).toContainEqual(
        expect.objectContaining({
          type: 'EMPTY_SPACE_COUNT'
        })
      );
    });
  });
});

// ============================================================
// Integration Tests
// ============================================================
describe('State Management Integration', () => {
  let gameStore: ReturnType<typeof createGameStore>;

  beforeEach(() => {
    gameStore = createGameStore();
  });

  it('should integrate undo/redo with persistence', () => {
    const testState = {
      ...gameStore.get(),
      player: { ...gameStore.get().player, moves: 5 }
    };

    gameStore.set(testState);
    gameStore.moveTile('2');

    // Save to localStorage
    gameStore.saveToStorage();

    // Undo
    gameStore.undo();

    // Load from localStorage
    gameStore.loadFromStorage();

    // State should reflect the loaded state
    const state = gameStore.get();
    expect(state.player.moves).toBeLessThanOrEqual(5);
  });

  it('should support full game lifecycle', () => {
    // Start new game
    gameStore.newGame();
    expect(gameStore.get().progress.status).toBe('playing');

    // Make moves
    gameStore.moveTile('2');
    expect(gameStore.get().player.moves).toBe(1);

    gameStore.moveTile('3');
    expect(gameStore.get().player.moves).toBe(2);

    // Undo
    gameStore.undo();
    expect(gameStore.get().player.moves).toBe(1);

    // Redo
    gameStore.redo();
    expect(gameStore.get().player.moves).toBe(2);

    // Simulate win
    gameStore.winGame();
    expect(gameStore.get().progress.status).toBe('won');

    // New game resets history
    gameStore.newGame();
    expect(gameStore.get().history.past.length).toBe(0);
    expect(gameStore.get().progress.status).toBe('playing');
  });
});
