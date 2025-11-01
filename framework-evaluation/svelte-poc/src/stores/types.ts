/**
 * Type Definitions for State Management
 * Complete type definitions for the puzzle game state
 */

export type Theme = 'light' | 'dark' | 'auto';
export type GameStatus = 'idle' | 'playing' | 'paused' | 'won' | 'abandoned';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';
export type AnimationState = 'idle' | 'moving' | 'placed' | 'highlighted';
export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'instant';
export type ActionType = 'MOVE_TILE' | 'UNDO' | 'REDO' | 'NEW_GAME' | 'RESET_GAME' | 'LOAD_GAME' | 'SET_PREFERENCE' | 'TOGGLE_HINTS';
export type ModalType = 'help' | 'settings' | 'score' | 'pause';

// ============================================================
// Position
// ============================================================
export interface Position {
  row: number;
  col: number;
}

// ============================================================
// Board State
// ============================================================
export interface BoardState {
  id: string;
  size: number;
  grid: Grid;
  emptyPosition: Position;
  isValid: boolean;
  seed?: number;
  createdAt: number;
  lastModified: number;
}

export type Grid = (TileReference | null)[][];

export interface TileReference {
  tileId: string;
}

// ============================================================
// Tile State
// ============================================================
export interface TileState {
  id: string;
  value: number;
  position: Position;
  isLocked: boolean;
  animationState?: AnimationState;
  homePosition: Position;
  isMovable: boolean;
}

// ============================================================
// Player State
// ============================================================
export interface ScoreRecord {
  moves: number;
  time: number;
  achievedAt: number;
  boardId: string;
}

export interface PlayerStatistics {
  totalGames: number;
  gamesWon: number;
  totalMoves: number;
  averageMoves: number;
  bestTime?: number;
  streakCurrent: number;
  streakBest: number;
}

export interface PlayerPreferences {
  theme: Theme;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  boardSize: number;
}

export interface PlayerState {
  id: string;
  name: string;
  moves: number;
  bestScore?: ScoreRecord;
  preferences: PlayerPreferences;
  statistics: PlayerStatistics;
}

// ============================================================
// Progress State
// ============================================================
export interface DifficultyConfig {
  size: number;
  shuffleMoves: number;
  timeLimit?: number;
  hintLimit?: number;
}

export interface ProgressState {
  gameId: string;
  status: GameStatus;
  startTime: number;
  endTime?: number;
  isWon: boolean;
  completionTime?: number;
  hintsUsed: number;
  difficulty: DifficultyLevel;
}

// ============================================================
// UI State
// ============================================================
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  autoClose: boolean;
  duration?: number;
}

export interface ModalState {
  type: ModalType;
  isOpen: boolean;
  data?: any;
}

export interface ViewportState {
  width: number;
  height: number;
  isMobile: boolean;
  isLandscape: boolean;
}

export interface UIState {
  theme: Theme;
  selectedTile?: string;
  showHints: boolean;
  showTimer: boolean;
  animationSpeed: AnimationSpeed;
  modal?: ModalState;
  notifications: Notification[];
  viewport: ViewportState;
}

// ============================================================
// History State
// ============================================================
export interface ActionRecord {
  id: string;
  type: ActionType;
  timestamp: number;
  payload?: any;
  description: string;
}

export interface GameStateSnapshot {
  id: string;
  timestamp: number;
  gameState: Omit<GameState, 'history'>;
  action: ActionRecord;
  checksum: string;
}

export interface HistoryState {
  past: GameStateSnapshot[];
  present: GameState;
  future: GameStateSnapshot[];
  maxHistory: number;
  lastAction?: ActionRecord;
}

// ============================================================
// Metadata State
// ============================================================
export interface MetadataState {
  version: string;
  lastSaved: number;
  persistenceId: string;
  checksum: string;
  isDirty: boolean;
}

// ============================================================
// Complete Game State
// ============================================================
export interface GameState {
  board: BoardState;
  tiles: TileState[];
  player: PlayerState;
  progress: ProgressState;
  ui: UIState;
  history: HistoryState;
  metadata: MetadataState;
}

// ============================================================
// Store Subscription
// ============================================================
export type Subscriber = (state: GameState) => void;

// ============================================================
// Validation Result
// ============================================================
export interface ValidationResult {
  isValid: boolean;
  errors: Array<{
    type: string;
    message: string;
    tileId?: string;
  }>;
}

// ============================================================
// Time Travel Debugging
// ============================================================
export interface SnapshotDiff {
  added: string[];
  removed: string[];
  changed: Array<{
    path: string;
    from: any;
    to: any;
  }>;
}

export interface StateInspection {
  currentState: GameState;
  historyDepth: number;
  lastAction?: ActionRecord;
  stateChecksum: string;
  validTransitions: ActionType[];
}

export interface HistoryExport {
  timestamp: number;
  action: ActionRecord;
  state: Omit<GameState, 'history'>;
}

// ============================================================
// Persistence
// ============================================================
export interface PersistedState {
  version: string;
  timestamp: number;
  gameId: string;
  data: GameState;
  checksum?: string;
}

export interface PersistenceOptions {
  autoSave?: boolean;
  saveInterval?: number;
  includeHistory?: boolean;
  maxHistoryToPersist?: number;
}

export interface RecoveryResult {
  success: boolean;
  warning?: string;
  error?: string;
}

// ============================================================
// Errors
// ============================================================
export enum PersistenceErrorType {
  SAVE_FAILED = 'SAVE_FAILED',
  LOAD_FAILED = 'LOAD_FAILED',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  CORRUPTED_DATA = 'CORRUPTED_DATA',
  VERSION_MISMATCH = 'VERSION_MISMATCH',
  NETWORK_ERROR = 'NETWORK_ERROR'
}

export class PersistenceError extends Error {
  constructor(
    public type: PersistenceErrorType,
    public originalError?: Error
  ) {
    super(`Persistence error: ${type}`);
    this.name = 'PersistenceError';
  }
}
