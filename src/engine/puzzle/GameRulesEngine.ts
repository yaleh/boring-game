/**
 * GameRulesEngine - Core game logic and validation
 * Handles move validation, match detection, and win/lose conditions
 */

import type {
  Position,
  SwapMove,
  Match,
  MatchType,
  MatchDirection,
  PuzzleTile,
  PuzzleGrid,
  GameRules,
  PuzzleValidationResult,
  PuzzleValidationError,
  ComboChain
} from './types';
import type { Match3Board } from './Match3Board';
import type { TileSystem } from './TileSystem';

/**
 * GameRulesEngine - Validates moves and detects matches
 */
export class GameRulesEngine {
  private rules: GameRules;
  private tileSystem: TileSystem;

  constructor(rules: GameRules, tileSystem: TileSystem) {
    this.rules = rules;
    this.tileSystem = tileSystem;
  }

  /**
   * Update rules configuration
   */
  updateRules(rules: GameRules): void {
    this.rules = { ...rules };
  }

  /**
   * Get current rules
   */
  getRules(): GameRules {
    return { ...this.rules };
  }

  /**
   * Validate a swap move
   */
  validateSwapMove(move: SwapMove, board: Match3Board): PuzzleValidationResult {
    const errors: PuzzleValidationError[] = [];

    // Check bounds
    if (!board.isValidPosition(move.from)) {
      errors.push({
        code: 'SOURCE_OUT_OF_BOUNDS',
        message: 'Source position is outside board boundaries',
        position: move.from
      });
    }

    if (!board.isValidPosition(move.to)) {
      errors.push({
        code: 'DEST_OUT_OF_BOUNDS',
        message: 'Destination position is outside board boundaries',
        position: move.to
      });
    }

    if (errors.length > 0) {
      return { isValid: false, errors };
    }

    // Check adjacency
    if (!board.areAdjacent(move.from, move.to)) {
      errors.push({
        code: 'NON_ADJACENT',
        message: 'Tiles must be adjacent to swap',
        position: move.from
      });
    }

    // Check if tiles exist
    const sourceTile = board.getTileAt(move.from);
    const destTile = board.getTileAt(move.to);

    if (!sourceTile) {
      errors.push({
        code: 'NO_SOURCE_TILE',
        message: 'No tile at source position',
        position: move.from
      });
    }

    if (!destTile) {
      errors.push({
        code: 'NO_DEST_TILE',
        message: 'No tile at destination position',
        position: move.to
      });
    }

    if (errors.length > 0) {
      return { isValid: false, errors };
    }

    // Check if move creates a match
    const tempBoard = board.copy();
    tempBoard.swapTiles(move.from, move.to);
    const matches = tempBoard.findAllMatches();

    if (matches.length === 0) {
      errors.push({
        code: 'NO_MATCH_CREATED',
        message: 'Swap must create a match of 3 or more tiles',
        move
      });
    }

    const suggestedMoves = errors.length === 0 ? undefined : this.getSuggestedMoves(board);

    return {
      isValid: errors.length === 0,
      errors,
      suggestedMoves
    };
  }

  /**
   * Get suggested valid moves
   */
  getSuggestedMoves(board: Match3Board): SwapMove[] {
    return board.findValidSwaps();
  }

  /**
   * Apply move and return resulting matches
   */
  applyMove(move: SwapMove, board: Match3Board): {
    matches: Match[];
    specialTilesCreated: Position[];
  } {
    // Perform the swap
    board.swapTiles(move.from, move.to);

    // Find matches
    const matches = board.findAllMatches();

    // Mark matched tiles
    board.markMatchedTiles(matches);

    // Clear matched tiles
    board.clearMatchedTiles(matches);

    // Apply gravity
    board.applyGravity();

    // Spawn new tiles
    board.spawnTiles(['red', 'blue', 'green', 'yellow', 'purple', 'orange']);

    // Check for cascade matches
    let cascadeMatches = board.findAllMatches();
    let totalMatches = [...matches];
    let specialTilesCreated: Position[] = [];

    if (this.rules.cascadeEnabled) {
      while (cascadeMatches.length > 0) {
        // Process cascade matches
        for (const match of cascadeMatches) {
          const specialTile = board.createSpecialTile(match.tiles[0], match);
          if (specialTile) {
            specialTilesCreated.push(match.tiles[0]);
          }
        }

        board.markMatchedTiles(cascadeMatches);
        board.clearMatchedTiles(cascadeMatches);
        board.applyGravity();
        board.spawnTiles(['red', 'blue', 'green', 'yellow', 'purple', 'orange']);

        totalMatches = [...totalMatches, ...cascadeMatches];
        cascadeMatches = board.findAllMatches();
      }
    }

    return {
      matches: totalMatches,
      specialTilesCreated
    };
  }

