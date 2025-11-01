# ADR-004: Event System Integration Pattern

**Date:** 2025-11-01
**Status:** Accepted
**Deciders:** Senior Development Team

## Context

Phase 3.1 requires integrating the PuzzleGame engine with the Svelte UI layer through the GameEngineBridge. The game engine operates independently and needs to communicate state changes, events, and updates to the reactive Svelte components.

The existing GameEngineBridge expects game instances to implement an event system interface (`on`, `dispatch`, `getState`) that wasn't present in the PuzzleGame class, creating a compatibility gap.

## Decision

We will add an event system directly to the PuzzleGame class following the observer pattern, enabling it to emit events for state changes and receive event subscriptions from the GameEngineBridge.

### Implementation Details

#### 1. Event System Methods Added to PuzzleGame

```typescript
// Event listener storage
private eventListeners: Map<string, Function[]> = new Map();

// Register event listener
on(event: string, callback: Function): void {
  if (!this.eventListeners.has(event)) {
    this.eventListeners.set(event, []);
  }
  this.eventListeners.get(event)!.push(callback);
}

// Remove event listener
off(event: string, callback: Function): void {
  const listeners = this.eventListeners.get(event);
  if (listeners) {
    const index = listeners.indexOf(callback);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }
}

// Dispatch event to all listeners
dispatch(event: string, data?: any): void {
  const listeners = this.eventListeners.get(event);
  if (listeners) {
    listeners.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in event listener for ${event}:`, error);
      }
    });
  }
}
```

#### 2. State Synchronization Method

```typescript
// Get state formatted for GameEngineBridge
getState(): any {
  const grid = this.board.getGrid();
  const scoreInfo = this.getScoreInfo();
  const levelInfo = this.getLevelInfo();

  return {
    status: this.gameState.gameStatus,
    score: scoreInfo.score,
    level: levelInfo.currentLevel,
    moves: levelInfo.movesRemaining,
    board: { grid: grid },
    combo: scoreInfo.currentCombo,
    maxCombo: scoreInfo.maxCombo
  };
}
```

#### 3. Event Emission Points

Events are dispatched at key game state transitions:

- **`game:state`** - Initialized, on any state change, and after moves
- **`tile:match`** - When matches are found and cleared
- **`score:update`** - When score changes
- **`game:over`** - When win or lose conditions are met

#### 4. Svelte Component Integration

The `PuzzleGame.svelte` component wraps the engine class:

```typescript
// Initialize game engine
puzzleGame = new PuzzleGame();
puzzleGame.initializeGame();

// Register event listeners
puzzleGame.on('game:state', handleGameStateUpdate);
puzzleGame.on('tile:match', handleTileMatch);
puzzleGame.on('score:update', handleScoreUpdate);
puzzleGame.on('game:over', handleGameOver);

// Bridge to Svelte stores
gameEngineBridge.initialize(puzzleGame);
```

## Consequences

### Positive

1. **Loose Coupling**: Game engine and UI remain independent, communicating only through events
2. **Reactive Updates**: Svelte stores automatically update when game state changes
3. **Testability**: Event system enables easy mocking and testing
4. **Extensibility**: Easy to add new event types without modifying core game logic
5. **Standard Interface**: All game engines can implement the same `on/dispatch/getState` interface

### Negative

1. **Memory Management**: Need to properly clean up event listeners to avoid leaks
2. **Error Handling**: Errors in one listener can affect others (mitigated with try-catch)
3. **Type Safety**: Using `Function` type loses type information (acceptable for event system)

### Neutral

1. **Performance**: Small overhead from event system, but negligible compared to game logic
2. **Complexity**: Adds another layer to the architecture

## Testing Strategy

### Unit Tests
- Event listener registration/removal
- Event dispatch with correct data
- State format validation
- Integration with GameEngineBridge

### Integration Tests
- Game state initialization
- Move validation through engine
- Score tracking updates
- Win/lose condition detection

### Test Coverage
All integration tests passing (16/16):
- Event System Integration (3 tests)
- Game State Management (3 tests)
- Move Validation (4 tests)
- Score Tracking (2 tests)
- Bridge Integration (3 tests)
- Undo/Redo Support (1 test)

## Alternative Approaches Considered

### 1. Polling State from Bridge
**Rejected** - Would be inefficient and wouldn't provide real-time updates.

### 2. Callback Functions Instead of Events
**Rejected** - Less flexible, harder to have multiple subscribers, not extensible.

### 3. Observable Pattern with rxjs
**Rejected** - Adds dependency for simple event system, over-engineering for this use case.

### 4. Direct Store Updates from Engine
**Rejected** - Violates separation of concerns, couples engine directly to Svelte.

## Example Usage

```typescript
// Parent component
<PuzzleGame bind:this={gameComponent} autoStart={true}>
  <GameBoard
    {gameComponent}
    on:move={(e) => handleMove(e.detail)}
    slot
  />
</PuzzleGame>

// In script
function handleMove(moveData) {
  gameComponent.attemptSwap(moveData.from, moveData.to);
}
```

## Migration Path

1. Existing game engines can implement the same event interface
2. GameEngineBridge provides consistent integration layer
3. No breaking changes to existing Svelte stores
4. New games can use PuzzleGame as a reference implementation

## References

- [GameEngineBridge](../lib/svelte-bridge/GameEngineBridge.ts)
- [PuzzleGame](../engine/puzzle/demo/PuzzleGameDemo.ts)
- [PuzzleGame.svelte](../components/game/PuzzleGame.svelte)
- [Integration Tests](../components/game/tests/PuzzleGame.integration.test.ts)

---

**Review Date:** 2026-05-01
**Related ADRs:** ADR-002 (Game Engine Architecture), ADR-003 (Svelte Integration)
