# Game Engine Module

Core game engine for the boring puzzle game - framework-agnostic, testable, and extensible.

## Quick Start

```typescript
import { GameEngine, EventEmitter, MoveHistory, Board } from '@boring-game/engine';

// 1. Create dependencies
const eventEmitter = new EventEmitter();
const moveHistory = new MoveHistory(100);
const board = new Board({ rows: 3, cols: 3 });

// 2. Initialize engine
const engine = new GameEngine({
  eventEmitter,
  moveHistory,
  board
});

// 3. Listen to events
engine.getEventEmitter().on('game:move', (state) => {
  console.log('Moves:', state.moves);
});

// 4. Make moves
engine.makeMove({
  from: { row: 0, col: 0 },
  to: { row: 0, col: 1 },
  type: 'slide'
});

// 5. Undo/Redo
engine.undo();
engine.redo();
```

## Features

- ✅ Event-driven architecture
- ✅ Dependency injection
- ✅ Undo/redo functionality
- ✅ Comprehensive move validation
- ✅ Framework-agnostic design
- ✅ Type-safe with TypeScript
- ✅ 100% test coverage (49/49 tests passing)

## Architecture

```
EventEmitter ──┐
              │
MoveHistory ──┼──> GameEngine <──> Board
              │
MoveValidator ┘
```

## Core Classes

| Class | Purpose | Key Features |
|-------|---------|--------------|
| `GameEngine` | Main orchestration | Dependency injection, event emission |
| `EventEmitter` | Event system | Observer pattern, loose coupling |
| `Board` | Grid representation | Multiple neighbor strategies |
| `MoveValidator` | Move validation | Extensible rule engine |
| `MoveHistory` | Undo/redo | Command pattern, stack management |

## API Reference

### GameEngine

#### Constructor
```typescript
new GameEngine(config: {
  eventEmitter: EventEmitter;
  moveHistory: MoveHistory;
  board: Board;
  validator?: MoveValidator;
})
```

#### Methods
- `makeMove(move: Move): ActionResult<GameState>`
- `undo(): ActionResult<GameState>`
- `redo(): ActionResult<GameState>`
- `reset(): ActionResult<GameState>`
- `getGameState(): GameState`
- `getValidMoves(): Move[]`
- `isValidMove(move: Move): boolean`
- `serialize(): SerializedGame`
- `deserialize(data: SerializedGame): ActionResult<GameState>`
- `canUndo(): boolean`
- `canRedo(): boolean`
- `getEventEmitter(): EventEmitter`
- `getMoveHistory(): MoveHistory`
- `getBoard(): Board`

### EventEmitter

#### Methods
- `on<T>(event: string, listener: EventListener<T>, context?: any): void`
- `once<T>(event: string, listener: EventListener<T>, context?: any): void`
- `off<T>(event: string, listener: EventListener<T>): void`
- `emit<T>(event: string, data: T): void`
- `clear(event?: string): void`
- `listenerCount(event: string): number`

### Board

#### Constructor
```typescript
new Board(dimensions: { rows: number; cols: number })
```

#### Methods
- `setTileAt(position: Position, tile: Tile | null): void`
- `getTileAt(position: Position): Tile | null`
- `getTileById(id: number): Tile & Position | null`
- `removeTileAt(position: Position): void`
- `getNeighbors(position: Position, strategy?: NeighborStrategy): Position[]`
- `isValidPosition(position: Position): boolean`
- `forEachPosition(callback: (position: Position) => void): void`
- `findEmptyPosition(): Position | null`
- `copy(): Board`
- `isSolved(): boolean`
- `serialize(): { dimensions, grid }`
- `static deserialize(data): Board`

### MoveValidator

#### Constructor
```typescript
new MoveValidator(board: Board, config?: {
  rules: ValidationRule[];
  stopOnFirstError?: boolean;
})
```

#### Methods
- `validateMove(move: Move, context?: Partial<MoveContext>): ValidationResult`
- `simulateMove(move: Move, context?: Partial<MoveContext>): Board | null`
- `getValidMoves(context?: Partial<MoveContext>): Move[]`
- `addRule(rule: ValidationRule): void`
- `clearRules(): void`
- `setConfig(config: ValidationConfig): void`

### MoveHistory

#### Constructor
```typescript
new MoveHistory(maxSize: number = 100)
```

#### Methods
- `addMove(move: Move, stateSnapshot?: () => any): void`
- `undo(): Move | null`
- `redo(): Move | null`
- `canUndo(): boolean`
- `canRedo(): boolean`
- `getMoves(): Move[]`
- `clear(): void`
- `serialize(): { moves, redoStack, maxSize, nextId }`
- `static deserialize(data): MoveHistory`

## Testing

Run all tests:
```bash
npm test
```

Run with coverage:
```bash
npm run test:coverage
```

**Current Coverage:** 49/49 tests passing (100%)

## Integration Examples

### With Svelte
See [ARCHITECTURE.md](../docs/stage-2.1/ARCHITECTURE.md) for complete integration guide.

### With React
```typescript
import { GameEngine } from '@boring-game/engine';

function useGameEngine() {
  const [gameState, setGameState] = useState(null);

  useEffect(() => {
    const engine = new GameEngine(config);
    engine.getEventEmitter().on('game:state:changed', setGameState);
    return () => engine.getEventEmitter().clear();
  }, []);

  return { gameState, makeMove: (move) => engine.makeMove(move) };
}
```

## License

MIT
