import { describe, it, expect, beforeEach } from 'vitest';
import { MoveValidator, Move, MoveContext, ValidationResult } from '../systems/MoveValidator';
import { Board } from '../systems/Board';

describe('MoveValidator', () => {
  let board: Board;
  let validator: MoveValidator;

  beforeEach(() => {
    board = new Board({ rows: 3, cols: 3 });
    validator = new MoveValidator(board);
  });

  describe('basic validation', () => {
    it('should validate a valid adjacent move', () => {
      // Set up board with tile and empty space
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty space

      const fromPos = { row: 0, col: 0 };
      const toPos = { row: 0, col: 1 };
      const move: Move = { from: fromPos, to: toPos, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject non-adjacent moves', () => {
      const fromPos = { row: 0, col: 0 };
      const toPos = { row: 0, col: 2 };
      const move: Move = { from: fromPos, to: toPos, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NON_ADJACENT',
          message: 'Tiles must be adjacent to move'
        })
      );
    });

    it('should reject moves outside board bounds', () => {
      const fromPos = { row: 0, col: 0 };
      const toPos = { row: -1, col: 0 };
      const move: Move = { from: fromPos, to: toPos, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'DEST_OUT_OF_BOUNDS',
          message: 'Destination position is outside board boundaries'
        })
      );
    });

    it('should check if tile exists at source position', () => {
      const fromPos = { row: 0, col: 0 };
      const toPos = { row: 0, col: 1 };
      const move: Move = { from: fromPos, to: toPos, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NO_TILE',
          message: 'No tile at source position'
        })
      );
    });
  });

  describe('game rule validation', () => {
    it('should enforce sliding puzzle rules', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty space

      const move: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(true);
    });

    it('should reject moves that do not involve empty space', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 2, value: 2 });

      const move: Move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'INVALID_SLIDE',
          message: 'Sliding puzzle requires empty space at destination'
        })
      );
    });

    it('should reject diagonal moves for sliding puzzle', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty space

      const move: Move = {
        from: { row: 0, col: 0 },
        to: { row: 1, col: 1 },
        type: 'slide'
      };

      const result = validator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'NON_ADJACENT',
          message: 'Tiles must be adjacent to move'
        })
      );
    });
  });

  describe('custom rules', () => {
    it('should allow custom validation rules', () => {
      const customValidator = new MoveValidator(board, {
        rules: [
          (move: Move, context: MoveContext): ValidationResult => ({
            isValid: move.type === 'slide',
            errors: move.type === 'slide' ? [] : [
              { code: 'INVALID_TYPE', message: 'Only slide moves allowed', move }
            ]
          })
        ]
      });

      const move: Move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'swap'
      };

      const result = customValidator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          code: 'INVALID_TYPE'
        })
      );
    });

    it('should stop validation on first error when configured', () => {
      // Set up board with tile to pass basic validation
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty space

      const customValidator = new MoveValidator(board, {
        rules: [
          (move: Move): ValidationResult => ({
            isValid: false,
            errors: [{ code: 'RULE1', message: 'Rule 1 failed', move }]
          }),
          (move: Move): ValidationResult => ({
            isValid: false,
            errors: [{ code: 'RULE2', message: 'Rule 2 failed', move }]
          })
        ],
        stopOnFirstError: true
      });

      const move: Move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      };

      const result = customValidator.validateMove(move);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].code).toBe('RULE1');
    });
  });

  describe('move simulation', () => {
    it('should simulate move without applying it', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 });

      const move: Move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      };

      const simulatedBoard = validator.simulateMove(move);

      // Original board should be unchanged
      expect(board.getTileAt({ row: 0, col: 0 })).toEqual({ id: 1, value: 1 });

      // Simulated board should have tile at new position
      expect(simulatedBoard.getTileAt({ row: 0, col: 0 })).toBeNull();
      expect(simulatedBoard.getTileAt({ row: 0, col: 1 })).toEqual({ id: 1, value: 1 });
    });

    it('should return null for invalid move simulation', () => {
      const move: Move = {
        from: { row: 0, col: 0 },
        to: { row: 0, col: 2 },
        type: 'slide'
      };

      const simulatedBoard = validator.simulateMove(move);

      expect(simulatedBoard).toBeNull();
    });
  });

  describe('getValidMoves', () => {
    it('should return all valid moves for current state', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 0, col: 1 }, { id: 0, value: 0 }); // Empty space

      const validMoves = validator.getValidMoves();

      expect(validMoves).toHaveLength(1);
      expect(validMoves[0]).toEqual({
        from: { row: 0, col: 0 },
        to: { row: 0, col: 1 },
        type: 'slide'
      });
    });

    it('should return empty array when no valid moves exist', () => {
      // Empty board
      const validMoves = validator.getValidMoves();
      expect(validMoves).toHaveLength(0);
    });
  });
});
