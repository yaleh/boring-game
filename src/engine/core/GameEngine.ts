/**
 * GameEngine - Core game engine with dependency injection
 * Orchestrates board, validation, history, and event systems
 */

import type {
  GameState,
  Move,
  ActionResult,
  GameStatus,
  ValidationError
} from '../types';
import type { EventEmitter } from './EventEmitter';
import { MoveHistory } from '../systems/MoveHistory';
import { Board } from '../systems/Board';
import { MoveValidator } from '../systems/MoveValidator';

/**
 * Game engine configuration
 */
export interface GameEngineConfig {
  eventEmitter: EventEmitter;
  moveHistory: MoveHistory;
  board: Board;
  validator?: MoveValidator;
}

/**
 * Serialized game state
 */
export interface SerializedGame {
  state: GameState;
  history: any;
  board: any;
}

/**
 * GameEngine - Main orchestration class
 * Implements dependency injection for testability and flexibility
 */
export class GameEngine {
  private eventEmitter: EventEmitter;
  private moveHistory: MoveHistory;
  private board: Board;
  private validator: MoveValidator;
  private gameState: GameState;
  private initialBoardState: any;

  constructor(config: GameEngineConfig) {
    // Validate required dependencies
    this.validateDependencies(config);

    this.eventEmitter = config.eventEmitter;
    this.moveHistory = config.moveHistory;
    this.board = config.board;
    this.validator = config.validator || new MoveValidator(this.board);

    // Initialize game state
    this.gameState = this.initializeGameState();
    this.initialBoardState = this.board.serialize();

    // Emit initialization event
    this.emitEvent('game:initialized', this.gameState);
  }

  /**
   * Validate all required dependencies are provided
   */
  private validateDependencies(config: GameEngineConfig): void {
    if (!config.eventEmitter) {
      throw new Error('Missing required dependency: eventEmitter');
    }
    if (!config.moveHistory) {
      throw new Error('Missing required dependency: moveHistory');
    }
    if (!config.board) {
      throw new Error('Missing required dependency: board');
    }
  }

  /**
   * Initialize game state
   */
  private initializeGameState(): GameState {
    return {
      grid: this.board.getGrid(),
      isWon: this.board.isSolved(),
      moves: 0,
      status: this.board.isSolved() ? 'won' : 'playing',
      timestamp: Date.now()
    };
  }

  /**
   * Make a move in the game
   */
  makeMove(move: Move): ActionResult<GameState> {
    // Validate move
    const validation = this.validator.validateMove(move, {
      board: this.board
    });

    if (!validation.isValid) {
      this.emitEvent('game:move:invalid', { move, errors: validation.errors });
      return {
        success: false,
        errors: validation.errors
      };
    }

    // Apply move
    const newBoard = this.validator.simulateMove(move, {
      board: this.board
    });

    if (!newBoard) {
      return {
        success: false,
        errors: [
          {
            code: 'MOVE_FAILED',
            message: 'Failed to apply move',
            move
          }
        ]
      };
    }

    // Update board
    this.board = newBoard;

    // Update game state
    this.gameState = {
      grid: this.board.getGrid(),
      isWon: this.board.isSolved(),
      moves: this.moveHistory.getMoves().length + 1,
      status: this.board.isSolved() ? 'won' : 'playing',
      timestamp: Date.now()
    };

    // Add to history
    this.moveHistory.addMove(move);

    // Emit events
    this.emitEvent('game:move', this.gameState);
    this.emitEvent('game:state:changed', this.gameState);

    if (this.gameState.isWon) {
      this.emitEvent('game:won', this.gameState);
    }

    return {
      success: true,
      data: this.gameState
    };
  }

  /**
   * Undo the last move
   */
  undo(): ActionResult<GameState> {
    const undoneMove = this.moveHistory.undo();

    if (!undoneMove) {
      return {
        success: false,
        errors: [
          {
            code: 'NO_MOVES',
            message: 'No moves to undo',
            move: {} as Move
          }
        ]
      };
    }

    // Restore board to previous state
    // In a real implementation, you'd store board snapshots
    // For now, we'll reinitialize from initial state and replay moves
    this.restoreBoardFromHistory();

    // Update game state
    this.gameState = {
      grid: this.board.getGrid(),
      isWon: this.board.isSolved(),
      moves: this.moveHistory.getMoves().length,
      status: 'playing',
      timestamp: Date.now()
    };

    this.emitEvent('game:undo', this.gameState);
    this.emitEvent('game:state:changed', this.gameState);

    return {
      success: true,
      data: this.gameState
    };
  }

