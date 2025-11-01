/**
 * Game Store - Svelte Native Stores Implementation
 *
 * Implements state management for the puzzle game using:
 * - Svelte writable/derived stores for reactivity
 * - Immutable updates for undo/redo support
 * - Type-safe operations with comprehensive validation
 */

import { writable, get, derived, type Writable } from 'svelte/store';
import type {
  GameState,
  ActionRecord,
  Position,
  ValidationResult,
  SnapshotDiff,
  StateInspection,
  ActionType,
  UIState,
  PlayerState,
  BoardState,
  ProgressState
} from './types';
import { StateValidator } from './validation';

// ============================================================
// Utilities
// ============================================================

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

function updateAt<T>(array: T[], index: number, value: T): T[] {
  const newArray = [...array];
  newArray[index] = value;
  return newArray;
}

// ============================================================
// History Management
// ============================================================

function createSnapshot(state: GameState, action: ActionRecord): GameStateSnapshot {
  const snapshot: GameStateSnapshot = {
    id: generateId(),
    timestamp: Date.now(),
    gameState: deepClone({
      ...state,
      history: {
        ...state.history,
        past: [],
        future: []
      }
    }),
    action,
    checksum: '' // Will be calculated during persistence
  };

  return snapshot;
}

// ============================================================
// Initial State
// ============================================================

const initialState: GameState = {
  board: {
    id: generateId(),
    size: 3,
    grid: [],
    emptyPosition: { row: 2, col: 2 },
    isValid: true,
    createdAt: Date.now(),
    lastModified: Date.now()
  },
  tiles: [],
  player: {
    id: generateId(),
    name: 'Player',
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
    gameId: generateId(),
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
    present: {} as GameState,
    future: [],
    maxHistory: 100
  },
  metadata: {
    version: '1.0.0',
    lastSaved: Date.now(),
    persistenceId: generateId(),
    checksum: '',
    isDirty: false
  }
};

// Initialize history.present with initial state
initialState.history.present = initialState;

// ============================================================
// Game Store Implementation
// ============================================================

