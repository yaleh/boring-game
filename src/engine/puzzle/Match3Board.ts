/**
 * Match3Board - Grid-based tile management system
 * Handles tile placement, movement, and board state for match-3 games
 */

import type {
  Position,
  BoardDimensions,
  PuzzleTile,
  PuzzleGrid,
  TileType,
  TileState,
  SpecialTileType,
  SwapMove
} from './types';
import type { Match } from './types';
import type { GameRules } from './types';

/**
 * Match3Board - Manages tile grid for puzzle games
 * Optimized for match-3 and similar tile-matching games
 */
export class Match3Board {
  private grid: PuzzleGrid;
  public readonly dimensions: BoardDimensions;
  private nextTileId: number = 0;
  private gameRules: GameRules;

  constructor(dimensions: BoardDimensions, rules: GameRules) {
    this.validateDimensions(dimensions);
    this.dimensions = dimensions;
    this.gameRules = rules;
    this.grid = this.createEmptyGrid(dimensions);
  }

  /**
   * Validate board dimensions (8x8 to 20x20 as per requirements)
   */
  private validateDimensions(dimensions: BoardDimensions): void {
    if (dimensions.rows < 8 || dimensions.cols < 8) {
      throw new Error('Board minimum size is 8x8');
    }
    if (dimensions.rows > 20 || dimensions.cols > 20) {
      throw new Error('Board maximum size is 20x20');
    }
    if (dimensions.rows !== dimensions.cols) {
      throw new Error('Board must be square');
    }
  }

  /**
   * Create empty grid
   */
  private createEmptyGrid(dimensions: BoardDimensions): PuzzleGrid {
    return Array(dimensions.rows).fill(null).map(() =>
      Array(dimensions.cols).fill(null)
    );
  }

  /**
   * Get total board size
   */
  get size(): number {
    return this.dimensions.rows * this.dimensions.cols;
  }

  /**
   * Get tile at position
   */
  getTileAt(position: Position): PuzzleTile | null {
    this.validatePosition(position);
    return this.grid[position.row][position.col];
  }

  /**
   * Set tile at position
   */
  setTileAt(position: Position, tile: PuzzleTile | null): void {
    this.validatePosition(position);
    this.grid[position.row][position.col] = tile;
    if (tile) {
      tile.position = { ...position };
    }
  }

  /**
   * Create a new tile with next available ID
   */
  createTile(
    type: TileType,
    position?: Position,
    isSpecial: boolean = false,
    specialType?: SpecialTileType
  ): PuzzleTile {
    const tile: PuzzleTile = {
      id: this.nextTileId++,
      type: isSpecial ? 'special' : type,
      value: 0,
      state: 'normal',
      position: position || { row: 0, col: 0 },
      specialType: isSpecial ? specialType : undefined
    };
    return tile;
  }

