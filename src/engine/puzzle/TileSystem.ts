/**
 * TileSystem - Manages tile states, properties, and behaviors
 * Handles tile selection, animations, and special tile activation
 */

import type {
  PuzzleTile,
  Position,
  TileType,
  TileState,
  SpecialTileType,
  Match
} from './types';

/**
 * Tile configuration
 */
export interface TileConfig {
  types: TileType[];
  specialTileThreshold: number;
  animationDurations: {
    selection: number;
    match: number;
    fall: number;
    special: number;
  };
  colors: Record<TileType, string>;
  sprites: Record<TileType | SpecialTileType, string>;
}

/**
 * TileSystem - Manages tile lifecycle and interactions
 */
export class TileSystem {
  private config: TileConfig;
  private selectedTile: PuzzleTile | null = null;
  private matchAnimations: Map<number, AnimationState> = new Map();

  constructor(config: TileConfig) {
    this.config = config;
  }

  /**
   * Create a new tile
   */
  createTile(
    id: number,
    type: TileType,
    position: Position,
    isSpecial: boolean = false,
    specialType?: SpecialTileType
  ): PuzzleTile {
    const tile: PuzzleTile = {
      id,
      type: isSpecial ? 'special' : type,
      value: 0,
      state: 'normal',
      position: { ...position },
      specialType,
      animationProgress: 0,
      isMatched: false,
      comboMultiplier: 1,
      fallDistance: 0
    };

    return tile;
  }

  /**
   * Select a tile
   */
  selectTile(tile: PuzzleTile): PuzzleTile {
    if (this.selectedTile) {
      this.deselectTile();
    }

    this.selectedTile = tile;
    tile.state = 'selected';
    return tile;
  }

  /**
   * Deselect current tile
   */
  deselectTile(): PuzzleTile | null {
    if (this.selectedTile) {
      this.selectedTile.state = 'normal';
      const tile = this.selectedTile;
      this.selectedTile = null;
      return tile;
    }
    return null;
  }

  /**
   * Get currently selected tile
   */
  getSelectedTile(): PuzzleTile | null {
    return this.selectedTile;
  }

  /**
   * Mark tiles as matched
   */
  markAsMatched(tiles: PuzzleTile[]): void {
    for (const tile of tiles) {
      tile.isMatched = true;
      tile.state = 'matched';
      tile.animationProgress = 0;
    }
  }

  /**
   * Clear matched flags from tiles
   */
  clearMatched(tiles: PuzzleTile[]): void {
    for (const tile of tiles) {
      tile.isMatched = false;
      if (tile.state === 'matched') {
        tile.state = 'normal';
      }
      tile.animationProgress = 0;
    }
  }

  /**
   * Update tile fall animation
   */
  updateFall(tile: PuzzleTile, deltaTime: number): boolean {
    if (tile.state !== 'falling') return false;

    tile.animationProgress = Math.min(
      1,
      (tile.animationProgress || 0) + deltaTime / this.config.animationDurations.fall
    );

    return tile.animationProgress >= 1;
  }

  /**
   * Update tile match animation
   */
  updateMatch(tile: PuzzleTile, deltaTime: number): boolean {
    if (tile.state !== 'matched') return false;

    tile.animationProgress = Math.min(
      1,
      (tile.animationProgress || 0) + deltaTime / this.config.animationDurations.match
    );

    return tile.animationProgress >= 1;
  }

  /**
   * Check if tile can be selected
   */
  canSelect(tile: PuzzleTile): boolean {
    return tile.state === 'normal' && !tile.isMatched;
  }

  /**
   * Check if tile can match with another tile
   */
  canMatch(tile1: PuzzleTile, tile2: PuzzleTile): boolean {
    // Special tiles can match with any tile
    if (tile1.specialType === 'rainbow' || tile2.specialType === 'rainbow') {
      return true;
    }

    // Same type tiles can match
    return tile1.type === tile2.type;
  }

