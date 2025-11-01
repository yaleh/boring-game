# Architecture Overview

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        UI Layer                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Routes     │  │ Components   │  │    Stores    │          │
│  │   (Pages)    │  │  (43 total)  │  │ (State Mgmt) │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Animation   │  │   Event      │  │   Cross-tab  │          │
│  │   System     │  │   System     │  │   Sync       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Game Logic Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Game       │  │     Board    │  │ MoveValidator│          │
│  │   Engine     │  │   System     │  │   System     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐                             │
│  │     Move     │  │   Event      │                             │
│  │   History    │  │  Emitter     │                             │
│  └──────────────┘  └──────────────┘                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Persistence & Storage Layer                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Persistence  │  │   Schema     │  │   Cross-tab  │          │
│  │   Manager    │  │   Versioning │  │   Sync       │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐                             │
│  │   Storage    │  │  Strategies  │                             │
│  │   (Local/    │  │(LocalStorage,│                             │
│  │  IndexedDB)  │  │  IndexedDB)  │                             │
│  └──────────────┘  └──────────────┘                             │
└─────────────────────────────────────────────────────────────────┘
```

### Architecture Principles

#### 1. Separation of Concerns
- **UI Layer:** Rendering, user interaction, visual feedback
- **Logic Layer:** Game rules, validation, state transitions
- **Storage Layer:** Data persistence, schema migration, sync

#### 2. Dependency Injection
All dependencies injected, not hard-coded:

```typescript
// GameEngine receives dependencies
const engine = new GameEngine({
  eventEmitter,
  board,
  moveValidator,
  moveHistory
});
```

**Benefits:**
- Easy testing (inject mocks)
- Flexible configuration
- Clear dependencies
- Swap implementations

#### 3. Event-Driven Architecture
Pub-sub pattern for loose coupling:

```typescript
// Emitting events
engine.eventEmitter.emit('game:move', newState);

// Subscribing to events
engine.eventEmitter.on('game:move', (state) => {
  // React to move
});

// UI listens to engine events
gameStore.subscribe((state) => {
  // Update reactive UI
});
```

**Benefits:**
- Decoupled modules
- Easy to test
- Flexible data flow
- Multiple listeners

#### 4. Immutable Updates
All state updates are immutable:

```typescript
// Good: Returns new object
gameStore.update((state) => ({
  ...state,
  moves: state.moves + 1
}));

// Bad: Mutates directly (don't do this)
gameStore.moves++;
```

**Benefits:**
- Easier debugging
- Time-travel possible
- Predictable updates
- Svelte reactivity works

## Module Relationships

### GameEngine (Core Orchestrator)

```mermaid
graph TD
    A[GameEngine] --> B[EventEmitter]
    A --> C[Board]
    A --> D[MoveValidator]
    A --> E[MoveHistory]

    C --> F[Grid]
    C --> G[Tile]

    D --> H[Validation Rules]
    E --> I[Undo/Redo Stack]
```

**Responsibilities:**
- Orchestrates all game systems
- Validates and executes moves
- Maintains game state
- Emits events
- Provides public API

### State Flow Diagram

```
User Interaction
      │
      ▼
UI Component
      │
      ▼
GameEngine.makeMove()
      │
      ▼
MoveValidator.validateMove()
      │
      ▼
Board.moveTile()
      │
      ▼
MoveHistory.push()
      │
      ▼
EventEmitter.emit('game:move')
      │
      ▼
gameStore.update()
      │
      ▼
UI Re-renders
```

### Data Flow

#### 1. Initialization
```
1. App starts
2. Create GameEngine with DI container
3. Initialize Board with default grid
4. Emit 'game:initialized' event
5. gameStore subscribes and updates UI
6. UI renders initial state
```

#### 2. User Makes Move
```
1. User clicks/drag tile
2. Component emits event or calls store action
3. Store calls engine.makeMove()
4. Engine validates move
5. If valid:
   a. Board executes move
   b. History records move
   b. State updates
   c. Events emitted
6. UI subscribes and re-renders
```

#### 3. Save/Load
```
Save:
1. gameStore triggers save
2. PersistenceManager serializes state
3. SchemaVersionManager adds version
4. StorageStrategy saves data

