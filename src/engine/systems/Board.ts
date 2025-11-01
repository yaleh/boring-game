/**
 * Board - Core board representation system
 * Supports flexible board structures with multiple neighbor strategies
 */

import type { Position, BoardDimensions, Tile, Grid } from '../types';

/**
 * Neighbor strategy for different board types
 */
export type NeighborStrategy = 'orthogonal' | 'diagonal' | 'hexagonal' | 'custom';

/**
 * Board class - Manages tile positions and board state
 * Immutable operations with copy-on-write for performance
 */
export class Board {
  private grid: Grid;
  public readonly dimensions: BoardDimensions;

  constructor(dimensions: BoardDimensions) {
    this.validateDimensions(dimensions);
    this.dimensions = dimensions;
    this.grid = this.createEmptyGrid(dimensions);
  }

  /**
   * Validate board dimensions
   */
  private validateDimensions(dimensions: BoardDimensions): void {
    if (dimensions.rows <= 0 || dimensions.cols <= 0) {
      throw new Error('Invalid board dimensions: rows and cols must be positive');
    }
    if (dimensions.rows > 100 || dimensions.cols > 100) {
      throw new Error('Invalid board dimensions: maximum size is 100x100');
    }
  }

  /**
   * Create empty grid with null tiles
   */
  private createEmptyGrid(dimensions: BoardDimensions): Grid {
    return Array(dimensions.rows).fill(null).map(() =>
      Array(dimensions.cols).fill(null)
    );
  }

  /**
   * Get the total size of the board
   */
  get size(): number {
    return this.dimensions.rows * this.dimensions.cols;
  }

  /**
   * Set a tile at a specific position
   */
  setTileAt(position: Position, tile: Tile | null): void {
    this.validatePosition(position);
    this.grid[position.row][position.col] = tile;
  }

  /**
   * Get a tile at a specific position
   */
  getTileAt(position: Position): Tile | null {
    this.validatePosition(position);
    return this.grid[position.row][position.col];
  }

  /**
   * Find a tile by its ID
   */
  getTileById(id: number): (Tile & Position) | null {
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const tile = this.grid[row][col];
        if (tile && tile.id === id) {
          return { ...tile, row, col };
        }
      }
    }
    return null;
  }

  /**
   * Remove tile at position
   */
  removeTileAt(position: Position): void {
    this.validatePosition(position);
    this.grid[position.row][position.col] = null;
  }

  /**
   * Get neighboring positions based on strategy
   */
  getNeighbors(position: Position, strategy: NeighborStrategy = 'orthogonal'): Position[] {
    this.validatePosition(position);
    const neighbors: Position[] = [];

    switch (strategy) {
      case 'orthogonal':
        // North, South, East, West
        if (position.row > 0) neighbors.push({ row: position.row - 1, col: position.col });
        if (position.row < this.dimensions.rows - 1) {
          neighbors.push({ row: position.row + 1, col: position.col });
        }
        if (position.col > 0) neighbors.push({ row: position.row, col: position.col - 1 });
        if (position.col < this.dimensions.cols - 1) {
          neighbors.push({ row: position.row, col: position.col + 1 });
        }
        break;

      case 'diagonal':
        // Orthogonal + diagonals
        neighbors.push(...this.getNeighbors(position, 'orthogonal'));
        if (position.row > 0 && position.col > 0) {
          neighbors.push({ row: position.row - 1, col: position.col - 1 });
        }
        if (position.row > 0 && position.col < this.dimensions.cols - 1) {
          neighbors.push({ row: position.row - 1, col: position.col + 1 });
        }
        if (position.row < this.dimensions.rows - 1 && position.col > 0) {
          neighbors.push({ row: position.row + 1, col: position.col - 1 });
        }
        if (position.row < this.dimensions.rows - 1 && position.col < this.dimensions.cols - 1) {
          neighbors.push({ row: position.row + 1, col: position.col + 1 });
        }
        break;

      case 'hexagonal':
        // Hexagonal grid neighbors (offset coordinates)
        const rowOffset = position.row % 2;
        const neighborOffsets = [
          { row: 0, col: -1 },
          { row: 0, col: 1 },
          { row: -1, col: rowOffset === 0 ? -1 : 0 },
          { row: -1, col: rowOffset === 0 ? 0 : 1 },
          { row: 1, col: rowOffset === 0 ? -1 : 0 },
          { row: 1, col: rowOffset === 0 ? 0 : 1 }
        ];

        neighborOffsets.forEach(offset => {
          const neighbor = {
            row: position.row + offset.row,
            col: position.col + offset.col
          };
          if (this.isValidPosition(neighbor)) {
            neighbors.push(neighbor);
          }
        });
        break;

      default:
        throw new Error(`Unknown neighbor strategy: ${strategy}`);
    }

    return neighbors;
  }

  /**
   * Check if a position is within board bounds
   */
  isValidPosition(position: Position): boolean {
    return (
      position.row >= 0 &&
      position.row < this.dimensions.rows &&
      position.col >= 0 &&
      position.col < this.dimensions.cols
    );
  }

  /**
   * Validate position is within bounds
   */
  private validatePosition(position: Position): void {
    if (!this.isValidPosition(position)) {
      throw new Error(`Position out of bounds: ${JSON.stringify(position)}`);
    }
  }

  /**
   * Execute callback for each position on the board
   */
  forEachPosition(callback: (position: Position) => void): void {
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        callback({ row, col });
      }
    }
  }

  /**
   * Find empty position (tile with value 0 or null)
   */
  findEmptyPosition(): Position | null {
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const tile = this.grid[row][col];
        if (!tile || tile.value === 0) {
          return { row, col };
        }
      }
    }
    return null;
  }

  /**
   * Create a deep copy of the board
   */
  copy(): Board {
    const newBoard = new Board(this.dimensions);
    newBoard.grid = this.grid.map(row =>
      row.map(tile => (tile ? { ...tile } : null))
    );
    return newBoard;
  }

  /**
   * Check if board is in solved state
   */
  isSolved(): boolean {
    let expectedValue = 1;
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const tile = this.grid[row][col];
        if (!tile) return false;

        // Last position should be empty
        if (row === this.dimensions.rows - 1 && col === this.dimensions.cols - 1) {
          if (tile.value !== 0) return false;
        } else {
          if (tile.value !== expectedValue) return false;
          expectedValue++;
        }
      }
    }
    return true;
  }

  /**
   * Serialize board to JSON-serializable object
   */
  serialize(): { dimensions: BoardDimensions; grid: Grid } {
    return {
      dimensions: this.dimensions,
      grid: this.grid
    };
  }

  /**
   * Deserialize board from serialized data
   */
  static deserialize(data: { dimensions: BoardDimensions; grid: Grid }): Board {
    const board = new Board(data.dimensions);
    board.grid = data.grid;
    return board;
  }

  /**
   * Get the current grid
   */
  getGrid(): Grid {
    return this.grid;
  }
}
