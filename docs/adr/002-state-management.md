# ADR-002: State Management Strategy - Svelte Native Stores

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a state management solution for our puzzle game that must handle:
- Game board state
- Player progress
- Move history (undo/redo)
- UI state
- Persistence across sessions
- Time-travel debugging capability
- Predictable state transitions

The solution should integrate seamlessly with Svelte and provide excellent TypeScript support.

## Decision

We will use **Svelte Native Stores** as our primary state management solution.

### Store Architecture

```typescript
// Core stores
gameStore          // Main game state
boardStore         // Board grid state
playerStore        // Player progress & stats
settingsStore      // User preferences
uiStore           // UI state (modals, menus)

// Specialized stores
moveHistoryStore   // Undo/redo stack
animationStore     // Animation state
performanceStore   // Performance metrics
```

## Rationale

### Why Svelte Native Stores?

1. **Framework Integration** (Score: 5/5)
   - Built into Svelte core
   - No external dependencies
   - Seamless reactivity
   - Automatic subscription/unsubscription

2. **TypeScript Support** (Score: 5/5)
   - Excellent type inference
   - Generic store implementations
   - Type-safe updates
   - IntelliSense support

3. **Performance** (Score: 5/5)
   - Fine-grained reactivity
   - Only updates subscribed components
   - Minimal overhead
   - No intermediate layers

4. **Simplicity** (Score: 5/5)
   - Minimal API surface
   - Easy to learn
   - Clear patterns
   - Self-documenting code

5. **Developer Experience** (Score: 5/5)
   - Built-in reactive statements
   - Automatic dependency tracking
   - Simple store factories
   - Integrated with Svelte devtools

### Alternatives Considered

#### Redux (Score: 3/5)
**Pros:**
- Time-travel debugging
- Predictable state updates
- Middleware support
- DevTools ecosystem

**Cons:**
- Excessive boilerplate
- Steep learning curve
- Not Svelte-native
- Performance overhead
- Complex for simple games

**Verdict:** Overkill for our needs

#### Zustand (Score: 4/5)
**Pros:**
- Lightweight
- Simple API
- Good TypeScript support
- No providers needed

**Cons:**
- Not Svelte-native
- External dependency
- Less reactive than Svelte stores

**Verdict:** Good option, but native stores are simpler

#### Context API (Score: 3/5)
**Pros:**
- Built into Svelte
- No dependencies
- Component-scoped

**Cons:**
- Manual subscription
- No computed values
- Can't handle complex state
- Re-renders on every change

**Verdict:** Too limited for game state

#### EventEmitter (Score: 3/5)
**Pros:**
- Flexible
- Decoupled architecture
- Good for game events

**Cons:**
- No built-in reactivity
- Manual listener management
- No state persistence
- Not TypeScript-friendly

**Verdict:** Use for game events, not state

### Store Types

#### Writable Stores
- `gameStore` - Full game state
- `settingsStore` - User preferences
- `uiStore` - UI visibility states

#### Readable Stores
- `performanceStore` - Immutable metrics
- `derived stores` - Computed from other stores

#### Custom Stores
```typescript
// Persistence middleware
const persistedStore = persistent(gameStore, {
  key: 'game-state',
  version: 1
});

// Time-travel store
const timeTravelStore = timeTravel(gameStore);

// Validation middleware
const validatedStore = validate(gameStore, validationSchema);
```

## Implementation

### Store Structure

```
src/stores/
├── index.ts          // Export all stores
├── gameStore.ts      // Main game state
├── boardStore.ts     // Board-specific state
├── playerStore.ts    // Player progress
├── settingsStore.ts  // User preferences
├── uiStore.ts       // UI state
├── historyStore.ts  // Undo/redo
└── utils/
    ├── persistence.ts
    ├── validation.ts
    └── timeTravel.ts
```

### Example Implementation

```typescript
// gameStore.ts
import { writable, derived } from 'svelte/store';
import type { GameState } from '@engine/types';

export const gameStore = writable<GameState>({
  grid: [],
  isWon: false,
  moves: 0,
  status: 'playing',
  timestamp: Date.now()
});

// Derived store for win condition
export const isGameWon = derived(
  gameStore,
  ($game) => $game.isWon
);

// Store with persistence
export const persistedGameStore = persistent(gameStore, {
  key: 'game-state',
  version: 1,
  migration: {
    0: (oldState) => migrateToV1(oldState)
  }
});
```

### State Shape

```typescript
interface GameState {
  // Board state
  grid: Grid;

  // Game progress
  isWon: boolean;
  moves: number;
  status: GameStatus;
  timestamp: number;

  // Player stats
  score: number;
  level: number;
  timeElapsed: number;

  // History
  moveHistory: Move[];
  redoStack: Move[];

  // Meta
  schemaVersion: number;
}
```

## Implications

### Positive
- Minimal learning curve
- No external dependencies
- Excellent TypeScript support
- Automatic memory management
- Integrated with Svelte ecosystem

### Challenges
- No built-in time-travel debugging
- Manual middleware implementation
- Store composition can be complex

### Mitigations
- Custom time-travel utilities
- Store factory patterns
- Strong documentation
- Example implementations

## Testing Strategy

### Store Tests
- State transition tests
- Persistence tests
- Validation tests
- Computed store tests

### Example Test
```typescript
describe('gameStore', () => {
  it('should transition to won state', () => {
    gameStore.update(state => ({ ...state, isWon: true }));
    expect(get(isGameWon)).toBe(true);
  });
});
```

## Status

**Accepted** - Implementation complete in Stage 1.2

## Review Date

End of Phase 2

## References

- [Svelte Stores Documentation](https://svelte.dev/docs/svelte-store)
- [State Management POC](./pocs/state-management/)
- [Store Utilities](../stores/utils/)
- [Testing Stores](../tests/stores/)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