  /**
   * Activate special tile effect
   */
  activateSpecialTile(
    tile: PuzzleTile,
    board: any,
    matches: Match[]
  ): Position[] {
    const positions: Position[] = [];

    if (!tile.specialType) {
      return positions;
    }

    switch (tile.specialType) {
      case 'bomb':
        // Clear 3x3 area around bomb
        const { row, col } = tile.position;
        for (let r = row - 1; r <= row + 1; r++) {
          for (let c = col - 1; c <= col + 1; c++) {
            const pos = { row: r, col: c };
            if (board.isValidPosition(pos)) {
              positions.push(pos);
            }
          }
        }
        break;

      case 'lineHorizontal':
        // Clear entire row
        for (let c = 0; c < board.dimensions.cols; c++) {
          positions.push({ row: tile.position.row, col: c });
        }
        break;

      case 'lineVertical':
        // Clear entire column
        for (let r = 0; r < board.dimensions.rows; r++) {
          positions.push({ row: r, col: tile.position.col });
        }
        break;

      case 'rainbow':
        // Clear all tiles of matched type
        const matchType = matches.find(m => m.tileType)?.tileType || tile.type;
        board.forEachTile((t: PuzzleTile, pos: Position) => {
          if (t && t.type === matchType) {
            positions.push(pos);
          }
        });
        break;

      default:
        // Regular tile - no special effect
        positions.push(tile.position);
    }

    // Clear the special tile itself
    positions.push(tile.position);

    return positions;
  }

  /**
   * Get tiles affected by special tile
   */
  getSpecialTileAffectArea(
    tile: PuzzleTile,
    boardSize: { rows: number; cols: number }
  ): Position[] {
    const positions: Position[] = [];
    const { row, col } = tile.position;

    if (!tile.specialType) {
      return [tile.position];
    }

    switch (tile.specialType) {
      case 'bomb':
        // 3x3 area
        for (let r = row - 1; r <= row + 1; r++) {
          for (let c = col - 1; c <= col + 1; c++) {
            if (r >= 0 && r < boardSize.rows && c >= 0 && c < boardSize.cols) {
              positions.push({ row: r, col: c });
            }
          }
        }
        break;

      case 'lineHorizontal':
        for (let c = 0; c < boardSize.cols; c++) {
          positions.push({ row, col: c });
        }
        break;

      case 'lineVertical':
        for (let r = 0; r < boardSize.rows; r++) {
          positions.push({ row: r, col });
        }
        break;

      case 'rainbow':
        // Entire board
        for (let r = 0; r < boardSize.rows; r++) {
          for (let c = 0; c < boardSize.cols; c++) {
            positions.push({ row: r, col: c });
          }
        }
        break;
    }

    return positions;
  }

  /**
   * Get tile color for rendering
   */
  getTileColor(tile: PuzzleTile): string {
    if (tile.specialType === 'rainbow') {
      return 'rainbow'; // Special rainbow color
    }
    return this.config.colors[tile.type] || this.config.colors.blue;
  }

  /**
   * Get tile sprite name for rendering
   */
  getTileSprite(tile: PuzzleTile): string {
    if (tile.specialType) {
      return this.config.sprites[tile.specialType] || 'tile_special';
    }
    return this.config.sprites[tile.type] || 'tile_normal';
  }

  /**
   * Clone a tile
   */
  cloneTile(tile: PuzzleTile): PuzzleTile {
    return {
      ...tile,
      position: { ...tile.position }
    };
  }

  /**
   * Compare two tiles
   */
  equals(tile1: PuzzleTile, tile2: PuzzleTile): boolean {
    return tile1.id === tile2.id;
  }

  /**
   * Check if tile is in specific state
   */
  isInState(tile: PuzzleTile, state: TileState): boolean {
    return tile.state === state;
  }

  /**
   * Set tile animation progress
   */
  setAnimationProgress(tile: PuzzleTile, progress: number): void {
    tile.animationProgress = Math.max(0, Math.min(1, progress));
  }

  /**
   * Get animation progress for tile
   */
  getAnimationProgress(tile: PuzzleTile): number {
    return tile.animationProgress || 0;
  }

  /**
   * Set tile combo multiplier
   */
  setComboMultiplier(tile: PuzzleTile, multiplier: number): void {
    tile.comboMultiplier = Math.max(1, multiplier);
  }