Load:
1. App starts
2. PersistenceManager loads data
3. SchemaVersionManager migrates if needed
4. Deserializes to GameState
5. Engine initializes with loaded state
6. UI renders loaded state
```

## Component Hierarchy

### Component Tree

```
App
├── Router
│   ├── Menu Route
│   │   ├── Header
│   │   ├── MainMenu
│   │   │   ├── Button
│   │   │   ├── Card
│   │   │   └── Icon
│   │   └── Navigation
│   │
│   ├── Game Route
│   │   ├── GameBoard
│   │   │   ├── Grid
│   │   │   ├── Tile[]
│   │   │   └── TileGroup
│   │   ├── GameHUD
│   │   │   ├── ScoreDisplay
│   │   │   ├── MoveCounter
│   │   │   ├── Timer
│   │   │   └── GameControls
│   │   │       ├── Button
│   │   │       └── Menu
│   │   │
│   │   └── GameOverlay
│   │       ├── Modal
│   │       ├── Toast
│   │       └── Dialog
│   │
│   ├── Leaderboard Route
│   │   ├── Table
│   │   ├── List
│   │   └── Badge
│   │
│   ├── Settings Route
│   │   ├── Form
│   │   ├── Input
│   │   ├── Select
│   │   ├── Checkbox
│   │   └── Slider
│   │
│   └── Tutorial Route
│       ├── Stepper
│       ├── ProgressBar
│       └── Tooltip
│
└── Shared Components
    ├── LoadingScreen
    ├── ErrorBoundary
    ├── Portal
    └── AccessibilityAnnouncer
```

### Component Patterns

#### 1. Container Components
Handle logic and state:

```svelte
<!-- Container: owns state and logic -->
<script lang="ts">
  import { gameStore } from '@stores/gameStore';

  $: grid = $gameStore.grid;

  function handleMove(move: Move) {
    gameStore.makeMove(move);
  }
</script>

<GameBoard {grid} on:move={handleMove} />
```

#### 2. Presentational Components
Handle rendering only:

```svelte
<!-- Presentational: only renders -->
<script lang="ts">
  export let grid: Grid;
</script>

