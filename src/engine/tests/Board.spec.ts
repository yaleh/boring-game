import { describe, it, expect, beforeEach } from 'vitest';
import { Board, BoardDimensions, Position } from '../systems/Board';

describe('Board', () => {
  let board: Board;

  describe('initialization', () => {
    it('should create a board with correct dimensions', () => {
      const dimensions: BoardDimensions = { rows: 3, cols: 3 };
      board = new Board(dimensions);

      expect(board.dimensions).toEqual(dimensions);
      expect(board.size).toBe(9);
    });

    it('should throw error for invalid dimensions', () => {
      expect(() => {
        new Board({ rows: 0, cols: 3 });
      }).toThrow('Invalid board dimensions');

      expect(() => {
        new Board({ rows: 3, cols: -1 });
      }).toThrow('Invalid board dimensions');
    });
  });

  describe('tile operations', () => {
    beforeEach(() => {
      board = new Board({ rows: 3, cols: 3 });
    });

    it('should set and get tile at position', () => {
      const tile = { id: 1, value: 1 };
      const position: Position = { row: 0, col: 0 };

      board.setTileAt(position, tile);
      const retrieved = board.getTileAt(position);

      expect(retrieved).toEqual(tile);
    });

    it('should return null for empty positions', () => {
      const position: Position = { row: 0, col: 0 };
      const retrieved = board.getTileAt(position);

      expect(retrieved).toBeNull();
    });

    it('should get tile by ID', () => {
      const tile = { id: 5, value: 5 };
      board.setTileAt({ row: 1, col: 1 }, tile);

      const retrieved = board.getTileById(5);
      expect(retrieved).toEqual({ ...tile, row: 1, col: 1 });
    });

    it('should return null when tile ID not found', () => {
      const retrieved = board.getTileById(999);
      expect(retrieved).toBeNull();
    });

    it('should remove tile at position', () => {
      const tile = { id: 1, value: 1 };
      board.setTileAt({ row: 0, col: 0 }, tile);
      board.removeTileAt({ row: 0, col: 0 });

      const retrieved = board.getTileAt({ row: 0, col: 0 });
      expect(retrieved).toBeNull();
    });

    it('should throw error when setting tile at invalid position', () => {
      const tile = { id: 1, value: 1 };

      expect(() => {
        board.setTileAt({ row: 5, col: 5 }, tile);
      }).toThrow('Position out of bounds');

      expect(() => {
        board.setTileAt({ row: -1, col: 0 }, tile);
      }).toThrow('Position out of bounds');
    });
  });

  describe('neighbor operations', () => {
    beforeEach(() => {
      board = new Board({ rows: 3, cols: 3 });
    });

    it('should get valid neighbors for center position', () => {
      const position: Position = { row: 1, col: 1 };
      const neighbors = board.getNeighbors(position);

      expect(neighbors).toHaveLength(4);
      expect(neighbors).toContainEqual({ row: 0, col: 1 });
      expect(neighbors).toContainEqual({ row: 2, col: 1 });
      expect(neighbors).toContainEqual({ row: 1, col: 0 });
      expect(neighbors).toContainEqual({ row: 1, col: 2 });
    });

    it('should get valid neighbors for corner position', () => {
      const position: Position = { row: 0, col: 0 };
      const neighbors = board.getNeighbors(position);

      expect(neighbors).toHaveLength(2);
      expect(neighbors).toContainEqual({ row: 0, col: 1 });
      expect(neighbors).toContainEqual({ row: 1, col: 0 });
    });

    it('should get valid neighbors for edge position', () => {
      const position: Position = { row: 0, col: 1 };
      const neighbors = board.getNeighbors(position);

      expect(neighbors).toHaveLength(3);
      expect(neighbors).toContainEqual({ row: 0, col: 0 });
      expect(neighbors).toContainEqual({ row: 0, col: 2 });
      expect(neighbors).toContainEqual({ row: 1, col: 1 });
    });

    it('should handle custom neighbor strategy', () => {
      // For non-grid-based boards (like hexagonal)
      const customBoard = new Board({ rows: 3, cols: 3 });
      const position: Position = { row: 1, col: 1 };
      const neighbors = board.getNeighbors(position, 'diagonal');

      expect(neighbors).toHaveLength(8);
    });
  });

  describe('board state', () => {
    beforeEach(() => {
      board = new Board({ rows: 3, cols: 3 });
    });

    it('should create a copy of the board', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      const copy = board.copy();

      copy.setTileAt({ row: 0, col: 0 }, { id: 2, value: 2 });

      expect(board.getTileAt({ row: 0, col: 0 })).toEqual({ id: 1, value: 1 });
      expect(copy.getTileAt({ row: 0, col: 0 })).toEqual({ id: 2, value: 2 });
    });

    it('should iterate over all positions', () => {
      let count = 0;
      const positions: Position[] = [];

      board.forEachPosition((pos) => {
        count++;
        positions.push(pos);
      });

      expect(count).toBe(9);
      expect(positions).toHaveLength(9);
    });

    it('should find position of empty space', () => {
      const emptyPos = board.findEmptyPosition();
      expect(emptyPos).toEqual({ row: 0, col: 0 });
    });

    it('should serialize and deserialize board state', () => {
      board.setTileAt({ row: 0, col: 0 }, { id: 1, value: 1 });
      board.setTileAt({ row: 1, col: 1 }, { id: 2, value: 2 });

      const serialized = board.serialize();
      const deserialized = Board.deserialize(serialized);

      expect(deserialized.getTileAt({ row: 0, col: 0 })).toEqual({ id: 1, value: 1 });
      expect(deserialized.getTileAt({ row: 1, col: 1 })).toEqual({ id: 2, value: 2 });
      expect(deserialized.getTileAt({ row: 0, col: 1 })).toBeNull();
    });
  });

  describe('validation', () => {
    beforeEach(() => {
      board = new Board({ rows: 3, cols: 3 });
    });

    it('should validate positions are in bounds', () => {
      expect(board.isValidPosition({ row: 0, col: 0 })).toBe(true);
      expect(board.isValidPosition({ row: 2, col: 2 })).toBe(true);
      expect(board.isValidPosition({ row: -1, col: 0 })).toBe(false);
      expect(board.isValidPosition({ row: 3, col: 0 })).toBe(false);
      expect(board.isValidPosition({ row: 0, col: -1 })).toBe(false);
      expect(board.isValidPosition({ row: 0, col: 3 })).toBe(false);
    });
  });
});
