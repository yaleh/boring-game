/**
 * Svelte Bridge for Game Engine Integration (Stage 2.9)
 * Provides reactive state synchronization between game engine and Svelte components
 */

import type { Writable } from 'svelte/store';
import { writable, derived } from 'svelte/store';
import type {
  GameState,
  GameStatus,
  Position,
  Tile,
  Grid
} from '@engine/types';
import type { PuzzleTile } from '@engine/puzzle/types';
import type { RenderStats } from '@engine/rendering/types';

// ============================================================================
// GAME STATE BRIDGE
// ============================================================================

/**
 * Game state store - connects engine state to Svelte reactive system
 */
export const gameState = writable<GameState | null>(null);

/**
 * Current score store
 */
export const score = writable<number>(0);

/**
 * Current level store
 */
export const level = writable<number>(1);

/**
 * Move count store
 */
export const moveCount = writable<number>(0);

/**
 * Timer store (seconds elapsed)
 */
export const timer = writable<number>(0);

/**
 * Game status store
 */
export const gameStatus = writable<GameStatus>('idle');

/**
 * Game board grid store
 */
export const gameBoard = writable<Grid | null>(null);

/**
 * Selected tile position store
 */
export const selectedTile = writable<Position | null>(null);

/**
 * Matched tiles store
 */
export const matchedTiles = writable<Position[]>([]);

/**
 * Falling tiles store
 */
export const fallingTiles = writable<Position[]>([]);

/**
 * Game statistics store
 */
export const gameStats = writable<{
  totalGames: number;
  gamesWon: number;
  bestScore: number;
  totalMoves: number;
  totalTime: number;
}>({
  totalGames: 0,
  gamesWon: 0,
  bestScore: 0,
  totalMoves: 0,
  totalTime: 0
});

/**
 * Render statistics store (from engine)
 */
export const renderStats = writable<RenderStats | null>(null);

/**
 * Performance metrics store
 */
export const performanceMetrics = writable<{
  fps: number;
  frameTime: number;
  memoryUsage: number;
}>({
  fps: 60,
  frameTime: 16.67,
  memoryUsage: 0
});

/**
 * Debug mode store
 */
export const debugMode = writable<boolean>(false);

/**
 * Settings store
 */
export const settings = writable<{
  soundEnabled: boolean;
  musicEnabled: boolean;
  showHints: boolean;
  animationSpeed: number;
  theme: 'light' | 'dark';
  reducedMotion: boolean;
}>({
  soundEnabled: true,
  musicEnabled: true,
  showHints: true,
  animationSpeed: 1,
  theme: 'light',
  reducedMotion: false
});

// ============================================================================
// DERIVED STORES
// ============================================================================

/**
 * Derived store - is game active?
 */
export const isGameActive = derived(
  gameStatus,
  $status => $status === 'playing'
);

/**
 * Derived store - is game paused?
 */
export const isGamePaused = derived(
  gameStatus,
  $status => $status === 'paused'
);

/**
 * Derived store - is game over?
 */
export const isGameOver = derived(
  gameStatus,
  $status => $status === 'won' || $status === 'lost'
);

/**
 * Derived store - formatted timer (MM:SS)
 */
