/**
 * Game Engine - Main exports
 * Core game engine for the boring puzzle game
 */

// Core engine components
export { EventEmitter } from './core/EventEmitter';
export { GameEngine } from './core/GameEngine';
export type {
  GameEngineConfig,
  SerializedGame
} from './core/GameEngine';

// Game Loop System
export { GameLoopManager } from './core/GameLoopManager';
export { TimingSystem } from './core/TimingSystem';
export { UpdateOrchestrator } from './core/UpdateOrchestrator';
export type {
  GameLoopConfig,
  PerformanceMetrics,
  FrameUpdateData,
  SystemUpdateFn,
  RegisteredSystem,
  SystemUpdateData,
  TimingState,
  FPSStats,
  GameLoopEvent,
  GameLoopEventData,
  DEFAULT_GAME_LOOP_CONFIG,
  TIMING_PRECISION,
  PERFORMANCE_THRESHOLDS
} from './core/GameLoopTypes';

// Systems
export { Board } from './systems/Board';
export { MoveHistory } from './systems/MoveHistory';
export { MoveValidator } from './systems/MoveValidator';
export type {
  ValidationRule,
  ValidationConfig,
  MoveContext
} from './systems/MoveValidator';
export type {
  StateSnapshot
} from './systems/MoveHistory';

// Rendering Pipeline
export * from './rendering';

// Asset Manager & Loading System (Stage 2.4)
export * from './assets';

// Scene Management System (Stage 2.5)
export * from './scene';

// Types
export type {
  Position,
  BoardDimensions,
  Tile,
  Grid,
  GameState,
  GameStatus,
  Move,
  MoveType,
  ValidationError,
  ValidationResult,
  ActionResult,
  DependencyContainer,
  GameEvents
} from './types';
