# ADR-004: Game Engine Architecture - Dependency Injection

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a core game engine that:
- Orchestrates game logic independently from UI
- Provides dependency injection for testability
- Implements event-driven architecture
- Supports undo/redo functionality
- Validates all moves
- Emits events for state changes
- Maintains move history

## Decision

We will implement a **modular game engine with dependency injection** following these principles:

```
┌─────────────────────────────────────┐
│         GameEngine                  │
│    (Orchestration Layer)            │
├─────────────────────────────────────┤
│  Core Systems                       │
│  ├── EventEmitter                   │
│  ├── Board                          │
│  ├── MoveValidator                  │
│  └── MoveHistory                    │
├─────────────────────────────────────┤
│  Integration Layer                  │
│  ├── State Management               │
│  ├── Persistence                    │
│  └── UI Events                      │
└─────────────────────────────────────┘
```

### Dependency Injection Container

```typescript
interface DependencyContainer {
  eventEmitter: EventEmitter;
  board: Board;
  moveValidator: MoveValidator;
  moveHistory: MoveHistory;
}

const container: DependencyContainer = {
  eventEmitter: new EventEmitter(),
  board: new Board(config),
  moveValidator: new MoveValidator(rules),
  moveHistory: new MoveHistory()
};

const engine = new GameEngine(container);
```

## Rationale

### Why Dependency Injection?

1. **Testability** (Score: 5/5)
   - Easy to mock dependencies
   - Inject test doubles
   - Unit testing isolation
   - No hidden dependencies

2. **Flexibility** (Score: 5/5)
   - Swap implementations
   - Custom validation rules
   - Alternative storage strategies
   - Feature flags for testing

3. **Separation of Concerns** (Score: 5/5)
   - Clear module boundaries
   - Single responsibility
   - Independent evolution
   - Easier debugging

4. **Maintainability** (Score: 5/5)
   - Easy to understand dependencies
   - Configuration in one place
   - Clear contracts (interfaces)
   - Reduced coupling

### Core Systems

#### 1. EventEmitter (Pub-Sub Pattern)
```typescript
interface EventEmitter {
  emit<T>(event: string, data: T): void;
  on<T>(event: string, handler: (data: T) => void): void;
  off(event: string, handler: Function): void;
}

// Usage
engine.eventEmitter.on('game:move', (state) => {
  // Handle move event
});
```

**Why:** Decouples game logic from UI, enables reactive updates

#### 2. Board (State Management)
```typescript
class Board {
  private grid: Grid;
  private dimensions: BoardDimensions;

  constructor(dimensions: BoardDimensions);
  getGrid(): Grid;
  setGrid(grid: Grid): void;
  getTile(position: Position): Tile | null;
  setTile(position: Position, tile: Tile): void;
  moveTile(from: Position, to: Position): boolean;
  validatePosition(position: Position): boolean;
}
```

**Why:** Centralized grid management, validation, and manipulation

#### 3. MoveValidator (Business Logic)
```typescript
class MoveValidator {
  validateMove(move: Move, board: Board): ValidationResult;
  validatePosition(position: Position, board: Board): boolean;
  getValidMoves(board: Board): Move[];
}

interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}
```

**Why:** Enforces game rules, provides clear feedback

#### 4. MoveHistory (Undo/Redo)
```typescript
class MoveHistory {
  push(move: Move): void;
  undo(): Move | null;
  redo(): Move | null;
  canUndo(): boolean;
  canRedo(): boolean;
  clear(): void;
}
```

**Why:** Essential for puzzle games, enables time-travel debugging

### Alternatives Considered

#### Singleton Pattern (Score: 3/5)
**Pros:**
- Simple access
- Global state

**Cons:**
- Hidden dependencies
- Hard to test
- Tight coupling
- No flexibility

**Verdict:** Anti-pattern for game engines

#### Service Locator (Score: 3/5)
**Pros:**
- Decouples creation
- Runtime flexibility

**Cons:**
- Magic dependencies
- Runtime errors
- Hard to trace

**Verdict:** Hides too much complexity

#### Direct Instantiation (Score: 2/5)
**Pros:**
- Simple code

**Cons:**
- Tight coupling
- Hard to test
- No flexibility
- Hidden dependencies

**Verdict:** Not suitable for testable architecture

#### Factory Pattern (Score: 4/5)
**Pros:**
- Flexible creation
- Some testability

**Cons:**
- More boilerplate
- Less clear than DI
- Still can be complex

**Verdict:** Good for complex object graphs

## Implementation

### GameEngine Class