  /**
   * Initialize board with random tiles
   */
  initializeBoard(tileTypes: TileType[]): void {
    this.grid = this.createEmptyGrid(this.dimensions);

    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const position = { row, col };
        const type = this.getRandomTileType(tileTypes);
        const tile = this.createTile(type, position);
        this.setTileAt(position, tile);
      }
    }
  }

  /**
   * Get random tile type (weighted selection possible)
   */
  private getRandomTileType(tileTypes: TileType[]): TileType {
    const randomIndex = Math.floor(Math.random() * tileTypes.length);
    return tileTypes[randomIndex];
  }

  /**
   * Check if position is within bounds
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
   * Check if position is empty
   */
  isEmpty(position: Position): boolean {
    const tile = this.getTileAt(position);
    return tile === null;
  }

  /**
   * Get all positions
   */
  getAllPositions(): Position[] {
    const positions: Position[] = [];
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        positions.push({ row, col });
      }
    }
    return positions;
  }

  /**
   * Get tiles of specific type
   */
  getTilesByType(type: TileType): PuzzleTile[] {
    const tiles: PuzzleTile[] = [];
    this.forEachTile((tile) => {
      if (tile && tile.type === type) {
        tiles.push(tile);
      }
    });
    return tiles;
  }

  /**
   * Execute callback for each tile
   */
  forEachTile(callback: (tile: PuzzleTile | null, position: Position) => void): void {
    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const position = { row, col };
        callback(this.grid[row][col], position);
      }
    }
  }

  /**
   * Get empty positions
   */
  getEmptyPositions(): Position[] {
    const empty: Position[] = [];
    this.forEachTile((tile, position) => {
      if (!tile) {
        empty.push(position);
      }
    });
    return empty;
  }

  /**
   * Swap two tiles
   */
  swapTiles(pos1: Position, pos2: Position): void {
    this.validatePosition(pos1);
    this.validatePosition(pos2);

    const tile1 = this.getTileAt(pos1);
    const tile2 = this.getTileAt(pos2);

    this.setTileAt(pos1, tile2);
    this.setTileAt(pos2, tile1);
  }

  /**
   * Check if two positions are adjacent
   */
  areAdjacent(pos1: Position, pos2: Position): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);

    // Adjacent if exactly one position differs by 1
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * Check if position has blocked cell (for level-specific blocks)
   */
  isBlocked(position: Position, blockedCells?: Position[]): boolean {
    if (!blockedCells) return false;
    return blockedCells.some(blocked =>
      blocked.row === position.row && blocked.col === position.col
    );
  }

  /**
   * Apply gravity - tiles fall down to fill empty spaces
   */
  applyGravity(blockedCells?: Position[]): void {
    for (let col = 0; col < this.dimensions.cols; col++) {
      let writeIndex = 0;

      for (let row = 0; row < this.dimensions.rows; row++) {
        const position = { row, col };
        const tile = this.getTileAt(position);

        if (tile && !this.isBlocked(position, blockedCells)) {
          if (writeIndex !== row) {
            this.setTileAt({ row: writeIndex, col }, tile);
            this.setTileAt(position, null);
          }
          writeIndex++;
        }
      }
    }
  }

  /**
   * Spawn new tiles at the top to fill empty spaces
   */
  spawnTiles(tileTypes: TileType[], blockedCells?: Position[]): void {
    for (let col = 0; col < this.dimensions.cols; col++) {
      for (let row = 0; row < this.dimensions.rows; row++) {
        const position = { row, col };

        if (this.isEmpty(position) && !this.isBlocked(position, blockedCells)) {
          const type = this.getRandomTileType(tileTypes);
          const tile = this.createTile(type, position);
          tile.fallDistance = row;
          this.setTileAt(position, tile);
        }
      }
    }
  }

  /**
   * Find all possible valid swaps
   */
  findValidSwaps(): SwapMove[] {
    const validSwaps: SwapMove[] = [];

    for (let row = 0; row < this.dimensions.rows; row++) {
      for (let col = 0; col < this.dimensions.cols; col++) {
        const position = { row, col };

        // Try swapping with right neighbor
        if (col < this.dimensions.cols - 1) {
          const rightPos = { row, col: col + 1 };
          if (this.areAdjacent(position, rightPos)) {
            this.swapTiles(position, rightPos);
            const hasMatch = this.hasAnyMatches();
            this.swapTiles(position, rightPos);

            if (hasMatch) {
              validSwaps.push({
                from: position,
                to: rightPos,
                createsMatch: true
              });
            }
          }
        }

        // Try swapping with bottom neighbor
        if (row < this.dimensions.rows - 1) {
          const bottomPos = { row: row + 1, col };
          if (this.areAdjacent(position, bottomPos)) {
            this.swapTiles(position, bottomPos);
            const hasMatch = this.hasAnyMatches();
            this.swapTiles(position, bottomPos);

            if (hasMatch) {
              validSwaps.push({
                from: position,
                to: bottomPos,
                createsMatch: true
              });
            }
          }
        }
      }
    }

    return validSwaps;
  }

  /**
   * Check if board has any matches
   */
  hasAnyMatches(): boolean {
    const matches = this.findAllMatches();
    return matches.length > 0;
  }

  /**
   * Find all matches on board
   */
  findAllMatches(): Match[] {
    const matches: Match[] = [];

    // Find horizontal matches
    for (let row = 0; row < this.dimensions.rows; row++) {
      let matchStart = 0;
      let matchType: TileType | undefined;

      for (let col = 0; col <= this.dimensions.cols; col++) {
        const currentTile = col < this.dimensions.cols
          ? this.getTileAt({ row, col })
          : null;

        const currentType = currentTile?.type;

        if (col === 0) {
          matchType = currentType;
        } else if (currentType !== matchType) {
          // Match ended
          const matchLength = col - matchStart;
          if (matchType && matchLength >= 3) {
            const tiles: Position[] = [];
            for (let i = matchStart; i < col; i++) {
              tiles.push({ row, col: i });
            }
            matches.push({
              tiles,
              type: 'horizontal',
              direction: 'horizontal',
              length: matchLength,
              tileType: matchType
            });
          }

          // Start new match
          matchStart = col;
          matchType = currentType;
        }
      }
    }

    // Find vertical matches
    for (let col = 0; col < this.dimensions.cols; col++) {
      let matchStart = 0;
      let matchType: TileType | undefined;

      for (let row = 0; row <= this.dimensions.rows; row++) {
        const currentTile = row < this.dimensions.rows
          ? this.getTileAt({ row, col })
          : null;

        const currentType = currentTile?.type;

        if (row === 0) {
          matchType = currentType;
        } else if (currentType !== matchType) {
          // Match ended
          const matchLength = row - matchStart;
          if (matchType && matchLength >= 3) {
            const tiles: Position[] = [];
            for (let i = matchStart; i < row; i++) {
              tiles.push({ row: i, col });
            }
            matches.push({
              tiles,
              type: 'vertical',
              direction: 'vertical',
              length: matchLength,
              tileType: matchType
            });
          }

          // Start new match
          matchStart = row;
          matchType = currentType;
        }
      }
    }

    return matches;
  }

  /**
   * Mark tiles as matched
   */
  markMatchedTiles(matches: Match[]): void {
    for (const match of matches) {
      for (const position of match.tiles) {
        const tile = this.getTileAt(position);
        if (tile) {
          tile.isMatched = true;
          tile.state = 'matched';
        }
      }
    }
  }

  /**
   * Clear matched tiles
   */
  clearMatchedTiles(matches: Match[]): number {
    let clearedCount = 0;

    for (const match of matches) {
      for (const position of match.tiles) {
        const tile = this.getTileAt(position);
        if (tile) {
          this.setTileAt(position, null);
          clearedCount++;
        }
      }
    }

    return clearedCount;
  }

  /**
   * Get tiles to clear for special tile creation
   */
  getTilesForSpecialCreation(match: Match): Position[] {
    const centerIndex = Math.floor(match.tiles.length / 2);
    return [match.tiles[centerIndex]];
  }

  /**
   * Create special tile at position
   */
  createSpecialTile(position: Position, match: Match): PuzzleTile | null {
    const baseType = match.tileType || 'red';

    // Create bomb for L-shape or T-shape matches
    if (match.type === 'L-shape' || match.type === 'T-shape') {
      const specialTile = this.createTile(baseType, position, true, 'bomb');
      return specialTile;
    }

    // Create rainbow for match >= 5 (check this BEFORE line tiles)
    if (match.length >= 5) {
      const specialTile = this.createTile('special', position, true, 'rainbow');
      return specialTile;
    }

    // Create line tile for straight matches >= 4
    if (match.length >= 4) {
      const specialType = match.direction === 'horizontal' ? 'lineHorizontal' : 'lineVertical';
      const specialTile = this.createTile(baseType, position, true, specialType);
      return specialTile;
    }

    return null;
  }

  /**
   * Update tile state
   */
  setTileState(position: Position, state: TileState): void {
    const tile = this.getTileAt(position);
    if (tile) {
      tile.state = state;
    }
  }

  /**
   * Create deep copy of board
   */
  copy(): Match3Board {
    const newBoard = new Match3Board(
      { ...this.dimensions },
      { ...this.gameRules }
    );
    newBoard.nextTileId = this.nextTileId;
    newBoard.grid = this.grid.map(row =>
      row.map(tile => (tile ? { ...tile, position: { ...tile.position } } : null))
    );
    return newBoard;
  }

  /**
   * Get current grid
   */
  getGrid(): PuzzleGrid {
    return this.grid;
  }

  /**
   * Get all tiles as array
   */
  getAllTiles(): PuzzleTile[] {
    const tiles: PuzzleTile[] = [];
    this.forEachTile((tile) => {
      if (tile) tiles.push(tile);
    });
    return tiles;
  }

  /**
   * Check if board is fully populated
   */
  isFull(): boolean {
    return this.getEmptyPositions().length === 0;
  }

  /**
   * Remove tile at position
   */
  removeTileAt(position: Position): void {
    this.validatePosition(position);
    this.grid[position.row][position.col] = null;
  }

  /**
   * Get board statistics
   */
  getStats(): {
    totalTiles: number;
    emptyPositions: number;
    tilesByType: Record<TileType, number>;
  } {
    const tilesByType: Record<TileType, number> = {
      red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, special: 0
    };

    let totalTiles = 0;

    this.forEachTile((tile) => {
      if (tile) {
        totalTiles++;
        tilesByType[tile.type]++;
      }
    });

    return {
      totalTiles,
      emptyPositions: this.size - totalTiles,
      tilesByType
    };
  }

  /**
   * Serialize board state
   */
  serialize(): { dimensions: BoardDimensions; grid: PuzzleGrid; nextTileId: number } {
    return {
      dimensions: this.dimensions,
      grid: this.grid,
      nextTileId: this.nextTileId
    };
  }

  /**
   * Deserialize board state
   */
  static deserialize(data: { dimensions: BoardDimensions; grid: PuzzleGrid; nextTileId: number }, rules: GameRules): Match3Board {
    const board = new Match3Board(data.dimensions, rules);
    board.nextTileId = data.nextTileId;
    board.grid = data.grid;
    return board;
  }
}