  /**
   * Find all matches on board
   */
  findMatches(board: Match3Board): Match[] {
    return board.findAllMatches();
  }

  /**
   * Check for complex match patterns (L-shape, T-shape, cross)
   */
  findComplexMatches(board: Match3Board): Match[] {
    const matches: Match[] = [];
    const grid = board.getGrid();

    // Check for L-shape and T-shape matches
    for (let row = 1; row < board.dimensions.rows - 1; row++) {
      for (let col = 1; col < board.dimensions.cols - 1; col++) {
        const center = grid[row][col];
        if (!center) continue;

        const horizontal = this.findHorizontalMatch(board, { row, col });
        const vertical = this.findVerticalMatch(board, { row, col });

        // Check for L-shape
        if (horizontal && vertical) {
          if (horizontal.length >= 3 && vertical.length >= 3) {
            const allTiles = [...horizontal.tiles, ...vertical.tiles];
            const uniqueTiles = this.removeDuplicates(allTiles);

            matches.push({
              tiles: uniqueTiles,
              type: 'L-shape',
              length: uniqueTiles.length,
              tileType: center.type
            });
          }
        }

        // Check for T-shape
        if (horizontal && vertical) {
          const horizontalLong = horizontal.length >= 5;
          const verticalLong = vertical.length >= 5;

          if ((horizontalLong && vertical.length >= 3) || (verticalLong && horizontal.length >= 3)) {
            const allTiles = [...horizontal.tiles, ...vertical.tiles];
            const uniqueTiles = this.removeDuplicates(allTiles);

            matches.push({
              tiles: uniqueTiles,
              type: 'T-shape',
              length: uniqueTiles.length,
              tileType: center.type
            });
          }
        }
      }
    }

    return matches;
  }

  /**
   * Find horizontal match starting from position
   */
  private findHorizontalMatch(board: Match3Board, center: Position): Match | null {
    const tile = board.getTileAt(center);
    if (!tile || tile.type === 'special') return null;

    const tiles: Position[] = [{ ...center }];

    // Extend left
    for (let col = center.col - 1; col >= 0; col--) {
      const currentTile = board.getTileAt({ row: center.row, col });
      if (currentTile && currentTile.type === tile.type) {
        tiles.unshift({ row: center.row, col });
      } else {
        break;
      }
    }

    // Extend right
    for (let col = center.col + 1; col < board.dimensions.cols; col++) {
      const currentTile = board.getTileAt({ row: center.row, col });
      if (currentTile && currentTile.type === tile.type) {
        tiles.push({ row: center.row, col });
      } else {
        break;
      }
    }

    if (tiles.length >= 3) {
      return {
        tiles,
        type: 'horizontal',
        direction: 'horizontal',
        length: tiles.length,
        tileType: tile.type
      };
    }

    return null;
  }

  /**
   * Find vertical match starting from position
   */
  private findVerticalMatch(board: Match3Board, center: Position): Match | null {
    const tile = board.getTileAt(center);
    if (!tile || tile.type === 'special') return null;

    const tiles: Position[] = [{ ...center }];

    // Extend up
    for (let row = center.row - 1; row >= 0; row--) {
      const currentTile = board.getTileAt({ row, col: center.col });
      if (currentTile && currentTile.type === tile.type) {
        tiles.unshift({ row, col: center.col });
      } else {
        break;
      }
    }

    // Extend down
    for (let row = center.row + 1; row < board.dimensions.rows; row++) {
      const currentTile = board.getTileAt({ row, col: center.col });
      if (currentTile && currentTile.type === tile.type) {
        tiles.push({ row, col: center.col });
      } else {
        break;
      }
    }

    if (tiles.length >= 3) {
      return {
        tiles,
        type: 'vertical',
        direction: 'vertical',
        length: tiles.length,
        tileType: tile.type
      };
    }

    return null;
  }