export function createGameStore() {
  // Create writable store
  const { subscribe, set, update }: Writable<GameState> = writable(initialState);

  /**
   * Get current state
   */
  function getState(): GameState {
    return get(stateStore);
  }

  /**
   * Get derived state: Is game won?
   */
  const isWon = derived(stateStore, ($state) => {
    return $state.progress.isWon;
  });

  /**
   * Get derived state: Valid moves
   */
  const validMoves = derived(stateStore, ($state) => {
    const moves: Position[] = [];
    const { row, col } = $state.board.emptyPosition;

    if (row > 0) moves.push({ row: row - 1, col });
    if (row < $state.board.size - 1) moves.push({ row: row + 1, col });
    if (col > 0) moves.push({ row, col: col - 1 });
    if (col < $state.board.size - 1) moves.push({ row, col: col + 1 });

    return moves;
  });

  /**
   * Get derived state: Misplaced tiles count
   */
  const misplacedTiles = derived(stateStore, ($state) => {
    return $state.tiles.filter(tile =>
      tile.position.row !== tile.homePosition.row ||
      tile.position.col !== tile.homePosition.col
    ).length;
  });

  /**
   * Get derived state: Can undo?
   */
  const canUndo = derived(stateStore, ($state) => {
    return $state.history.past.length > 0;
  });

  /**
   * Get derived state: Can redo?
   */
  const canRedo = derived(stateStore, ($state) => {
    return $state.history.future.length > 0;
  });

  // Private state for subscribers
  let subscribers: Set<(state: GameState) => void> = new Set();

  const stateStore: Writable<GameState> = {
    subscribe(run: (value: GameState) => void) {
      const unsubscribe = writable(initialState).subscribe(run);
      subscribers.add(run);
      return () => {
        unsubscribe();
        subscribers.delete(run);
      };
    },
    set(value: GameState) {
      set(value);
      subscribers.forEach(run => run(value));
    },
    update(fn: (value: GameState) => GameState) {
      update(current => {
        const next = fn(current);
        subscribers.forEach(run => run(next));
        return next;
      });
    }
  };

  /**
   * Record action in history
   */
  function recordAction(action: ActionRecord): void {
    update(state => {
      const snapshot = createSnapshot(state, action);
      const newState = {
        ...state,
        history: {
          ...state.history,
          past: [...state.history.past, snapshot],
          present: snapshot.gameState,
          future: [],
          lastAction: action
        }
      };

      // Trim history if exceeds max
      if (newState.history.past.length > state.history.maxHistory) {
        newState.history.past = newState.history.past.slice(-state.history.maxHistory);
      }

      return newState;
    });
  }

  /**
   * Move a tile to the empty space
   */
  function moveTile(tileId: string): GameState {
    let action: ActionRecord = {
      id: generateId(),
      type: 'MOVE_TILE',
      timestamp: Date.now(),
      description: `Move tile ${tileId}`
    };

    update(state => {
      const tile = state.tiles.find(t => t.id === tileId);
      if (!tile) {
        return state;
      }

      const { row: emptyRow, col: emptyCol } = state.board.emptyPosition;
      const { row: tileRow, col: tileCol } = tile.position;

      // Check if tile is adjacent to empty space
      const isAdjacent =
        (Math.abs(tileRow - emptyRow) === 1 && tileCol === emptyCol) ||
        (Math.abs(tileCol - emptyCol) === 1 && tileRow === emptyRow);

      if (!isAdjacent) {
        return state;
      }

      // Create new grid with tile moved
      const newGrid = state.board.grid.map(row => [...row]);
      newGrid[emptyRow][emptyCol] = { tileId };
      newGrid[tileRow][tileCol] = null;

      // Update tile position
      const newTiles = state.tiles.map(t =>
        t.id === tileId
          ? { ...t, position: { row: emptyRow, col: emptyCol } }
          : t
      );

      // Check if solved
      const isWon = newTiles.every(t =>
        t.position.row === t.homePosition.row &&
        t.position.col === t.homePosition.col
      );

      const newState = {
        ...state,
        board: {
          ...state.board,
          grid: newGrid,
          emptyPosition: { row: tileRow, col: tileCol },
          lastModified: Date.now()
        },
        tiles: newTiles,
        player: {
          ...state.player,
          moves: state.player.moves + 1
        },
        progress: {
          ...state.progress,
          isWon,
          status: isWon ? 'won' : state.progress.status
        },
        metadata: {
          ...state.metadata,
          isDirty: true
        }
      };

      // Record action
      const snapshot = createSnapshot(newState, action);
      newState.history = {
        ...newState.history,
        past: [...newState.history.past, snapshot],
        present: snapshot.gameState,
        future: []
      };

      return newState;
    });

    return getState();
  }

  /**
   * Undo last action
   */
  function undo(): GameState {
    update(state => {
      if (state.history.past.length === 0) {
        return state;
      }

      const previous = state.history.past[state.history.past.length - 1];
      const currentSnapshot = createSnapshot(state, {
        id: generateId(),
        type: 'UNDO',
        timestamp: Date.now(),
        description: 'Undo last action'
      });

      const newState = {
        ...previous.gameState,
        history: {
          past: state.history.past.slice(0, -1),
          present: previous.gameState,
          future: [currentSnapshot, ...state.history.future],
          lastAction: {
            id: generateId(),
            type: 'UNDO',
            timestamp: Date.now(),
            description: 'Undo action'
          }
        }
      };

      return newState;
    });

    return getState();
  }

  /**
   * Redo last undone action
   */
  function redo(): GameState {
    update(state => {
      if (state.history.future.length === 0) {
        return state;
      }

      const next = state.history.future[0];
      const currentSnapshot = createSnapshot(state, {
        id: generateId(),
        type: 'REDO',
        timestamp: Date.now(),
        description: 'Redo action'
      });

      const newState = {
        ...next.gameState,
        history: {
          past: [...state.history.past, currentSnapshot],
          present: next.gameState,
          future: state.history.future.slice(1),
          lastAction: {
            id: generateId(),
            type: 'REDO',
            timestamp: Date.now(),
            description: 'Redo action'
          }
        }
      };

      return newState;
    });

    return getState();
  }

  /**
   * Start a new game
   */
  function newGame(size: number = 3, shuffleMoves: number = 20): GameState {
    const action: ActionRecord = {
      id: generateId(),
      type: 'NEW_GAME',
      timestamp: Date.now(),
      description: 'Start new game'
    };

    update(state => {
      // Initialize board
      const tiles: Tile[] = [];
      let tileId = 1;

      for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
          if (row === size - 1 && col === size - 1) {
            // Empty space
            continue;
          }

          tiles.push({
            id: `tile-${tileId}`,
            value: tileId,
            position: { row, col },
            isLocked: false,
            homePosition: { row, col },
            isMovable: false
          });

          tileId++;
        }
      }

      // Create initial grid
      const grid = Array(size).fill(null).map(() => Array(size).fill(null));
      tiles.forEach((tile, index) => {
        const row = Math.floor(index / size);
        const col = index % size;
        grid[row][col] = { tileId: tile.id };
      });

      // Shuffle by making random moves
      let emptyPosition = { row: size - 1, col: size - 1 };
      for (let i = 0; i < shuffleMoves; i++) {
        const moves: Position[] = [];
        if (emptyPosition.row > 0) moves.push({ row: emptyPosition.row - 1, col: emptyPosition.col });
        if (emptyPosition.row < size - 1) moves.push({ row: emptyPosition.row + 1, col: emptyPosition.col });
        if (emptyPosition.col > 0) moves.push({ row: emptyPosition.row, col: emptyPosition.col - 1 });
        if (emptyPosition.col < size - 1) moves.push({ row: emptyPosition.row, col: emptyPosition.col + 1 });

        const randomMove = moves[Math.floor(Math.random() * moves.length)];
        const tileIndex = randomMove.row * size + randomMove.col;
        const tile = tiles[tileIndex];

        if (tile) {
          // Swap tile with empty space
          grid[emptyPosition.row][emptyPosition.col] = { tileId: tile.id };
          grid[randomMove.row][randomMove.col] = null;

          const tempPos = tile.position;
          tile.position = emptyPosition;
          emptyPosition = tempPos;
        }
      }

      const newState: GameState = {
        board: {
          id: generateId(),
          size,
          grid,
          emptyPosition,
          isValid: true,
          createdAt: Date.now(),
          lastModified: Date.now()
        },
        tiles,
        player: {
          ...state.player,
          moves: 0
        },
        progress: {
          ...state.progress,
          gameId: generateId(),
          status: 'playing',
          startTime: Date.now(),
          isWon: false,
          endTime: undefined,
          completionTime: undefined
        },
        ui: state.ui,
        history: {
          past: [],
          present: {} as GameState,
          future: [],
          maxHistory: 100
        },
        metadata: {
          ...state.metadata,
          isDirty: true
        }
      };

      newState.history.present = newState;

      return newState;
    });

    return getState();
  }

  /**
   * Update UI state
   */
  function updateUI(uiUpdate: Partial<UIState>): void {
    const action: ActionRecord = {
      id: generateId(),
      type: 'SET_PREFERENCE',
      timestamp: Date.now(),
      description: 'Update UI preferences'
    };

    update(state => {
      const newState = {
        ...state,
        ui: {
          ...state.ui,
          ...uiUpdate
        }
      };

      recordAction(action);
      return newState;
    });
  }

  /**
   * Update player state
   */
  function updatePlayer(playerUpdate: Partial<PlayerState>): void {
    const action: ActionRecord = {
      id: generateId(),
      type: 'SET_PREFERENCE',
      timestamp: Date.now(),
      description: 'Update player preferences'
    };

    update(state => {
      const newState = {
        ...state,
        player: {
          ...state.player,
          ...playerUpdate
        }
      };

      recordAction(action);
      return newState;
    });
  }

  /**
   * Update board state
   */
  function updateBoard(boardUpdate: Partial<BoardState>): void {
    const action: ActionRecord = {
      id: generateId(),
      type: 'SET_PREFERENCE',
      timestamp: Date.now(),
      description: 'Update board'
    };

    update(state => {
      const newState = {
        ...state,
        board: {
          ...state.board,
          ...boardUpdate
        }
      };

      recordAction(action);
      return newState;
    });
  }

  /**
   * Update progress state
   */
  function updateProgress(progressUpdate: Partial<ProgressState>): void {
    update(state => {
      const newState = {
        ...state,
        progress: {
          ...state.progress,
          ...progressUpdate
        }
      };

      return newState;
    });
  }

  /**
   * Validate current state
   */
  function validateState(): ValidationResult {
    const state = getState();
    return StateValidator.validateBoardIntegrity(state);
  }

  /**
   * Check if game is solved
   */
  function isSolved(): boolean {
    const state = getState();
    return state.tiles.every(tile =>
      tile.position.row === tile.homePosition.row &&
      tile.position.col === tile.homePosition.col
    );
  }

  /**
   * Get valid moves for empty space
   */
  function getValidMoves(): Position[] {
    const state = getState();
    const moves: Position[] = [];
    const { row, col } = state.board.emptyPosition;

    if (row > 0) moves.push({ row: row - 1, col });
    if (row < state.board.size - 1) moves.push({ row: row + 1, col });
    if (col > 0) moves.push({ row, col: col - 1 });
    if (col < state.board.size - 1) moves.push({ row, col: col + 1 });

    return moves;
  }

  /**
   * Get misplaced tiles count
   */
  function getMisplacedTiles(): number {
    const state = getState();
    return state.tiles.filter(tile =>
      tile.position.row !== tile.homePosition.row ||
      tile.position.col !== tile.homePosition.col
    ).length;
  }

  return {
    subscribe: stateStore.subscribe,
    get: getState,
    set: stateStore.set,
    update: stateStore.update,

    // Actions
    moveTile,
    undo,
    redo,
    newGame,
    updateUI,
    updatePlayer,
    updateBoard,
    updateProgress,

    // Computed
    isWon,
    validMoves,
    misplacedTiles,
    canUndo,
    canRedo,

    // Utils
    validateState,
    isSolved,
    getValidMoves,
    getMisplacedTiles
  };
}

// Export singleton instance
export const gameStore = createGameStore();
