# API Reference

**Version:** 1.0
**Last Updated:** 2025-10-31

## Table of Contents

1. [GameEngine API](#gameengine-api)
2. [EventEmitter API](#eventemitter-api)
3. [Board API](#board-api)
4. [MoveValidator API](#movevalidator-api)
5. [MoveHistory API](#movehistory-api)
6. [Persistence API](#persistence-api)
7. [Animation API](#animation-api)
8. [Performance Monitor API](#performance-monitor-api)
9. [Stores API](#stores-api)
10. [CrossTabSync API](#crosstabsync-api)

---

## GameEngine API

**Location:** `src/engine/core/GameEngine.ts`

### Class: GameEngine

Main orchestration class for the game.

#### Constructor

```typescript
interface GameEngineConfig {
  eventEmitter: EventEmitter;
  moveHistory: MoveHistory;
  board: Board;
  validator?: MoveValidator;
}

constructor(config: GameEngineConfig)
```

**Example:**
```typescript
const engine = new GameEngine({
  eventEmitter,
  moveHistory,
  board,
  validator
});
```

#### Methods

##### `makeMove(move: Move): ActionResult<GameState>`

Validates and executes a move.

**Parameters:**
- `move` - The move to execute

**Returns:**
- `ActionResult<GameState>` - Result with success status and updated state

**Example:**
```typescript
const result = engine.makeMove({
  from: { row: 0, col: 0 },
  to: { row: 0, col: 1 },
  type: 'slide'
});

if (result.success) {
  console.log('Move executed:', result.data);
} else {
  console.error('Move failed:', result.errors);
}
```

---

##### `undo(): ActionResult<GameState>`

Undoes the last move.

**Returns:**
- `ActionResult<GameState>` - Result with state after undo

**Example:**
```typescript
const result = engine.undo();

if (result.success) {
  console.log('Move undone:', result.data);
}
```

---

##### `redo(): ActionResult<GameState>`

Redoes the last undone move.

**Returns:**
- `ActionResult<GameState>` - Result with state after redo

**Example:**
```typescript
const result = engine.redo();

if (result.success) {
  console.log('Move redone:', result.data);
}
```

---

##### `reset(): ActionResult<GameState>`

Resets the game to initial state.

**Returns:**
- `ActionResult<GameState>` - Result with initial state

**Example:**
```typescript
engine.reset();
```

---

##### `getState(): GameState`

Returns current game state (synchronous).

**Returns:**
- `GameState` - Current state

**Example:**
```typescript
const state = engine.getState();
console.log('Current moves:', state.moves);
```

---

##### `getValidMoves(): Move[]`

Returns all valid moves for current position.

**Returns:**
- `Move[]` - Array of valid moves

**Example:**
```typescript
const validMoves = engine.getValidMoves();
console.log('Valid moves:', validMoves);
```

---

##### `validateMove(move: Move): ValidationResult`

Validates a move without executing it.

**Parameters:**
- `move` - The move to validate

**Returns:**
- `ValidationResult` - Validation result with errors

**Example:**
```typescript
const validation = engine.validateMove({
  from: { row: 0, col: 0 },
  to: { row: 0, col: 1 },
  type: 'slide'
});

if (!validation.isValid) {
  console.error('Invalid move:', validation.errors);
}
```

---

#### Events

The GameEngine emits events via the EventEmitter:

```typescript
engine.eventEmitter.on('game:initialized', (state: GameState) => {
  console.log('Game initialized');
});

engine.eventEmitter.on('game:move', (state: GameState) => {
  console.log('Move executed');
});

engine.eventEmitter.on('game:move:invalid', (data) => {
  console.error('Invalid move:', data.move, data.errors);
});

engine.eventEmitter.on('game:undo', (state: GameState) => {
  console.log('Move undone');
});

engine.eventEmitter.on('game:redo', (state: GameState) => {
  console.log('Move redone');
});

engine.eventEmitter.on('game:won', (state: GameState) => {
  console.log('Game won!');
});

engine.eventEmitter.on('game:state:changed', (state: GameState) => {
  // React to any state change
});
```

---

## EventEmitter API

**Location:** `src/engine/core/EventEmitter.ts`

### Class: EventEmitter

Pub-sub event system for loose coupling.

#### Methods

##### `emit<T>(event: string, data: T): void`

Emits an event to all listeners.

**Parameters:**
- `event` - Event name
- `data` - Event data

**Example:**
```typescript
const emitter = new EventEmitter();

emitter.emit('user:login', { userId: '123', timestamp: Date.now() });
```

---

##### `on<T>(event: string, handler: (data: T) => void): void`

Subscribes to an event.

**Parameters:**
- `event` - Event name
- `handler` - Event handler function

**Returns:** `() => void` - Unsubscribe function

**Example:**
```typescript
const unsubscribe = emitter.on('user:login', (data) => {
  console.log('User logged in:', data);
});

// Later, unsubscribe
unsubscribe();
```

---

##### `off(event: string, handler?: Function): void`

Unsubscribes from an event.

**Parameters:**
- `event` - Event name
- `handler` - Specific handler (optional, removes all if not provided)

**Example:**
```typescript
function handler(data) {
  console.log(data);
}

emitter.on('test', handler);
emitter.off('test', handler); // Remove specific handler
emitter.off('test'); // Remove all 'test' handlers
```

---

##### `once<T>(event: string, handler: (data: T) => void): void`

Subscribes to an event that fires only once.

**Parameters:**
- `event` - Event name
- `handler` - Event handler function

**Example:**
```typescript
emitter.once('game:initialized', (data) => {
  console.log('This fires only once');
});
```

---

##### `removeAllListeners(event?: string): void`

Removes all listeners for an event or all events.

**Parameters:**
- `event` - Event name (optional)

**Example:**
```typescript
emitter.removeAllListeners('game:move'); // Remove all 'game:move' listeners
emitter.removeAllListeners(); // Remove all listeners
```

---

## Board API

**Location:** `src/engine/systems/Board.ts`

### Class: Board

Manages the game board grid.

#### Constructor

```typescript
interface BoardConfig {
  rows: number;
  cols: number;
  initialGrid?: Grid;
}

constructor(config: BoardConfig)
```

**Example:**
```typescript
const board = new Board({
  rows: 4,
  cols: 4
});
```

#### Methods

##### `initializeGrid(): Grid`

Initializes a new empty grid.

**Returns:**
- `Grid` - New empty grid

**Example:**
```typescript
const grid = board.initializeGrid();
```

---

##### `getGrid(): Grid`

Returns current grid state.

**Returns:**
- `Grid` - Current grid

**Example:**
```typescript
const grid = board.getGrid();
console.log('Grid size:', grid.length, 'x', grid[0].length);
```

---

##### `setGrid(grid: Grid): void`

Sets the grid state.

**Parameters:**
- `grid` - Grid to set

**Example:**
```typescript
board.setGrid(newGrid);
```

---

##### `getTile(position: Position): Tile | null`

Gets tile at a position.

**Parameters:**
- `position` - Board position

**Returns:**
- `Tile | null` - Tile or null if empty

**Example:**
```typescript
const tile = board.getTile({ row: 0, col: 0 });
if (tile) {
  console.log('Tile value:', tile.value);
}
```

---

##### `setTile(position: Position, tile: Tile): void`

Sets a tile at a position.

**Parameters:**
- `position` - Board position
- `tile` - Tile to set

**Example:**
```typescript
board.setTile({ row: 0, col: 0 }, { id: 1, value: 2 });
```

---

##### `moveTile(from: Position, to: Position): boolean`

Moves a tile from one position to another.

**Parameters:**
- `from` - Source position
- `to` - Destination position

**Returns:**
- `boolean` - Success status

**Example:**
```typescript
const success = board.moveTile(
  { row: 0, col: 0 },
  { row: 0, col: 1 }
);

if (success) {
  console.log('Tile moved successfully');
}
```

---

##### `removeTile(position: Position): Tile | null`

Removes a tile from a position.

**Parameters:**
- `position` - Board position

**Returns:**
- `Tile | null` - Removed tile or null

**Example:**
```typescript
const tile = board.removeTile({ row: 0, col: 0 });
console.log('Removed tile:', tile);
```

---

##### `isValidPosition(position: Position): boolean`

Checks if a position is valid.

**Parameters:**
- `position` - Position to check

**Returns:**
- `boolean` - Valid status

**Example:**
```typescript
const valid = board.isValidPosition({ row: 10, col: 10 });
if (!valid) {
  console.error('Position out of bounds');
}
```

---

##### `getDimensions(): BoardDimensions`

Returns board dimensions.

**Returns:**
- `BoardDimensions` - Board rows and columns

**Example:**
```typescript
const dims = board.getDimensions();
console.log('Board size:', dims.rows, 'x', dims.cols);
```

---

##### `clear(): void`

Clears the entire board.

**Example:**
```typescript
board.clear();
```

---

## MoveValidator API

**Location:** `src/engine/systems/MoveValidator.ts`

### Class: MoveValidator

Validates moves against game rules.

#### Methods

##### `validateMove(move: Move, board: Board): ValidationResult`

Validates a move.

**Parameters:**
- `move` - Move to validate
- `board` - Current board state

**Returns:**
- `ValidationResult` - Validation result with isValid and errors

**Example:**
```typescript
const validator = new MoveValidator();
const result = validator.validateMove(move, board);

if (!result.isValid) {
  console.error('Validation errors:', result.errors);
}
```

---

##### `validatePosition(position: Position, board: Board): boolean`

Checks if a position is valid for a move.

**Parameters:**
- `position` - Position to validate
- `board` - Current board state

**Returns:**
- `boolean` - Valid status

**Example:**
```typescript
const valid = validator.validatePosition({ row: 0, col: 0 }, board);
```

---

##### `getValidMoves(board: Board): Move[]`

Gets all valid moves for current position.

**Parameters:**
- `board` - Current board state

**Returns:**
- `Move[]` - Array of valid moves

**Example:**
```typescript
const validMoves = validator.getValidMoves(board);
console.log('Valid moves count:', validMoves.length);
```

---

##### `addRule(rule: ValidationRule): void`

Adds a custom validation rule.

**Parameters:**
- `rule` - Validation rule

**Example:**
```typescript
validator.addRule({
  name: 'no-diagonal-moves',
  validate: (move, board) => {
    const rowDiff = Math.abs(move.to.row - move.from.row);
    const colDiff = Math.abs(move.to.col - move.from.col);
    return rowDiff <= 1 && colDiff <= 1;
  }
});
```

---

## MoveHistory API

**Location:** `src/engine/systems/MoveHistory.ts`

### Class: MoveHistory

Manages move history for undo/redo.

#### Methods

##### `push(move: Move): void`

Adds a move to history.

**Parameters:**
- `move` - Move to add

**Example:**
```typescript
history.push({
  from: { row: 0, col: 0 },
  to: { row: 0, col: 1 },
  type: 'slide'
});
```

---

##### `undo(): Move | null`

Pops the last move from history.

**Returns:**
- `Move | null` - Undo move or null if none

**Example:**
```typescript
const move = history.undo();
if (move) {
  console.log('Undid move:', move);
}
```

---

##### `redo(): Move | null`

Gets a move from redo stack.

**Returns:**
- `Move | null` - Redo move or null if none

**Example:**
```typescript
const move = history.redo();
if (move) {
  console.log('Redid move:', move);
}
```

---

##### `canUndo(): boolean`

Checks if undo is possible.

**Returns:**
- `boolean` - Can undo status

**Example:**
```typescript
if (history.canUndo()) {
  history.undo();
}
```

---

##### `canRedo(): boolean`

Checks if redo is possible.

**Returns:**
- `boolean` - Can redo status

**Example:**
```typescript
if (history.canRedo()) {
  history.redo();
}
```

---

##### `getCount(): number`

Gets the number of moves in history.

**Returns:**
- `number` - Move count

**Example:**
```typescript
console.log('Total moves:', history.getCount());
```

---

##### `clear(): void`

Clears all history.

**Example:**
```typescript
history.clear();
```

---

##### `getHistory(): Move[]`

Gets the full move history.

**Returns:**
- `Move[]` - Copy of history

**Example:**
```typescript
const moves = history.getHistory();
console.log('All moves:', moves);
```

---

## Persistence API

**Location:** `src/persistence/PersistenceManager.ts`

### Class: PersistenceManager

Unified interface for data persistence.

#### Constructor

```typescript
constructor(strategy?: PersistenceStrategy)
```

**Example:**
```typescript
const manager = new PersistenceManager();
```

#### Methods

##### `saveGameState(state: GameState): Promise<void>`

Saves game state to storage.

**Parameters:**
- `state` - Game state to save

**Example:**
```typescript
const state = engine.getState();
await manager.saveGameState(state);
console.log('Game saved');
```

---

##### `loadGameState(): Promise<GameState | null>`

Loads game state from storage.

**Returns:**
- `Promise<GameState | null>` - Loaded state or null

**Example:**
```typescript
const state = await manager.loadGameState();
if (state) {
  engine.initialize(state);
}
```

---

##### `save(key: string, data: any): Promise<void>`

Saves arbitrary data.

**Parameters:**
- `key` - Storage key
- `data` - Data to save

**Example:**
```typescript
await manager.save('settings', { theme: 'dark', sound: true });
```

---

##### `load(key: string): Promise<any>`

Loads arbitrary data.

**Parameters:**
- `key` - Storage key

**Returns:**
- `Promise<any>` - Loaded data or null

**Example:**
```typescript
const settings = await manager.load('settings');
console.log('Settings:', settings);
```

---

##### `delete(key: string): Promise<void>`

Deletes data from storage.

**Parameters:**
- `key` - Storage key

**Example:**
```typescript
await manager.delete('old-data');
```

---

##### `clear(): Promise<void>`

Clears all data from storage.

**Example:**
```typescript
await manager.clear();
```

---

##### `exportData(): Promise<string>`

Exports all data as JSON string.

**Returns:**
- `Promise<string>` - Exported data

**Example:**
```typescript
const exportString = await manager.exportData();
downloadFile('game-data.json', exportString);
```

---

##### `importData(jsonString: string): Promise<void>`

Imports data from JSON string.

**Parameters:**
- `jsonString` - JSON data to import

**Example:**
```typescript
const jsonString = readFile('game-data.json');
await manager.importData(jsonString);
```

---

## Animation API

**Location:** `src/animation/core/AnimationEngine.ts`

### Class: AnimationEngine

Manages animations.

#### Methods

##### `add(frame: AnimationFrame): number`

Adds an animation frame.

**Parameters:**
- `frame` - Animation frame to add

**Returns:**
- `number` - Frame ID

**Example:**
```typescript
const frameId = animationEngine.add({
  id: Date.now(),
  startTime: performance.now(),
  duration: 300,
  easing: Easing.easeOutCubic,
  from: 0,
  to: 100,
  onUpdate: (value) => {
    element.style.transform = `translateX(${value}px)`;
  },
  onComplete: () => {
    console.log('Animation complete');
  }
});
```

---

##### `cancel(id: number): void`

Cancels an animation.

**Parameters:**
- `id` - Frame ID

**Example:**
```typescript
animationEngine.cancel(frameId);
```

---

##### `start(): void`

Starts the animation engine.

**Example:**
```typescript
animationEngine.start();
```

---

##### `stop(): void`

Stops the animation engine.

**Example:**
```typescript
animationEngine.stop();
```

---

##### `animateTileMove(element: HTMLElement, from: Position, to: Position, options?: AnimationOptions): Promise<void>`

Animates a tile move.

**Parameters:**
- `element` - DOM element to animate
- `from` - Start position
- `to` - End position
- `options` - Animation options

**Returns:**
- `Promise<void>` - Completes when animation finishes

**Example:**
```typescript
await animationEngine.animateTileMove(
  tileElement,
  { row: 0, col: 0 },
  { row: 0, col: 1 },
  { duration: 300, easing: Easing.easeInOutQuad }
);
```

---

## Performance Monitor API

**Location:** `src/performance/PerformanceMonitor.ts`

### Class: PerformanceMonitor

Tracks performance metrics.

#### Methods

##### `subscribe(listener: (metric: PerformanceMetric) => void): void`

Subscribes to performance updates.

**Parameters:**
- `listener` - Metric listener function

**Example:**
```typescript
monitor.subscribe((metric) => {
  console.log(`${metric.name}: ${metric.value}`);
});
```

---

##### `getMetric(name: string): number | undefined`

Gets a specific metric value.

**Parameters:**
- `name` - Metric name

**Returns:**
- `number | undefined` - Metric value

**Example:**
```typescript
const lcp = monitor.getMetric('LCP');
console.log('LCP:', lcp);
```

---

##### `getAllMetrics(): Record<string, number>`

Gets all metrics.

**Returns:**
- `Record<string, number>` - All metrics

**Example:**
```typescript
const metrics = monitor.getAllMetrics();
console.log('All metrics:', metrics);
```

---

##### `shouldAlert(metric: string): boolean`

Checks if metric exceeds budget.

**Parameters:**
- `metric` - Metric name

**Returns:**
- `boolean` - Alert status

**Example:**
```typescript
if (monitor.shouldAlert('LCP')) {
  console.warn('LCP exceeds budget!');
}
```

---

## Stores API

**Location:** `src/stores/index.ts`

### Game Store

Main game state store.

```typescript
import { gameStore } from '@stores/gameStore';

// Update state
gameStore.update((state) => ({
  ...state,
  moves: state.moves + 1
}));

// Subscribe to changes
gameStore.subscribe((state) => {
  console.log('State changed:', state);
});

// Get current state
const state = get(gameStore);
```

---

### Derived Stores

Computed values from game state.

```typescript
import { canUndo, canRedo, isGameWon } from '@stores/gameStore';

// Subscribe to derived state
canUndo.subscribe((canUndoMove) => {
  console.log('Can undo:', canUndoMove);
});

// Use in template
$: if ($isGameWon) {
  console.log('Game won!');
}
```

---

## CrossTabSync API

**Location:** `src/persistence/CrossTabSync.ts`

### Class: CrossTabSync

Synchronizes data across browser tabs.

#### Constructor

```typescript
constructor(channelName?: string)

const sync = new CrossTabSync('puzzle-game');
```

#### Methods

##### `broadcast(event: string, data: any): Promise<void>`

Broadcasts data to other tabs.

**Parameters:**
- `event` - Event name
- `data` - Data to broadcast

**Example:**
```typescript
await sync.broadcast('game-state-updated', newState);
```

---

##### `on(event: string, handler: (data: any) => void): void`

Listens for events from other tabs.

**Parameters:**
- `event` - Event name
- `handler` - Handler function

**Example:**
```typescript
sync.on('game-state-updated', (data) => {
  console.log('State updated in another tab:', data);
  gameStore.set(data);
});
```

---

##### `close(): void`

Closes the sync channel.

**Example:**
```typescript
sync.close();
```

---

## Types

### GameState

```typescript
interface GameState {
  grid: Grid;
  isWon: boolean;
  moves: number;
  status: GameStatus;
  timestamp: number;
  score: number;
  level: number;
  timeElapsed: number;
  moveHistory: Move[];
  redoStack: Move[];
  schemaVersion: number;
}
```

### Move

```typescript
interface Move {
  from: Position;
  to: Position;
  type: MoveType;
  id?: number;
  timestamp?: number;
}
```

### Position

```typescript
interface Position {
  row: number;
  col: number;
}
```

### Grid

```typescript
type Grid = (Tile | null)[][];

interface Tile {
  id: number;
  value: number;
  position?: Position;
}
```

### ValidationResult

```typescript
interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

interface ValidationError {
  code: string;
  message: string;
  move: Move;
}
```

### ActionResult

```typescript
interface ActionResult<T = any> {
  success: boolean;
  data?: T;
  errors?: ValidationError[];
}
```

---

## Usage Examples

### Complete Game Flow

```typescript
import { GameEngine } from '@engine/core/GameEngine';
import { EventEmitter } from '@engine/core/EventEmitter';
import { Board } from '@engine/systems/Board';
import { MoveValidator } from '@engine/systems/MoveValidator';
import { MoveHistory } from '@engine/systems/MoveHistory';

// Setup
const eventEmitter = new EventEmitter();
const board = new Board({ rows: 4, cols: 4 });
const moveHistory = new MoveHistory();
const moveValidator = new MoveValidator();
const engine = new GameEngine({
  eventEmitter,
  board,
  moveHistory,
  moveValidator
});

// Listen to events
engine.eventEmitter.on('game:move', (state) => {
  console.log('Move made:', state.moves);
});

engine.eventEmitter.on('game:won', (state) => {
  alert(`You won in ${state.moves} moves!`);
});

// Make a move
const move = {
  from: { row: 0, col: 0 },
  to: { row: 0, col: 1 },
  type: 'slide' as const
};

const result = engine.makeMove(move);

if (!result.success) {
  console.error('Move failed:', result.errors);
}

// Undo the move
engine.undo();

// Save game
await manager.saveGameState(engine.getState());

// Load game
const savedState = await manager.loadGameState();
if (savedState) {
  // Initialize engine with saved state
  board.setGrid(savedState.grid);
  engine.getState() // etc.
}
```

---

**Last Updated:** 2025-10-31
**Version:** 1.0