  /**
   * Remove duplicate positions from array
   */
  private removeDuplicates(positions: Position[]): Position[] {
    const seen = new Set<string>();
    const unique: Position[] = [];

    for (const pos of positions) {
      const key = `${pos.row}-${pos.col}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(pos);
      }
    }

    return unique;
  }

  /**
   * Detect combo chain
   */
  detectComboChain(matches: Match[][], currentChain: number): ComboChain {
    let maxChainLevel = currentChain;

    for (const cascade of matches) {
      if (cascade.length > 0) {
        maxChainLevel++;
      }
    }

    const comboScore = this.calculateComboScore(maxChainLevel);

    return {
      level: maxChainLevel,
      matches: matches.flat(),
      scoreBonus: comboScore
    };
  }

  /**
   * Calculate combo score
   */
  private calculateComboScore(chainLevel: number): number {
    // Exponential growth for combos
    return Math.pow(2, chainLevel - 1);
  }

  /**
   * Check win condition
   */
  checkWinCondition(
    objectives: any[],
    score: number,
    movesRemaining: number
  ): boolean {
    return objectives.every(obj => {
      switch (obj.type) {
        case 'score':
          return score >= obj.target;
        case 'clear_tiles':
          return obj.current >= obj.target;
        case 'survive_moves':
          return movesRemaining >= 0; // Just need to not run out of moves
        default:
          return false;
      }
    });
  }

  /**
   * Check lose condition
   */
  checkLoseCondition(
    movesRemaining: number,
    timeRemaining?: number
  ): boolean {
    if (movesRemaining <= 0) {
      return true;
    }

    if (timeRemaining !== undefined && timeRemaining <= 0) {
      return true;
    }

    return false;
  }

  /**
   * Check if no moves are available
   */
  checkNoMovesAvailable(board: Match3Board): boolean {
    const validSwaps = board.findValidSwaps();
    return validSwaps.length === 0;
  }

  /**
   * Shuffle board if no moves available
   */
  shuffleBoard(
    board: Match3Board,
    tileTypes: string[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange']
  ): void {
    const tiles: PuzzleTile[] = [];
    board.forEachTile((tile) => {
      if (tile) tiles.push(tile);
    });

    // Fisher-Yates shuffle
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }

    // Reassign shuffled tiles to random positions
    const positions = board.getAllPositions();
    for (let i = 0; i < tiles.length; i++) {
      const randomPos = positions[Math.floor(Math.random() * positions.length)];
      board.setTileAt(randomPos, tiles[i]);
    }

    // Ensure no matches exist after shuffle
    let attempts = 0;
    while (board.hasAnyMatches() && attempts < 10) {
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
      attempts++;
    }
  }

  /**
   * Get potential matches for a position
   */
  getPotentialMatches(position: Position, board: Match3Board): Match[] {
    const tile = board.getTileAt(position);
    if (!tile) return [];

    const matches: Match[] = [];
    const tempBoard = board.copy();

    // Try swapping with right
    if (position.col < board.dimensions.cols - 1) {
      const rightPos = { row: position.row, col: position.col + 1 };
      tempBoard.swapTiles(position, rightPos);
      const rightMatches = tempBoard.findAllMatches();
      if (rightMatches.length > 0) {
        matches.push(...rightMatches);
      }
      tempBoard.swapTiles(position, rightPos);
    }

    // Try swapping with left
    if (position.col > 0) {
      const leftPos = { row: position.row, col: position.col - 1 };
      tempBoard.swapTiles(position, leftPos);
      const leftMatches = tempBoard.findAllMatches();
      if (leftMatches.length > 0) {
        matches.push(...leftMatches);
      }
      tempBoard.swapTiles(position, leftPos);
    }

    // Try swapping with up
    if (position.row > 0) {
      const upPos = { row: position.row - 1, col: position.col };
      tempBoard.swapTiles(position, upPos);
      const upMatches = tempBoard.findAllMatches();
      if (upMatches.length > 0) {
        matches.push(...upMatches);
      }
      tempBoard.swapTiles(position, upPos);
    }

    // Try swapping with down
    if (position.row < board.dimensions.rows - 1) {
      const downPos = { row: position.row + 1, col: position.col };
      tempBoard.swapTiles(position, downPos);
      const downMatches = tempBoard.findAllMatches();
      if (downMatches.length > 0) {
        matches.push(...downMatches);
      }
      tempBoard.swapTiles(position, downPos);
    }

    return matches;
  }

  /**
   * Calculate match quality score
   */
  calculateMatchQuality(matches: Match[]): number {
    let score = 0;

    for (const match of matches) {
      // Base score for match length
      score += match.length * 10;

      // Bonus for longer matches
      if (match.length >= 4) {
        score += (match.length - 3) * 20;
      }

      // Bonus for special match types
      switch (match.type) {
        case 'L-shape':
        case 'T-shape':
          score += 50;
          break;
        case 'cross':
          score += 100;
          break;
      }
    }

    return score;
  }

  /**
   * Simulate cascade matches
   */
  simulateCascade(board: Match3Board): {
    totalMatches: Match[];
    cascadeLevels: number;
  } {
    const totalMatches: Match[] = [];
    let cascadeLevels = 0;
    let currentBoard = board.copy();

    while (true) {
      const matches = currentBoard.findAllMatches();
      if (matches.length === 0) break;

      totalMatches.push(...matches);
      currentBoard.clearMatchedTiles(matches);
      currentBoard.applyGravity();
      currentBoard.spawnTiles(['red', 'blue', 'green', 'yellow', 'purple', 'orange']);

      cascadeLevels++;
    }

    return {
      totalMatches,
      cascadeLevels
    };
  }
}