export const formattedTimer = derived(
  timer,
  $timer => {
    const minutes = Math.floor($timer / 60);
    const seconds = Math.floor($timer % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
);

/**
 * Derived store - win rate percentage
 */
export const winRate = derived(
  gameStats,
  $stats => {
    if ($stats.totalGames === 0) return 0;
    return Math.round(($stats.gamesWon / $stats.totalGames) * 100);
  }
);

// ============================================================================
// GAME ENGINE BRIDGE CLASS
// ============================================================================

/**
 * Bridge class that connects game engine events to Svelte stores
 */
export class GameEngineBridge {
  private gameInstance: any = null;
  private updateInterval: number | null = null;

  /**
   * Initialize the bridge with a game engine instance
   */
  initialize(gameInstance: any): void {
    this.gameInstance = gameInstance;
    if (this.gameInstance && typeof this.gameInstance.on === 'function') {
      this.setupEventListeners();
    }
    this.startUpdateLoop();
  }

  /**
   * Setup event listeners from the game engine
   */
  private setupEventListeners(): void {
    if (!this.gameInstance) return;

    // Game state events
    this.gameInstance.on('game:state', (state: GameState) => {
      gameState.set(state);
      score.set(state.score);
      level.set(state.level);
      moveCount.set(state.moves);
      gameStatus.set(state.status);
      gameBoard.set(state.board?.grid || null);
    });

    // Tile selection events
    this.gameInstance.on('tile:select', (position: Position) => {
      selectedTile.set(position);
    });

    // Match events
    this.gameInstance.on('tile:match', (positions: Position[]) => {
      matchedTiles.set(positions);
      // Clear after animation
      setTimeout(() => matchedTiles.set([]), 500);
    });

    // Falling tiles events
    this.gameInstance.on('tile:fall', (positions: Position[]) => {
      fallingTiles.set(positions);
    });

    // Timer events
    this.gameInstance.on('timer:update', (time: number) => {
      timer.set(time);
    });

    // Render stats events
    this.gameInstance.on('render:stats', (stats: RenderStats) => {
      renderStats.set(stats);
      performanceMetrics.update(metrics => ({
        ...metrics,
        fps: stats.fps,
        frameTime: stats.renderTime
      }));
    });

    // Performance events
    this.gameInstance.on('performance:memory', (usage: number) => {
      performanceMetrics.update(metrics => ({
        ...metrics,
        memoryUsage: usage
      }));
    });

    // Game over events
    this.gameInstance.on('game:over', (result: { won: boolean; stats: any }) => {
      gameStats.update(stats => ({
        ...stats,
        totalGames: stats.totalGames + 1,
        gamesWon: stats.gamesWon + (result.won ? 1 : 0),
        bestScore: Math.max(stats.bestScore, result.stats.score || 0),
        totalMoves: stats.totalMoves + result.stats.moves,
        totalTime: stats.totalTime + result.stats.time
      }));
    });
  }

  /**
   * Start the update loop for UI state
   */
  private startUpdateLoop(): void {
    if (this.updateInterval) return;

    this.updateInterval = window.setInterval(() => {
      if (!this.gameInstance) return;

      // Update current game state from engine
      if (typeof this.gameInstance.getState === 'function') {
        const state = this.gameInstance.getState();
        if (state) {
          gameState.set(state);
        }
      }
    }, 16); // ~60fps
  }

  /**
   * Stop the update loop
   */
  stopUpdateLoop(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Dispatch an action to the game engine
   */
  dispatch(action: string, payload?: any): void {
    if (!this.gameInstance) return;
    if (typeof this.gameInstance.dispatch === 'function') {
      this.gameInstance.dispatch(action, payload);
    }
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.stopUpdateLoop();
    this.gameInstance = null;
  }
}

// ============================================================================
// BRIDGE INSTANCE
// ============================================================================

/**
 * Singleton bridge instance
 */
export const gameEngineBridge = new GameEngineBridge();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Start a new game
 */
export function startGame(): void {
  gameEngineBridge.dispatch('game:start');
}

/**
 * Pause the current game
 */
export function pauseGame(): void {
  gameEngineBridge.dispatch('game:pause');
}

/**
 * Resume the current game
 */
export function resumeGame(): void {
  gameEngineBridge.dispatch('game:resume');
}

/**
 * Restart the current game
 */
export function restartGame(): void {
  gameEngineBridge.dispatch('game:restart');
}

/**
 * Select a tile at the given position
 */
export function selectTile(position: Position): void {
  gameEngineBridge.dispatch('tile:select', position);
}

/**
 * Get a hint for the player
 */
export function getHint(): void {
  gameEngineBridge.dispatch('game:hint');
}

/**
 * Toggle debug mode
 */
export function toggleDebugMode(): void {
  debugMode.update(enabled => !enabled);
  gameEngineBridge.dispatch('debug:toggle');
}

/**
 * Update settings
 */
export function updateSettings(newSettings: Partial<typeof settings>): void {
  settings.update(current => ({ ...current, ...newSettings }));
}

/**
 * Get store by name (for dynamic access)
 */
export function getStore(storeName: string): Writable<any> | null {
  const stores: Record<string, Writable<any>> = {
    gameState,
    score,
    level,
    moveCount,
    timer,
    gameStatus,
    gameBoard,
    selectedTile,
    matchedTiles,
    fallingTiles,
    gameStats,
    renderStats,
    performanceMetrics,
    debugMode,
    settings
  };

  return stores[storeName] || null;
}