<div class="game-board">
  {#each grid as row}
    {#each row as tile}
      <Tile {tile} />
    {/each}
  {/each}
</div>
```

#### 3. Compound Components
Compose functionality:

```svelte
<Menu>
  <MenuTrigger>
    <Button>Open Menu</Button>
  </MenuTrigger>
  <MenuContent>
    <MenuItem>New Game</MenuItem>
    <MenuItem>Settings</MenuItem>
  </MenuContent>
</Menu>
```

## Performance Architecture

### Performance-Sensitive Areas

#### 1. Animation Loop
```typescript
// requestAnimationFrame for smooth 60fps
function animate() {
  const now = performance.now();
  const delta = now - lastFrame;

  // Update animations
  updateAnimations(delta);

  // Render at 60fps
  if (delta >= 16.67) { // 1000ms / 60fps
    render();
    lastFrame = now;
  }

  requestAnimationFrame(animate);
}
```

#### 2. Component Updates
```typescript
// Use $: reactive statements for efficient updates
<script>
  $: if (grid) {
    // Only updates when grid changes
    updateDisplay(grid);
  }
</script>

<!-- Svelte's reactivity ensures minimal re-renders -->
<div>{$gameStore.score}</div>
```

#### 3. Store Updates
```typescript
// Use derived stores to avoid recalculation
export const canUndo = derived(
  gameStore,
  ($game) => $game.moveHistory.length > 0
);
```

### Bundle Structure

```
assets/
├── index-[hash].js         0.39 KB    # Main app
├── vendor-[hash].js        45.2 KB    # Dependencies
├── svelte-[hash].js        12.8 KB    # Svelte runtime
├── engine-[hash].js        8.5 KB     # Game engine
└── index-[hash].css        0.8 KB     # Styles

Total: ~68 KB (gzipped)
```

## Testing Architecture

### Test Pyramid

```
┌─────────────────────────────────────┐
│     E2E Tests (5%)                  │
│   - Critical user flows             │
│   - ~10 tests                       │
│   - Playwright                      │
└─────────────────────────────────────┘
             ▲
             │
┌─────────────────────────────────────┐
│ Integration Tests (25%)             │
│ - Module interactions               │
│ - ~65 tests                         │
│ - Vitest + Testing Library          │
└─────────────────────────────────────┘
             ▲
             │
┌─────────────────────────────────────┐
│   Unit Tests (70%)                  │
│ - Pure functions                    │
│ - ~180 tests                        │
│ - Vitest                            │
└─────────────────────────────────────┘
```

### Test Structure

```
tests/
├── unit/
│   ├── engine/          # Game engine tests
│   │   ├── GameEngine.spec.ts
│   │   ├── Board.spec.ts
│   │   └── MoveValidator.spec.ts
│   ├── stores/          # State management tests
│   ├── utils/           # Utility tests
│   └── validation/      # Validation tests
│
├── integration/
│   ├── game-flow.spec.ts       # Complete game flow
│   ├── persistence.spec.ts     # Save/load flow
│   └── animation.spec.ts       # Animation integration
│
├── component/
│   ├── GameBoard.spec.ts
│   ├── Tile.spec.ts
│   └── ...
│
└── e2e/
    ├── new-game.spec.ts
    ├── complete-game.spec.ts
    └── save-load.spec.ts
```

## Deployment Architecture

### Build Pipeline

```
Source Code
    │
    ▼
TypeScript Compilation
    │
    ▼
Svelte Compilation
    │
    ▼
Vite Bundling
    │
    ▼
└── Code Splitting
    │
    ▼
Minification (Terser)
    │
    ▼
Compression (Gzip/Brotli)
    │
    ▼
dist/
├── assets/
│   ├── *.js      # JavaScript bundles
│   ├── *.css     # Stylesheets
│   └── *.svg     # Assets
├── index.html    # Entry point
└── manifest.json # PWA manifest (optional)
```

### Environment Configuration

```typescript
// vite.config.ts
export default defineConfig(({ mode }) => {
  return {
    define: {
      __DEV__: mode === 'development',
      __PROD__: mode === 'production',
      __VERSION__: JSON.stringify(process.env.npm_package_version)
    }
  };
});

// Usage
if (__DEV__) {
  console.log('Development mode');
}
```

## Extension Points

### Adding New Game Rules

1. Extend MoveValidator:

```typescript
export class CustomMoveValidator extends MoveValidator {
  validateCustomMove(move: CustomMove): ValidationResult {
    // Implement custom validation
    return { isValid: true, errors: [] };
  }
}
```

2. Inject into GameEngine:

```typescript
const engine = new GameEngine({
  eventEmitter,
  board,
  moveValidator: new CustomMoveValidator(),
  moveHistory
});
```

### Adding Persistence Strategy

1. Implement PersistenceStrategy:

```typescript
export class CloudStorageStrategy implements PersistenceStrategy {
  async load(key: string): Promise<any> {
    return await api.get(`/storage/${key}`);
  }

  async save(key: string, data: any): Promise<void> {
    await api.post(`/storage/${key}`, data);
  }
}
```

2. Register strategy:

```typescript
const manager = new PersistenceManager();
manager.registerStrategy('cloud', new CloudStorageStrategy());
manager.setStrategy('cloud');
```

### Adding Animation

1. Create animation function:

```typescript
export function customTileAnimation(
  element: HTMLElement,
  from: Position,
  to: Position
): Promise<void> {
  return new Promise((resolve) => {
    // Implementation
    resolve();
  });
}
```

2. Use in component:

```svelte
<script>
  import { customTileAnimation } from '@animation/custom';

  async function animateTile() {
    await customTileAnimation(element, from, to);
  }
</script>
```

## Security Considerations

### Data Validation

```typescript
// Validate all external data
function validateGameState(data: unknown): GameState {
  if (!isValidGameState(data)) {
    throw new ValidationError('Invalid game state');
  }
  return data as GameState;
}
```

### Content Security Policy

```html
<!-- index.html -->
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self';
               style-src 'self' 'unsafe-inline';
               img-src 'self' data:;">
```

### XSS Prevention

```svelte
<!-- Svelte escapes HTML by default -->
<div>{userInput}</div>  <!-- Safe: HTML escaped -->

<!-- Only use {@html} when you control the content -->
{@html trustedHTML}     <!-- Only if trusted -->
```

## Monitoring & Observability

### Performance Monitoring

```typescript
// Web Vitals
import { getCLS, getLCP } from 'web-vitals';

getCLS(console.log);
getLCP(console.log);

// Custom metrics
const perf = new PerformanceMonitor();
perf.measureFunction('makeMove', () => {
  engine.makeMove(move);
});
```

### Error Tracking

```typescript
// Error boundary
class ErrorBoundary {
  component: any;
  error: Error | null = null;

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('Component error:', error, errorInfo);
  }
}
```

## Summary

This architecture provides:
- ✅ Clear separation of concerns
- ✅ Testable, maintainable code
- ✅ High performance (60fps, <500KB)
- ✅ Scalable structure
- ✅ Developer-friendly

**Key Takeaways:**
1. Dependency injection enables flexibility
2. Event-driven architecture decouples modules
3. Immutable state ensures predictability
4. Layered architecture separates concerns
5. Performance is built-in, not bolted-on

---

**Last Updated:** 2025-10-31
**Version:** 1.0