```typescript
export class GameEngine {
  private eventEmitter: EventEmitter;
  private moveHistory: MoveHistory;
  private board: Board;
  private validator: MoveValidator;
  private gameState: GameState;

  constructor(config: GameEngineConfig) {
    // Inject dependencies
    this.eventEmitter = config.eventEmitter;
    this.moveHistory = config.moveHistory;
    this.board = config.board;
    this.validator = config.validator || new MoveValidator();

    // Initialize game state
    this.gameState = this.initializeGame();

    // Emit initialization event
    this.eventEmitter.emit('game:initialized', this.gameState);
  }

  makeMove(move: Move): ActionResult {
    // 1. Validate move
    const validation = this.validator.validateMove(move, this.board);
    if (!validation.isValid) {
      this.eventEmitter.emit('game:move:invalid', {
        move,
        errors: validation.errors
      });
      return { success: false, errors: validation.errors };
    }

    // 2. Apply move to board
    const success = this.board.moveTile(move.from, move.to);
    if (!success) {
      return { success: false, errors: [{ code: 'MOVE_FAILED', message: 'Could not execute move' }] };
    }

    // 3. Record in history
    this.moveHistory.push(move);

    // 4. Update game state
    this.updateGameState();

    // 5. Emit events
    this.eventEmitter.emit('game:move', this.gameState);
    this.eventEmitter.emit('game:state:changed', this.gameState);

    return { success: true, data: this.gameState };
  }

  undo(): ActionResult {
    const move = this.moveHistory.undo();
    if (!move) {
      return { success: false, errors: [{ code: 'NO_MOVE', message: 'Nothing to undo' }] };
    }

    // Reverse the move
    const reverseMove: Move = {
      from: move.to,
      to: move.from,
      type: move.type
    };

    this.board.moveTile(reverseMove.from, reverseMove.to);
    this.updateGameState();

    this.eventEmitter.emit('game:undo', this.gameState);
    return { success: true, data: this.gameState };
  }

  private initializeGame(): GameState {
    return {
      grid: this.board.initializeGrid(),
      isWon: false,
      moves: 0,
      status: 'playing',
      timestamp: Date.now()
    };
  }

  private updateGameState(): void {
    this.gameState.grid = this.board.getGrid();
    this.gameState.moves = this.moveHistory.getCount();
    this.gameState.isWon = this.checkWinCondition();
    this.gameState.status = this.determineGameStatus();
    this.gameState.timestamp = Date.now();
  }
}
```

### Event Types

```typescript
type GameEventMap = {
  'game:initialized': GameState;
  'game:move': GameState;
  'game:move:invalid': { move: Move; errors: ValidationError[] };
  'game:undo': GameState;
  'game:redo': GameState;
  'game:reset': GameState;
  'game:won': GameState;
  'game:state:changed': GameState;
};
```

## Testing Strategy

### Unit Tests
```typescript
describe('GameEngine', () => {
  let mockEventEmitter: MockEventEmitter;
  let mockBoard: MockBoard;
  let mockValidator: MockMoveValidator;
  let mockHistory: MockMoveHistory;
  let engine: GameEngine;

  beforeEach(() => {
    mockEventEmitter = new MockEventEmitter();
    mockBoard = new MockBoard();
    mockValidator = new MockMoveValidator();
    mockHistory = new MockMoveHistory();

    engine = new GameEngine({
      eventEmitter: mockEventEmitter,
      board: mockBoard,
      moveHistory: mockHistory,
      validator: mockValidator
    });
  });

  it('should validate moves before executing', () => {
    const move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' as const };
    mockValidator.setValidationResult({ isValid: true, errors: [] });

    const result = engine.makeMove(move);

    expect(mockValidator.validateMove).toHaveBeenCalledWith(move, mockBoard);
    expect(result.success).toBe(true);
  });

  it('should reject invalid moves', () => {
    const move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' as const };
    mockValidator.setValidationResult({
      isValid: false,
      errors: [{ code: 'INVALID_MOVE', message: 'Move not allowed' }]
    });

    const result = engine.makeMove(move);

    expect(result.success).toBe(false);
    expect(result.errors).toHaveLength(1);
  });
});
```

### Integration Tests
- Game flow tests
- Event emission tests
- State transition tests

## Implications

### Positive
- Highly testable architecture
- Clear separation of concerns
- Flexible and extensible
- Easy to understand dependencies
- Supports complex game logic

### Challenges
- More boilerplate than tightly-coupled code
- Requires DI container setup
- Need to maintain interfaces

### Mitigations
- Use factory functions to reduce boilerplate
- Document dependency requirements
- Provide example configurations

## Status

**Accepted** - Implementation complete in Stage 2.1

## Review Date

End of Phase 2

## References

- [Game Engine API Reference](../api/game-engine.md)
- [Engine Tests](../src/engine/tests/)
- [Event System Design](../design/events.md)
- [Dependency Injection Guide](../guides/dependency-injection.md)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
