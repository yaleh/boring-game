/**
 * Extended type definitions for Puzzle Game Mechanics (Stage 2.7)
 * Supports match-3 and tile-matching puzzle games
 */

import type { Position, BoardDimensions } from '../types';

// ============================================================================
// CORE PUZZLE TYPES
// ============================================================================

/**
 * Tile types for match-3 games
 */
export type TileType = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'special';

/**
 * Tile state for animation and game logic
 */
export type TileState = 'normal' | 'selected' | 'matched' | 'falling' | 'exploding' | 'special';

/**
 * Match type
 */
export type MatchType = 'horizontal' | 'vertical' | 'L-shape' | 'T-shape' | 'cross';

/**
 * Match line direction
 */
export type MatchDirection = 'horizontal' | 'vertical';

/**
 * Special tile types
 */
export type SpecialTileType = 'bomb' | 'lightning' | 'rainbow' | 'lineHorizontal' | 'lineVertical';

/**
 * Extended tile with puzzle-specific properties
 */
export interface PuzzleTile {
  id: number;
  type: TileType;
  value: number;
  state: TileState;
  position: Position;
  specialType?: SpecialTileType;
  animationProgress?: number;
  isMatched?: boolean;
  comboMultiplier?: number;
  fallDistance?: number;
}

/**
 * Grid of puzzle tiles
 */
export type PuzzleGrid = (PuzzleTile | null)[][];

// ============================================================================
// MATCH AND SCORING TYPES
// ============================================================================

/**
 * A match of 3 or more tiles
 */
export interface Match {
  tiles: Position[];
  type: MatchType;
  direction?: MatchDirection;
  length: number;
  tileType?: TileType;
  specialTileCreated?: SpecialTileType;
}

/**
 * Score breakdown for a move
 */
export interface ScoreBreakdown {
  basePoints: number;
  comboMultiplier: number;
  specialTileBonus: number;
  chainMultiplier: number;
  totalPoints: number;
}

/**
 * Achievement definition
 */
export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: AchievementCondition;
  unlocked: boolean;
  unlockedAt?: Date;
}

/**
 * Achievement condition
 */
export interface AchievementCondition {
  type: 'score' | 'moves' | 'combos' | 'special_tiles' | 'level_complete';
  target: number;
  metric?: string;
}

// ============================================================================
// LEVEL PROGRESSION TYPES
// ============================================================================

/**
 * Level objective types
 */
export type ObjectiveType = 'score' | 'clear_tiles' | 'collect_items' | 'survive_moves';

/**
 * Level objective
 */
export interface LevelObjective {
  type: ObjectiveType;
  target: number;
  current: number;
  tileType?: TileType;
  description: string;
}

/**
 * Level configuration
 */
export interface LevelConfig {
  id: number;
  name: string;
  dimensions: BoardDimensions;
  objectives: LevelObjective[];
  maxMoves: number;
  timeLimit?: number;
  allowedTileTypes: TileType[];
  blockedCells?: Position[];
  specialTileSpawnRate?: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
}

/**
 * Level state
 */
export interface LevelState {
  config: LevelConfig;
  currentScore: number;
  movesRemaining: number;
  timeRemaining?: number;
  objectives: LevelObjective[];
  completed: boolean;
  completedAt?: Date;
  stars: number;
}

// ============================================================================
// GAME RULES TYPES
// ============================================================================

/**
 * Swap move for tile-matching games
 */
export interface SwapMove {
  from: Position;
  to: Position;
  createsMatch: boolean;
  matches?: Match[];
  id?: number;
  timestamp?: number;
}

/**
 * Combo chain information
 */
export interface ComboChain {
  level: number;
  matches: Match[];
  scoreBonus: number;
}

/**
 * Game rules configuration
 */
export interface GameRules {
  minMatchLength: number;
  allowDiagonalMatches: boolean;
  specialTileThreshold: number;
  cascadeEnabled: boolean;
  maxComboChain: number;
  gravityEnabled: boolean;
}

// ============================================================================
// GAME STATE TYPES
// ============================================================================

/**
 * Puzzle game state
 */
export interface PuzzleGameState {
  grid: PuzzleGrid;
  selectedTile: Position | null;
  isProcessingMatches: boolean;
  comboChain: number;
  score: number;
  level: LevelState;
  rules: GameRules;
  gameStatus: 'playing' | 'won' | 'lost' | 'paused' | 'transitioning';
  animationQueue: AnimationAction[];
}

/**
 * Animation action
 */
export interface AnimationAction {
  type: 'match' | 'fall' | 'special' | 'swap' | 'spawn';
  tiles: Position[];
  duration: number;
  delay?: number;
}

// ============================================================================
// VALIDATION TYPES
// ============================================================================

/**
 * Move validation result for puzzle games
 */
export interface PuzzleValidationResult {
  isValid: boolean;
  errors: PuzzleValidationError[];
  suggestedMoves?: SwapMove[];
}

/**
 * Validation error for puzzle games
 */
export interface PuzzleValidationError {
  code: string;
  message: string;
  position?: Position;
  move?: SwapMove;
}

// ============================================================================
// EVENT TYPES
// ============================================================================

/**
 * Puzzle game events
 */
export interface PuzzleGameEvents {
  'puzzle:initialized': PuzzleGameState;
  'puzzle:tile:selected': { position: Position; tile: PuzzleTile };
  'puzzle:tile:swap': { move: SwapMove; result: PuzzleValidationResult };
  'puzzle:match:found': { matches: Match[]; comboLevel: number };
  'puzzle:match:cleared': { matches: Match[]; score: ScoreBreakdown };
  'puzzle:combo:started': { level: number };
  'puzzle:combo:ended': { finalLevel: number; totalScore: number };
  'puzzle:score:updated': { score: number; breakdown: ScoreBreakdown };
  'puzzle:objective:updated': { objective: LevelObjective };
  'puzzle:level:completed': { level: LevelState; stars: number };
  'puzzle:level:failed': { level: LevelState };
  'puzzle:game:over': { state: PuzzleGameState; win: boolean };
  'puzzle:special:created': { position: Position; specialType: SpecialTileType };
  'puzzle:animation:start': { action: AnimationAction };
  'puzzle:animation:complete': { action: AnimationAction };
}

// ============================================================================
// SCORING TYPES
// ============================================================================

/**
 * High score entry
 */
export interface HighScore {
  id: string;
  playerId: string;
  playerName: string;
  score: number;
  level: number;
  moves: number;
  date: Date;
  achievements: string[];
}

/**
 * Score settings
 */
export interface ScoreSettings {
  baseMatchScore: number;
  comboMultiplier: number;
  specialTileBonus: number;
  cascadeBonus: number;
  levelCompletionBonus: number;
}

// ============================================================================
// EXPORT ALL TYPES
// ============================================================================

export type {
  Position,
  BoardDimensions
};
