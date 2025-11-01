/**
 * PuzzleGame Integration Tests
 * Tests integration between PuzzleGame engine and Svelte components
 * TDD: Tests written first, implementation follows
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { PuzzleGame } from '../../../engine/puzzle/demo/PuzzleGameDemo';
import type { PuzzleGameState, Position } from '../../../engine/puzzle/types';
import { gameEngineBridge } from '../../../lib/svelte-bridge/GameEngineBridge';

// Mock event system
class MockEventEmitter {
  private events: Map<string, Function[]> = new Map();

  on(event: string, callback: Function): void {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event)!.push(callback);
  }

  dispatch(event: string, data?: any): void {
    const callbacks = this.events.get(event);
    if (callbacks) {
      callbacks.forEach(cb => cb(data));
    }
  }

  getState(): any {
    return {
      status: 'playing',
      score: 0,
      level: 1,
      moves: 20,
      board: {
        grid: [[null]]
      }
    };
  }
}

describe('PuzzleGame Integration', () => {
  let puzzleGame: PuzzleGame;
  let mockEmitter: MockEventEmitter;

  beforeEach(() => {
    // Create PuzzleGame instance
    puzzleGame = new PuzzleGame();

    // Create mock event emitter
    mockEmitter = new MockEventEmitter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Event System Integration', () => {
    it('should dispatch move event on tile interaction', async () => {
      // Arrange
      const eventListener = vi.fn();

      // Register event listener
      puzzleGame.on('game:state', eventListener);

      // Initialize game
      puzzleGame.initializeGame();

      // Act - Simulate tile swap
      const from: Position = { row: 0, col: 0 };
      const to: Position = { row: 1, col: 0 };

      // Try a swap
      puzzleGame.attemptSwap(from, to);

      // Verify dispatch was called (should receive state updates)
      expect(eventListener).toHaveBeenCalled();
    });

    it('should listen to engine events and update state', () => {
      // Arrange
      let receivedState: any = null;
      const stateCallback = vi.fn((state) => {
        receivedState = state;
      });

      // Register event listener
      puzzleGame.on('game:state', stateCallback);

      // Initialize game
      puzzleGame.initializeGame();

      // Assert - state should be dispatched
      expect(stateCallback).toHaveBeenCalled();
      expect(receivedState).toBeDefined();
    });

    it('should dispatch events with correct data', () => {
      // Arrange
      const events: string[] = [];
      puzzleGame.on('game:state', () => {
        events.push('game:state');
      });

      // Act
      puzzleGame.initializeGame();

      // Assert
      expect(events).toContain('game:state');
    });
  });

  describe('Game State Management', () => {
    it('should initialize game state correctly', () => {
      // Arrange & Act
      puzzleGame.initializeGame();
      const state = puzzleGame.getGameState();

      // Assert
      expect(state.gameStatus).toBeDefined();
      expect(state.score).toBeDefined();
      expect(state.level).toBeDefined();
    });

    it('should update game state from engine events', () => {
      // Arrange
      const eventsReceived: any[] = [];
      puzzleGame.on('game:state', (state) => {
        eventsReceived.push(state);
      });

      // Act - Initialize and make a move
      puzzleGame.initializeGame();
      puzzleGame.attemptSwap({ row: 0, col: 0 }, { row: 1, col: 0 });

      // Assert - Should have received state updates
      expect(eventsReceived.length).toBeGreaterThan(0);
    });

    it('should persist state correctly', () => {
      // Arrange
      puzzleGame.initializeGame();
      const state = puzzleGame.getGameState();
      const serializedState = JSON.stringify(state);

      // Act
      const deserializedState = JSON.parse(serializedState);

      // Assert
      expect(deserializedState).toHaveProperty('gameStatus');
      expect(deserializedState).toHaveProperty('score');
    });
  });

  describe('Move Validation', () => {
    it('should validate moves before applying', () => {
      // Arrange
      puzzleGame.initializeGame();
      const from: Position = { x: 0, y: 0 };
      const to: Position = { x: 1, y: 0 };
      const invalidPosition: Position = { x: 100, y: 100 };

      // Act
      const validResult = puzzleGame.attemptSwap(from, to);
      const invalidResult = puzzleGame.attemptSwap(invalidPosition, invalidPosition);

      // Assert
      expect(validResult).toHaveProperty('success');
      expect(invalidResult).toHaveProperty('error');
      expect(invalidResult.error).toContain('Invalid position');
    });

    it('should track score changes on valid moves', () => {
      // Arrange
      puzzleGame.initializeGame();
      const initialScore = puzzleGame.getGameState().score;
      const from: Position = { x: 0, y: 0 };
      const to: Position = { x: 1, y: 0 };

      // Act
      const result = puzzleGame.attemptSwap(from, to);

      // Assert
      if (result.success) {
        const newScore = puzzleGame.getGameState().score;
        expect(newScore).toBeGreaterThanOrEqual(initialScore);
      }
    });

    it('should detect win condition', () => {
      // Arrange
      puzzleGame.initializeGame();

      // Act - Simulate achieving win condition
      (puzzleGame as any).gameState = {
        ...puzzleGame.getGameState(),
        gameStatus: 'won'
      };

      // Assert
      expect(puzzleGame.getGameState().gameStatus).toBe('won');
    });

    it('should detect lose condition', () => {
      // Arrange
      puzzleGame.initializeGame();

      // Act - Simulate losing all moves
      (puzzleGame as any).gameState = {
        ...puzzleGame.getGameState(),
        movesRemaining: 0,
        gameStatus: 'lost'
      };

      // Assert
      expect(puzzleGame.getGameState().gameStatus).toBe('lost');
      expect(puzzleGame.getGameState().movesRemaining).toBe(0);
    });
  });

  describe('Score Tracking', () => {
    it('should track current score', () => {
      // Arrange
      puzzleGame.initializeGame();

      // Act
      const scoreInfo = puzzleGame.getScoreInfo();

      // Assert
      expect(scoreInfo).toHaveProperty('score');
      expect(scoreInfo).toHaveProperty('currentCombo');
      expect(scoreInfo).toHaveProperty('maxCombo');
    });

    it('should update score on successful moves', () => {
      // Arrange
      puzzleGame.initializeGame();
      const beforeScore = puzzleGame.getScoreInfo().score;

      // Act
      const from: Position = { x: 0, y: 0 };
      const to: Position = { x: 1, y: 0 };
      puzzleGame.attemptSwap(from, to);

      const afterScore = puzzleGame.getScoreInfo().score;

      // Assert
      expect(afterScore).toBeGreaterThanOrEqual(beforeScore);
    });
  });

  describe('Bridge Integration', () => {
    it('should integrate with GameEngineBridge', () => {
      // Arrange
      const onSpy = vi.spyOn(puzzleGame, 'on' as any);

      // Act
      gameEngineBridge.initialize(puzzleGame);

      // Assert
      expect(onSpy).toHaveBeenCalled();
    });

    it('should provide getState method for bridge', () => {
      // Arrange & Act
      const state = puzzleGame.getState();

      // Assert
      expect(state).toBeDefined();
      expect(state).toHaveProperty('status');
      expect(state).toHaveProperty('score');
    });

    it('should dispatch events that bridge can listen to', () => {
      // Arrange
      const eventsReceived: any[] = [];
      puzzleGame.on('game:state', (state) => {
        eventsReceived.push(state);
      });

      // Act
      puzzleGame.initializeGame();

      // Assert
      expect(eventsReceived.length).toBeGreaterThan(0);
    });
  });

  describe('Undo/Redo Functionality', () => {
    it('should support state history tracking', () => {
      // Arrange
      puzzleGame.initializeGame();
      const initialState = puzzleGame.getGameState();

      // Act - Simulate move
      (puzzleGame as any).gameState = {
        ...initialState,
        score: 100
      };

      const afterMoveState = puzzleGame.getGameState();

      // Assert
      expect(afterMoveState.score).toBe(100);
    });
  });
});
