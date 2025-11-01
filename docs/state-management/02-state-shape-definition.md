# State Shape Definition - Puzzle Game

## Overview

This document defines the complete state shape for the Svelte-based puzzle game, including all entities, relationships, and constraints. The state shape supports undo/redo, persistence, validation, and time-travel debugging.

## Core State Architecture

```typescript
GameState = {
  // Game Entities
  board: BoardState,
  tiles: TileState[],
  player: PlayerState,
  progress: ProgressState,

  // UI State
  ui: UIState,

  // System State
  history: HistoryState,
  metadata: MetadataState
}
```

---

## Entity Definitions

### 1. Board State

```typescript
interface BoardState {
  id: string;                    // Unique board identifier
  size: number;                  // Grid dimension (e.g., 3 for 3x3, 4 for 4x4)
  grid: Grid;                    // 2D array of Tile references
  emptyPosition: Position;       // Position of empty space
  isValid: boolean;             // Board configuration is solvable
  seed?: number;                // Seed for reproducible shuffles
  createdAt: number;            // Unix timestamp
  lastModified: number;         // Unix timestamp
}

type Grid = TileReference[][];

interface TileReference {
  tileId: string;               // Reference to Tile entity
}
```

**Constraints:**
- `size` must be >= 3 and <= 10
- `grid` dimensions must match `size`
- `emptyPosition` must contain null/empty value
- `board.id` must be unique across all boards

---

### 2. Tile State

```typescript
interface TileState {
  id: string;                    // Unique tile identifier
  value: number;                 // Tile number (1-8 for 3x3)
  position: Position;            // Current position on board
  isLocked: boolean;             // Tile cannot be moved
  animationState?: AnimationState; // Animation state for UI
  homePosition: Position;        // Original position (for solved state)
  isMovable: boolean;           // Can tile move to empty space?
}

interface Position {
  row: number;
  col: number;
}

type AnimationState = 'idle' | 'moving' | 'placed' | 'highlighted';
```

**Constraints:**
- `id` must be unique across all tiles
- `value` must be positive integer
- `position.row` and `position.col` must be within board bounds
- `value` ranges from 1 to (size² - 1)
- For 3x3 board: values 1-8; for 4x4 board: values 1-15, etc.

---

### 3. Player State

```typescript
interface PlayerState {
  id: string;                    // Unique player identifier
  name: string;                  // Player display name
  moves: number;                 // Total moves in current game
  bestScore?: ScoreRecord;       // Best score for this board
  preferences: PlayerPreferences;
  statistics: PlayerStatistics;
}

interface PlayerPreferences {
  theme: Theme;
  soundEnabled: boolean;
  animationsEnabled: boolean;
  boardSize: number;            // Preferred default board size
}

interface PlayerStatistics {
  totalGames: number;
  gamesWon: number;
  totalMoves: number;
  averageMoves: number;
  bestTime?: number;            // Best time in seconds
  streakCurrent: number;        // Current win streak
  streakBest: number;           // Best win streak
}

interface ScoreRecord {
  moves: number;
  time: number;                 // Time in milliseconds
  achievedAt: number;           // Unix timestamp
  boardId: string;
}
```

---

### 4. Progress State

```typescript
interface ProgressState {
  gameId: string;               // Unique game session ID
  status: GameStatus;
  startTime: number;            // Unix timestamp
  endTime?: number;             // Unix timestamp (when won)
  isWon: boolean;
  completionTime?: number;      // Time taken in milliseconds
  hintsUsed: number;            // Number of hints requested
  difficulty: DifficultyLevel;
}

type GameStatus = 'idle' | 'playing' | 'paused' | 'won' | 'abandoned';
type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';

interface DifficultyConfig {
  size: number;                 // Board size
  shuffleMoves: number;         // Number of random moves to shuffle
  timeLimit?: number;           // Optional time limit (seconds)
  hintLimit?: number;           // Optional hint limit
}
```

---

### 5. UI State

```typescript
interface UIState {
  theme: Theme;
  selectedTile?: string;        // ID of selected tile
  showHints: boolean;
  showTimer: boolean;
  animationSpeed: AnimationSpeed;
  modal?: ModalState;
  notifications: Notification[];
  viewport: ViewportState;
}

type Theme = 'light' | 'dark' | 'auto';

type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'instant';

interface ModalState {
  type: ModalType;
  isOpen: boolean;
  data?: any;
}

type ModalType = 'help' | 'settings' | 'score' | 'pause';

interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  autoClose: boolean;
  duration?: number;            // Duration in ms
}

interface ViewportState {
  width: number;
  height: number;
  isMobile: boolean;
  isLandscape: boolean;
}
```

---

### 6. History State (Undo/Redo)

```typescript
interface HistoryState {
  past: GameStateSnapshot[];    // Array of past states
  present: GameState;           // Current state
  future: GameStateSnapshot[];  // Array of future states (for redo)
  maxHistory: number;           // Maximum number of snapshots to keep
  lastAction?: ActionRecord;    // Last action performed
}

interface GameStateSnapshot {
  id: string;                   // Unique snapshot ID
  timestamp: number;            // When this snapshot was taken
  gameState: Omit<GameState, 'history'>; // Full state without history
  action: ActionRecord;         // Action that led to this state
  checksum: string;             // For integrity verification
}

interface ActionRecord {
  id: string;
  type: ActionType;
  timestamp: number;
  payload?: any;
  description: string;
}

type ActionType =
  | 'MOVE_TILE'
  | 'UNDO'
  | 'REDO'
  | 'NEW_GAME'
  | 'RESET_GAME'
  | 'LOAD_GAME'
  | 'SET_PREFERENCE'
  | 'TOGGLE_HINTS';
```

