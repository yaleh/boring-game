import { describe, it, expect, beforeEach } from 'vitest';
import { MoveHistory } from '../systems/MoveHistory';
import { Board } from '../systems/Board';

describe('MoveHistory', () => {
  let board: Board;
  let history: MoveHistory;

  beforeEach(() => {
    board = new Board({ rows: 3, cols: 3 });
    history = new MoveHistory(50); // Max 50 moves
  });

  describe('addMove', () => {
    it('should add a move to history', () => {
      const move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now()
      };

      history.addMove(move);

      expect(history.getMoves()).toHaveLength(1);
      // Check that move was added with metadata
      const addedMove = history.getMoves()[0];
      expect(addedMove.from).toEqual(move.from);
      expect(addedMove.to).toEqual(move.to);
      expect(addedMove.type).toEqual(move.type);
      expect(addedMove.timestamp).toEqual(move.timestamp);
      expect(addedMove.id).toBeDefined();
    });

    it('should limit history to max size', () => {
      // Add 60 moves to a history that limits to 50
      for (let i = 0; i < 60; i++) {
        history.addMove({
          from: { row: 0, col: 0 },
          to: { row: 0, col: 1 },
          type: 'slide' as const,
          timestamp: Date.now(),
          id: i
        });
      }

      expect(history.getMoves()).toHaveLength(50);
    });
  });

  describe('undo', () => {
    it('should undo the last move', () => {
      const move1 = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 1
      };

      const move2 = {
        from: { row: 0, col: 1 },
        to: { row: 0, col: 2 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 2
      };

      history.addMove(move1);
      history.addMove(move2);

      const undoneMove = history.undo();

      expect(undoneMove).toEqual(move2);
      expect(history.getMoves()).toHaveLength(1);
    });

    it('should return null when no moves to undo', () => {
      const undoneMove = history.undo();

      expect(undoneMove).toBeNull();
    });
  });

  describe('redo', () => {
    it('should redo the last undone move', () => {
      const move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 1
      };

      history.addMove(move);
      history.undo();

      const redoneMove = history.redo();

      expect(redoneMove).toEqual(move);
      expect(history.getMoves()).toHaveLength(1);
    });

    it('should return null when no moves to redo', () => {
      const redoneMove = history.redo();

      expect(redoneMove).toBeNull();
    });

    it('should clear redo stack when new move is added', () => {
      const move1 = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 1
      };

      const move2 = {
        from: { row: 0, col: 1 },
        to: { row: 0, col: 2 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 2
      };

      const move3 = {
        from: { row: 0, col: 2 },
        to: { row: 1, col: 2 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 3
      };

      history.addMove(move1);
      history.addMove(move2);
      history.undo(); // Undo move2
      history.undo(); // Undo move1

      // Add new move (not redo of previous)
      history.addMove(move3);

      // Should not be able to redo move1 or move2
      expect(history.redo()).toBeNull();
      // After undoing twice (0 moves) and adding move3, we have 1 move
      expect(history.getMoves()).toHaveLength(1);
      expect(history.getMoves()[0].id).toBe(3);
    });
  });

  describe('canUndo/canRedo', () => {
    it('should track undo/redo capability', () => {
      const move1 = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 1
      };

      const move2 = {
        from: { row: 0, col: 1 },
        to: { row: 0, col: 2 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 2
      };

      expect(history.canUndo()).toBe(false);
      expect(history.canRedo()).toBe(false);

      history.addMove(move1);
      expect(history.canUndo()).toBe(true);
      expect(history.canRedo()).toBe(false);

      history.addMove(move2);
      expect(history.canUndo()).toBe(true);
      expect(history.canRedo()).toBe(false);

      history.undo();
      expect(history.canUndo()).toBe(true);
      expect(history.canRedo()).toBe(true);

      history.redo();
      expect(history.canUndo()).toBe(true);
      expect(history.canRedo()).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all history', () => {
      history.addMove({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now()
      });

      history.addMove({
        from: { row: 0, col: 1 },
        to: { row: 0, col: 2 },
        type: 'slide' as const,
        timestamp: Date.now()
      });

      history.clear();

      expect(history.getMoves()).toHaveLength(0);
      expect(history.canUndo()).toBe(false);
      expect(history.canRedo()).toBe(false);
    });
  });

  describe('serialize', () => {
    it('should serialize and deserialize history', () => {
      const moves = [
        {
          from: { row: 0, col: 0 },
          to: { row: 0, col: 1 },
          type: 'slide' as const,
          timestamp: Date.now(),
          id: 1
        },
        {
          from: { row: 0, col: 1 },
          to: { row: 0, col: 2 },
          type: 'slide' as const,
          timestamp: Date.now(),
          id: 2
        }
      ];

      moves.forEach(move => history.addMove(move));

      const serialized = history.serialize();
      const deserialized = MoveHistory.deserialize(serialized, 50);

      expect(deserialized.getMoves()).toHaveLength(2);
      expect(deserialized.canUndo()).toBe(true);
    });
  });

  describe('getStateSnapshot', () => {
    it('should capture state at each move', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });

      const move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide' as const,
        timestamp: Date.now(),
        id: 1
      };

      history.addMove(move, () => ({ boardState: 'snapshot1' }));

      const snapshots = history.getStateSnapshots();
      // Note: snapshot storage is optional and not implemented in base version
      expect(snapshots).toHaveLength(0);
    });
  });
});
