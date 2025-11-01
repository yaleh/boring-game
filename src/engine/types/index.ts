/**
 * Core type definitions for the game engine
 */

/**
 * Position on the game board
 */
export interface Position {
  row: number;
  col: number;
}

/**
 * Board dimensions
 */
export interface BoardDimensions {
  rows: number;
  cols: number;
}

/**
 * Tile representation
 */
export interface Tile {
  id: number;
  value: number;
}

/**
 * Grid type - 2D array of tiles
 */
export type Grid = (Tile | null)[][];

/**
 * Game state
 */
export interface GameState {
  grid: Grid;
  isWon: boolean;
  moves: number;
  status: GameStatus;
  timestamp: number;
}

/**
 * Game status
 */
export type GameStatus = 'playing' | 'won' | 'lost' | 'paused';

/**
 * Move type
 */
export type MoveType = 'slide' | 'swap' | 'rotate' | 'remove' | 'custom';

/**
 * Move representation
 */
export interface Move {
  from: Position;
  to: Position;
  type: MoveType;
  id?: number;
  timestamp?: number;
}

/**
 * Move validation error
 */
export interface ValidationError {
  code: string;
  message: string;
  move: Move;
}

/**
 * Move validation result
 */
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

/**
 * Game action result
 */
export interface ActionResult<T = any> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
}

/**
 * Dependency injection container
 */
export interface DependencyContainer {
  [key: string]: any;
}

/**
 * Event types for the game engine
 */
export interface GameEvents {
  'game:initialized': GameState;
  'game:move': GameState;
  'game:move:invalid': { move: Move; errors: ValidationError[] };
  'game:undo': GameState;
  'game:redo': GameState;
  'game:reset': GameState;
  'game:state:changed': GameState;
  'game:won': GameState;
  'game:lost': GameState;
}
