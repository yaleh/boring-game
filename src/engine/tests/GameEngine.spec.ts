import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GameEngine } from '../core/GameEngine';
import { EventEmitter } from '../core/EventEmitter';
import { MoveHistory } from '../systems/MoveHistory';
import { Board } from '../systems/Board';
import type { GameState, GameStatus } from '../types';

describe('GameEngine', () => {
  let engine: GameEngine;
  let eventEmitter: EventEmitter;
  let moveHistory: MoveHistory;
  let board: Board;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    moveHistory = new MoveHistory(100);
    board = new Board({ rows: 3, cols: 3 });

    engine = new GameEngine({
      eventEmitter,
      moveHistory,
      board
    });
  });

  describe('initialization', () => {
    it('should initialize with default configuration', () => {
      expect(engine.getGameState()).toEqual(
        expect.objectContaining({
          status: 'playing',
          moves: 0,
          grid: expect.any(Array)
        })
      );
    });

    it('should emit event on initialization', () => {
      const listener = vi.fn();
      eventEmitter.on('game:initialized', listener);

      engine = new GameEngine({
        eventEmitter,
        moveHistory,
        board
      });

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        status: 'playing'
      }));
    });

    it('should throw error when dependencies are missing', () => {
      expect(() => {
        new GameEngine({
          eventEmitter: undefined as any,
          moveHistory,
          board
        });
      }).toThrow('Missing required dependency');
    });
  });

  describe('move operations', () => {
    it('should process valid move', () => {
      const listener = vi.fn();
      eventEmitter.on('game:move', listener);

      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty

      const result = engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      expect(result.success).toBe(true);
      expect(result.gameState.moves).toBe(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        status: 'playing',
        moves: 1
      }));
    });

    it('should reject invalid move', () => {
      const result = engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 2 }, // Not adjacent
        type: 'slide'
      });

      expect(result.success).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NON_ADJACENT'
        })
      );
    });

    it('should add move to history on success', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      expect(moveHistory.getMoves()).toHaveLength(1);
    });

    it('should not add move to history on failure', () => {
      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 2 },
        type: 'slide'
      });

      expect(moveHistory.getMoves()).toHaveLength(0);
    });
  });

  describe('undo/redo', () => {
    it('should undo last move', () => {
      const undoListener = vi.fn();
      eventEmitter.on('game:undo', undoListener);

      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      const result = engine.undo();

      expect(result.success).toBe(true);
      expect(result.gameState.moves).toBe(0);
      expect(undoListener).toHaveBeenCalledWith(expect.objectContaining({
        moves: 0
      }));
    });

    it('should return error when no moves to undo', () => {
      const result = engine.undo();

      expect(result.success).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NO_MOVES'
        })
      );
    });

    it('should redo undone move', () => {
      const redoListener = vi.fn();
      eventEmitter.on('game:redo', redoListener);

      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      engine.undo();
      const result = engine.redo();

      expect(result.success).toBe(true);
      expect(result.gameState.moves).toBe(1);
      expect(redoListener).toHaveBeenCalledWith(expect.objectContaining({
        moves: 1
      }));
    });

    it('should return error when no moves to redo', () => {
      const result = engine.redo();

      expect(result.success).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NO_MOVES'
        })
      );
    });
  });

  describe('game state', () => {
    it('should reset game state', () => {
      const resetListener = vi.fn();
      eventEmitter.on('game:reset', resetListener);

      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      const result = engine.reset();

      expect(result.success).toBe(true);
      expect(result.gameState.moves).toBe(0);
      expect(resetListener).toHaveBeenCalledWith(expect.objectContaining({
        moves: 0
      }));
    });

    it('should get current game state', () => {
      const state = engine.getGameState();

      expect(state).toEqual(
        expect.objectContaining({
          status: expect.any(String),
          moves: expect.any(Number),
          grid: expect.any(Array),
          isWon: expect.any(Boolean)
        })
      );
    });

    it('should check if game is won', () => {
      // Set up solved state
      board = new Board({ rows: 3, cols: 3 });
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          if (row === 2 && col === 2) {
            board.setTileAt({ row, col }, { id: 0, value: 0 });
          } else {
            const value = row * 3 + col + 1;
            board.setTileAt({ row, col }, { id: value, value });
          }
        }
      }

      engine = new GameEngine({
        eventEmitter,
        moveHistory,
        board
      });

      const state = engine.getGameState();
      expect(state.isWon).toBe(true);
      expect(state.status).toBe('won');
    });
  });

  describe('event emission', () => {
    it('should emit move:invalid event for invalid moves', () => {
      const listener = vi.fn();
      eventEmitter.on('game:move:invalid', listener);

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 2 },
        type: 'slide'
      });

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        move: expect.objectContaining({
          from: { row: 0, col: 0 }
        })
      }));
    });

    it('should emit state:changed event on state update', () => {
      const listener = vi.fn();
      eventEmitter.on('game:state:changed', listener);

      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      expect(listener).toHaveBeenCalledTimes(2); // Once for validation, once for state change
    });
  });

  describe('dependencies', () => {
    it('should allow dependency injection', () => {
      const customEventEmitter = new EventEmitter();
      const customMoveHistory = new MoveHistory(10);
      const customBoard = new Board({ rows: 4, cols: 4 });

      const customEngine = new GameEngine({
        eventEmitter: customEventEmitter,
        moveHistory: customMoveHistory,
        board: customBoard
      });

      expect(customEngine.getGameState().grid).toHaveLength(4);
    });

    it('should use provided validator', () => {
      const customValidator = {
        validateMove: vi.fn().mockReturnValue({
          isValid: false,
          errors: [{ code: 'CUSTOM', message: 'Custom rule violation', move: {} as any }]
        })
      };

      engine.setValidator(customValidator);

      const result = engine.makeMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });

      expect(customValidator.validateMove).toHaveBeenCalled();
      expect(result.success).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'CUSTOM'
        })
      );
    });
  });

  describe('serialization', () => {
    it('should serialize game state', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 2, value: 2 });

      const serialized = engine.serialize();

      expect(serialized).toEqual(
        expect.objectContaining({
          state: expect.any(Object),
          history: expect.any(Array),
          board: expect.any(Object)
        })
      );
    });

    it('should deserialize game state', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 2, value: 2 });

      const serialized = engine.serialize();
      const result = engine.deserialize(serialized);

      expect(result.success).toBe(true);
      expect(engine.getGameState().moves).toBe(0);
    });

    it('should handle invalid serialized data', () => {
      const result = engine.deserialize({ invalid: 'data' });

      expect(result.success).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'INVALID_SERIALIZED_DATA'
        })
      );
    });
  });

  describe('getValidMoves', () => {
    it('should return all valid moves for current state', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      const validMoves = engine.getValidMoves();

      expect(validMoves).toHaveLength(1);
      expect(validMoves[0]).toEqual({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });
    });

    it('should return empty array when no valid moves', () => {
      const validMoves = engine.getValidMoves();
      expect(validMoves).toHaveLength(0);
    });
  });
});