  /**
   * Set tile fall distance
   */
  setFallDistance(tile: PuzzleTile, distance: number): void {
    tile.fallDistance = Math.max(0, distance);
  }

  /**
   * Update all tile animations
   */
  updateAnimations(tiles: PuzzleTile[], deltaTime: number): {
    completed: PuzzleTile[];
    inProgress: PuzzleTile[];
  } {
    const completed: PuzzleTile[] = [];
    const inProgress: PuzzleTile[] = [];

    for (const tile of tiles) {
      let isComplete = false;

      switch (tile.state) {
        case 'falling':
          isComplete = this.updateFall(tile, deltaTime);
          break;
        case 'matched':
          isComplete = this.updateMatch(tile, deltaTime);
          break;
      }

      if (isComplete) {
        tile.state = 'normal';
        tile.animationProgress = 1;
        completed.push(tile);
      } else if (tile.animationProgress && tile.animationProgress > 0) {
        inProgress.push(tile);
      }
    }

    return { completed, inProgress };
  }

  /**
   * Reset all tiles to normal state
   */
  resetTiles(tiles: PuzzleTile[]): void {
    for (const tile of tiles) {
      tile.state = 'normal';
      tile.isMatched = false;
      tile.animationProgress = 0;
    }
    this.selectedTile = null;
  }

  /**
   * Get all tiles in a specific state
   */
  getTilesInState(tiles: PuzzleTile[], state: TileState): PuzzleTile[] {
    return tiles.filter(tile => tile.state === state);
  }

  /**
   * Get special tiles
   */
  getSpecialTiles(tiles: PuzzleTile[]): PuzzleTile[] {
    return tiles.filter(tile => tile.specialType !== undefined);
  }

  /**
   * Check if tile has special type
   */
  hasSpecialType(tile: PuzzleTile): boolean {
    return tile.specialType !== undefined;
  }

  /**
   * Get tile type including special type
   */
  getEffectiveType(tile: PuzzleTile): TileType | 'special' {
    if (tile.specialType === 'rainbow') {
      return 'special';
    }
    return tile.type;
  }

  /**
   * Create tile from match
   */
  createTileFromMatch(match: Match, position: Position): PuzzleTile {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const baseType = match.tileType || 'red';

    // Determine special type based on match
    if (match.length >= 5) {
      return this.createTile(id, baseType, position, true, 'rainbow');
    } else if (match.length >= 4) {
      const specialType = match.direction === 'horizontal'
        ? 'lineHorizontal'
        : 'lineVertical';
      return this.createTile(id, baseType, position, true, specialType);
    }

    // Regular tile
    return this.createTile(id, baseType, position, false);
  }

  /**
   * Validate tile configuration
   */
  validateConfig(): boolean {
    // Check if all tile types have colors
    for (const type of this.config.types) {
      if (!this.config.colors[type]) {
        console.warn(`Missing color for tile type: ${type}`);
        return false;
      }
    }

    // Check animation durations are positive
    const durations = this.config.animationDurations;
    if (durations.selection <= 0 || durations.match <= 0 ||
        durations.fall <= 0 || durations.special <= 0) {
      console.warn('Animation durations must be positive');
      return false;
    }

    return true;
  }

  /**
   * Get tile statistics
   */
  getTileStats(tiles: PuzzleTile[]): {
    total: number;
    byState: Record<TileState, number>;
    byType: Record<TileType, number>;
    special: number;
  } {
    const byState: Record<TileState, number> = {
      normal: 0, selected: 0, matched: 0, falling: 0, exploding: 0, special: 0
    };

    const byType: Record<TileType, number> = {
      red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, special: 0
    };

    let special = 0;

    for (const tile of tiles) {
      byState[tile.state]++;
      byType[tile.type]++;

      if (tile.specialType) {
        special++;
      }
    }

    return {
      total: tiles.length,
      byState,
      byType,
      special
    };
  }
}

/**
 * Animation state for tracking
 */
interface AnimationState {
  tile: PuzzleTile;
  startTime: number;
  duration: number;
  type: 'fall' | 'match' | 'special';
}