**Constraints:**
- `maxHistory` default: 100 snapshots
- `past.length` + `future.length` <= `maxHistory`
- Each snapshot must have unique `id`
- `checksum` validates snapshot integrity

---

### 7. Metadata State

```typescript
interface MetadataState {
  version: string;              // State schema version
  lastSaved: number;            // Unix timestamp
  persistenceId: string;        // Identifier for persistence layer
  checksum: string;             // Overall state checksum
  isDirty: boolean;             // Has state changed since last save
}
```

---

## Complete State Shape

```typescript
interface GameState {
  // Entities
  board: BoardState;
  tiles: TileState[];
  player: PlayerState;
  progress: ProgressState;

  // UI
  ui: UIState;

  // System
  history: HistoryState;
  metadata: MetadataState;
}
```

---

## State Relationships

### Board ↔ Tiles Relationship

```
Board.grid[row][col] → TileReference
TileReference.tileId → TileState.id
TileState.position → Board.grid position
```

**Invariant**: Every tile referenced in `Board.grid` must exist in `tiles` array.

**Invariant**: Every tile in `tiles` must be referenced exactly once in `Board.grid`.

---

### Player ↔ Progress Relationship

```
Player.id == Progress.gameId (for current game)
Player.bestScore[boardId] ↔ Progress completion
```

---

### History ↔ Current State Relationship

```
History.present → Current GameState
History.past[0] → Oldest snapshot
History.past[last] → Most recent snapshot
History.future[0] → Next redo state
```

---

## Immutability Rules

### 1. State Updates

All state updates must follow immutable update pattern:

```typescript
// ✅ Correct - Create new objects
function moveTile(state: GameState, tileId: string): GameState {
  return {
    ...state,
    board: {
      ...state.board,
      grid: produceGrid(state.board.grid, newGrid)
    },
    tiles: state.tiles.map(tile =>
      tile.id === tileId
        ? { ...tile, position: newPosition, isMovable: false }
        : tile
    ),
    history: {
      ...state.history,
      past: [...state.history.past, createSnapshot(state)],
      present: newState
    }
  };
}
```

### 2. Nested Updates

Deep cloning only when necessary:

```typescript
// ✅ Correct - Shallow copy + specific nested updates
function updateTilePosition(
  state: GameState,
  tileId: string,
  position: Position
): GameState {
  return {
    ...state,
    tiles: state.tiles.map(tile =>
      tile.id === tileId
        ? { ...tile, position }
        : tile
    )
  };
}
```

### 3. History Management

- Always push current state to `history.past` before update
- Clear `history.future` on new action (standard undo/redo pattern)
- Keep only `maxHistory` snapshots
- Generate unique snapshot IDs and checksums

---

## Derived State

### Computed Properties

Some state is derived from base entities:

```typescript
// Derived: Number of misplaced tiles
function getMisplacedTiles(board: BoardState, tiles: TileState[]): number {
  return tiles.filter(tile =>
    tile.position.row !== tile.homePosition.row ||
    tile.position.col !== tile.homePosition.col
  ).length;
}

// Derived: Is puzzle solved?
function isSolved(board: BoardState, tiles: TileState[]): boolean {
  return tiles.every(tile =>
    tile.position.row === tile.homePosition.row &&
    tile.position.col === tile.homePosition.col
  );
}

// Derived: Valid moves for empty space
function getValidMoves(emptyPos: Position, boardSize: number): Position[] {
  // Calculate adjacent positions
}
```

### Derived Stores

Using Svelte derived stores:

```typescript
import { derived } from 'svelte/store';

export const isGameWon = derived(
  [boardStore, tilesStore],
  ([$board, $tiles]) => isSolved($board, $tiles)
);

export const misplacedTiles = derived(
  [boardStore, tilesStore],
  ([$board, $tiles]) => getMisplacedTiles($board, $tiles)
);

export const validMoves = derived(
  boardStore,
  $board => getValidMoves($board.emptyPosition, $board.size)
);
```

---

## Validation Constraints

### Type Safety

All state must satisfy TypeScript types defined above.

### Runtime Validation

Using Zod schemas (see validation document):
- Validate state shape on load from persistence
- Validate actions before applying
- Verify checksums for data integrity

### Invariants

Invariant checks must pass at all times:
1. All tiles in board.grid exist in tiles array
2. All tiles in tiles array are referenced in board.grid
3. Empty space exists exactly once
4. No duplicate tile IDs
5. All positions within board bounds
6. History consistency (checksums valid)

---

## Serialization

### Persistence Format

State serializes to JSON for persistence:

```json
{
  "board": { /* BoardState */ },
  "tiles": [ /* TileState[] */ ],
  "player": { /* PlayerState */ },
  "progress": { /* ProgressState */ },
  "ui": { /* UIState */ },
  "metadata": { /* MetadataState */ }
}
```

**Note**: History is not persisted by default (can be optionally included).

### Checksum Calculation

```typescript
function calculateChecksum(state: GameState): string {
  const serialized = JSON.stringify(state, Object.keys(state).sort());
  return crypto.subtle.digest('SHA-256', serialized);
}
```

---

## Summary

This state shape provides:

✅ **Complete Entity Coverage**: Board, Tiles, Player, Progress, UI, History, Metadata
✅ **Undo/Redo Support**: Full history management with snapshots
✅ **Persistence Ready**: Serializable state with checksums
✅ **Type Safety**: Full TypeScript coverage
✅ **Derived State**: Computed properties via derived stores
✅ **Validation**: Runtime validation via Zod schemas
✅ **Relationships**: Clear entity relationships with invariants
✅ **Immutability**: Immutable update pattern throughout

This design supports all game requirements including undo/redo, persistence, time-travel debugging, and complex nested state management.
