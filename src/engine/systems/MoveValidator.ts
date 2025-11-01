/**
 * MoveValidator - Comprehensive move validation system
 * Supports multiple rule sets with extensible validation
 */

import type { Move, MoveContext, ValidationResult, ValidationError } from '../types';
import type { Board } from './Board';

/**
 * Custom validation rule
 */
export type ValidationRule = (move: Move, context: MoveContext) => ValidationResult;

/**
 * Validation configuration
 */
export interface ValidationConfig {
  rules: ValidationRule[];
  stopOnFirstError?: boolean;
}

/**
 * Move context for validation
 */
export interface MoveContext {
  board: Board;
  allMoves?: Move[];
  gameState?: any;
}

/**
 * MoveValidator - Validates moves against configurable rule sets
 * Uses strategy pattern for extensible validation logic
 */
export class MoveValidator {
  private board: Board;
  private rules: ValidationRule[];
  private stopOnFirstError: boolean;

  constructor(board: Board, config?: ValidationConfig) {
    this.board = board;
    this.rules = config?.rules || [];
    this.stopOnFirstError = config?.stopOnFirstError || false;
  }

  /**
   * Validate a move against all configured rules
   */
  validateMove(move: Move, context?: Partial<MoveContext>): ValidationResult {
    const fullContext: MoveContext = {
      board: this.board,
      ...context
    };

    const errors: ValidationError[] = [];

    // Run built-in validations first
    const basicValidation = this.validateBasicRules(move, fullContext);
    if (!basicValidation.isValid) {
      errors.push(...basicValidation.errors);
      if (this.stopOnFirstError) {
        return { isValid: false, errors };
      }
    }

    // Run custom rules
    for (const rule of this.rules) {
      const result = rule(move, fullContext);
      if (!result.isValid) {
        errors.push(...result.errors);
        if (this.stopOnFirstError) {
          break;
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Built-in validation rules for sliding puzzle
   */
  private validateBasicRules(move: Move, context: MoveContext): ValidationResult {
    const errors: ValidationError[] = [];

    // Check bounds
    if (!context.board.isValidPosition(move.from)) {
      errors.push({
        code: 'SOURCE_OUT_OF_BOUNDS',
        message: 'Source position is outside board boundaries',
        move
      });
    }

    if (!context.board.isValidPosition(move.to)) {
      errors.push({
        code: 'DEST_OUT_OF_BOUNDS',
        message: 'Destination position is outside board boundaries',
        move
      });
    }

    // If we have bounds errors, stop here
    if (errors.length > 0) {
      return { isValid: false, errors };
    }

    // Check if tile exists at source
    const sourceTile = context.board.getTileAt(move.from);
    if (!sourceTile) {
      errors.push({
        code: 'NO_TILE',
        message: 'No tile at source position',
        move
      });
    }

    // Check adjacency for sliding puzzle
    if (move.type === 'slide') {
      if (!this.isAdjacent(move.from, move.to)) {
        errors.push({
          code: 'NON_ADJACENT',
          message: 'Tiles must be adjacent to move',
          move
        });
      }

      // For sliding puzzle, destination should be empty
      const destTile = context.board.getTileAt(move.to);
      if (destTile && destTile.value !== 0) {
        errors.push({
          code: 'INVALID_SLIDE',
          message: 'Sliding puzzle requires empty space at destination',
          move
        });
      }
    }

    // Check if destination has tile for non-slide moves
    if (move.type !== 'slide') {
      const destTile = context.board.getTileAt(move.to);
      if (!destTile) {
        errors.push({
          code: 'NO_DESTINATION',
          message: 'Destination position is empty',
          move
        });
      }
    }

    // Validate move type
    if (!this.isValidMoveType(move.type)) {
      errors.push({
        code: 'INVALID_MOVE_TYPE',
        message: `Invalid move type: ${move.type}`,
        move
      });
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check if two positions are adjacent (orthogonally)
   */
  private isAdjacent(pos1: any, pos2: any): boolean {
    const rowDiff = Math.abs(pos1.row - pos2.row);
    const colDiff = Math.abs(pos1.col - pos2.col);

    // Adjacent if exactly one position differs by 1
    return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
  }

  /**
   * Check if move type is valid
   */
  private isValidMoveType(type: string): boolean {
    const validTypes = ['slide', 'swap', 'rotate', 'remove', 'custom'];
    return validTypes.includes(type);
  }

  /**
   * Simulate a move without applying it to the board
   */
  simulateMove(move: Move, context?: Partial<MoveContext>): Board | null {
    const validation = this.validateMove(move, context);
    if (!validation.isValid) {
      return null;
    }

    const boardCopy = this.board.copy();

    // Apply move based on type
    switch (move.type) {
      case 'slide':
        this.applySlideMove(boardCopy, move);
        break;
      case 'swap':
        this.applySwapMove(boardCopy, move);
        break;
      default:
        return null;
    }

    return boardCopy;
  }

  /**
   * Apply a slide move to the board
   */
  private applySlideMove(board: Board, move: Move): void {
    const tile = board.getTileAt(move.from);
    if (!tile) return;

    board.setTileAt(move.from, null);
    board.setTileAt(move.to, tile);
  }

  /**
   * Apply a swap move to the board
   */
  private applySwapMove(board: Board, move: Move): void {
    const sourceTile = board.getTileAt(move.from);
    const destTile = board.getTileAt(move.to);
    if (!sourceTile || !destTile) return;

    board.setTileAt(move.from, destTile);
    board.setTileAt(move.to, sourceTile);
  }

  /**
   * Get all valid moves for the current board state
   */
  getValidMoves(context?: Partial<MoveContext>): Move[] {
    const validMoves: Move[] = [];

    // Find empty space for sliding puzzle
    const emptyPos = this.board.findEmptyPosition();
    if (!emptyPos) {
      return validMoves;
    }

    // Get neighbors of empty space
    const neighbors = this.board.getNeighbors(emptyPos);

    // Each neighbor can slide into the empty space
    for (const neighbor of neighbors) {
      const neighborTile = this.board.getTileAt(neighbor);
      if (neighborTile && neighborTile.value !== 0) {
        validMoves.push({
          from: neighbor,
          to: emptyPos,
          type: 'slide'
        });
      }
    }

    return validMoves;
  }

  /**
   * Add a custom validation rule
   */
  addRule(rule: ValidationRule): void {
    this.rules.push(rule);
  }

  /**
   * Remove all custom rules
   */
  clearRules(): void {
    this.rules = [];
  }

  /**
   * Get all rules
   */
  getRules(): ValidationRule[] {
    return [...this.rules];
  }

  /**
   * Set configuration
   */
  setConfig(config: ValidationConfig): void {
    this.rules = config.rules;
    this.stopOnFirstError = config.stopOnFirstError || false;
  }
}