  /**
   * Redo the last undone move
   */
  redo(): ActionResult<GameState> {
    const redoneMove = this.moveHistory.redo();

    if (!redoneMove) {
      return {
        success: false,
        errors: [
          {
            code: 'NO_MOVES',
            message: 'No moves to redo',
            move: {} as Move
          }
        ]
      };
    }

    // Apply the move
    const newBoard = this.validator.simulateMove(redoneMove, {
      board: this.board
    });

    if (newBoard) {
      this.board = newBoard;
    }

    // Update game state
    this.gameState = {
      grid: this.board.getGrid(),
      isWon: this.board.isSolved(),
      moves: this.moveHistory.getMoves().length,
      status: this.board.isSolved() ? 'won' : 'playing',
      timestamp: Date.now()
    };

    this.emitEvent('game:redo', this.gameState);
    this.emitEvent('game:state:changed', this.gameState);

    if (this.gameState.isWon) {
      this.emitEvent('game:won', this.gameState);
    }

    return {
      success: true,
      data: this.gameState
    };
  }

  /**
   * Reset game to initial state
   */
  reset(): ActionResult<GameState> {
    // Reset board
    this.board = Board.deserialize(this.initialBoardState);

    // Clear history
    this.moveHistory.clear();

    // Reset game state
    this.gameState = this.initializeGameState();

    this.emitEvent('game:reset', this.gameState);
    this.emitEvent('game:state:changed', this.gameState);

    return {
      success: true,
      data: this.gameState
    };
  }

  /**
   * Get current game state
   */
  getGameState(): GameState {
    return { ...this.gameState };
  }

  /**
   * Get all valid moves for current state
   */
  getValidMoves(): Move[] {
    return this.validator.getValidMoves({
      board: this.board
    });
  }

  /**
   * Check if a move is valid without applying it
   */
  isValidMove(move: Move): boolean {
    const validation = this.validator.validateMove(move, {
      board: this.board
    });
    return validation.isValid;
  }

  /**
   * Set a custom validator
   */
  setValidator(validator: MoveValidator): void {
    this.validator = validator;
  }

  /**
   * Restore board from move history
   */
  private restoreBoardFromHistory(): void {
    // Reset board to initial state
    this.board = Board.deserialize(this.initialBoardState);

    // Replay all moves in history
    const moves = this.moveHistory.getMoves();
    for (const move of moves) {
      const newBoard = this.validator.simulateMove(move, {
        board: this.board
      });
      if (newBoard) {
        this.board = newBoard;
      }
    }
  }

  /**
   * Emit event through event emitter
   */
  private emitEvent(event: string, data: any): void {
    this.eventEmitter.emit(event, data);
  }

  /**
   * Serialize game state for persistence
   */
  serialize(): SerializedGame {
    return {
      state: this.getGameState(),
      history: this.moveHistory.serialize(),
      board: this.board.serialize()
    };
  }

  /**
   * Deserialize game state from persistence
   */
  deserialize(data: SerializedGame): ActionResult<GameState> {
    try {
      // Validate data structure
      if (!data.state || !data.history || !data.board) {
        return {
          success: false,
          errors: [
            {
              code: 'INVALID_SERIALIZED_DATA',
              message: 'Serialized data is missing required fields',
              move: {} as Move
            }
          ]
        };
      }

      // Restore board
      this.board = Board.deserialize(data.board);

      // Restore history
      this.moveHistory = MoveHistory.deserialize(data.history);

      // Update initial state
      this.initialBoardState = data.board;

      // Restore game state
      this.gameState = {
        ...data.state,
        timestamp: Date.now()
      };

      this.emitEvent('game:state:changed', this.gameState);

      return {
        success: true,
        data: this.gameState
      };
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            code: 'DESERIALIZATION_ERROR',
            message: `Failed to deserialize game state: ${error}`,
            move: {} as Move
          }
        ]
      };
    }
  }

  /**
   * Get event emitter (for external listeners)
   */
  getEventEmitter(): EventEmitter {
    return this.eventEmitter;
  }

  /**
   * Get move history (for external inspection)
   */
  getMoveHistory(): MoveHistory {
    return this.moveHistory;
  }

  /**
   * Get board (for external inspection)
   */
  getBoard(): Board {
    return this.board;
  }

  /**
   * Check if game is won
   */
  isGameWon(): boolean {
    return this.gameState.isWon;
  }

  /**
   * Check if game is in progress
   */
  isGameInProgress(): boolean {
    return this.gameState.status === 'playing';
  }

  /**
   * Get move count
   */
  getMoveCount(): number {
    return this.gameState.moves;
  }

  /**
   * Can undo last move
   */
  canUndo(): boolean {
    return this.moveHistory.canUndo();
  }

  /**
   * Can redo last undone move
   */
  canRedo(): boolean {
    return this.moveHistory.canRedo();
  }
}
