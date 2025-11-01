# Architecture Diagrams

## React POC Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        React Application                         │
├─────────────────────────────────────────────────────────────────┤
│  Component Hierarchy                                             │
│                                                                  │
│  ┌─────────────────────────────────────────┐                    │
│  │              App Component               │                    │
│  │  - Game State (useState)                │                    │
│  │  - Game Logic Handler                   │                    │
│  │  - Persistence (useEffect)              │                    │
│  └─────────────────┬───────────────────────┘                    │
│                    │                                              │
│          ┌─────────┴─────────┐                                    │
│          │                   │                                    │
│          ▼                   ▼                                    │
│  ┌─────────────┐      ┌──────────────┐                          │
│  │ Grid Component │    │   UI Controls │                          │
│  │ - Render Grid  │    │ - Moves Counter│                          │
│  │ - Handle Clicks│    │ - New Game     │                          │
│  │ - Visual State │    │ - Win Message  │                          │
│  └─────────────┘      └──────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   State Management Layer                         │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │           React useState Hooks            │                   │
│  │  - grid: Grid (game board state)         │                   │
│  │  - moves: number (move counter)          │                   │
│  │  - isWon: boolean (win state)            │                   │
│  └──────────────────────────────────────────┘                   │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │              useEffect Hooks              │                   │
│  │  - Load state from localStorage          │                   │
│  │  - Save state to localStorage            │                   │
│  │  - Validate win condition                │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Game Logic Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │         gameLogic.ts Utilities            │                   │
│  │  - initializeGrid(): Grid                │                   │
│  │  - shuffleGrid(grid, moves): Grid        │                   │
│  │  - moveTile(grid, row, col): Grid | null │                   │
│  │  - isSolved(grid): boolean               │                   │
│  │  - findEmptySpace(grid): Position        │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Persistence Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │            localStorage API               │                   │
│  │  - saveGameState(grid, moves)            │                   │
│  │  - loadGameState(): State | null         │                   │
│  │  - JSON serialization                     │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

### React Data Flow

```
User Click
    │
    ▼
Grid Component onTileClick(row, col)
    │
    ▼
App Component handler
    │
    ▼
moveTile(gameState.grid, row, col)
    │
    ▼
Game Logic (pure function)
    │
    ▼
Returns new grid or null
    │
    ▼
setState({ ...gameState, grid: newGrid, moves: moves + 1 })
    │
    ▼
React re-renders affected components
    │
    ▼
useEffect detects state change
    │
    ▼
saveGameState() called
```

### React Key Architectural Decisions

1. **Component Composition**: App → Grid → Presentational pattern
2. **State Management**: useState for local state, useEffect for side effects
3. **Immutability**: Game state is immutable (returns new objects)
4. **Separation of Concerns**: UI components separate from game logic
5. **TypeScript**: Full type safety across component boundaries

---

## Svelte POC Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Svelte Application                          │
├─────────────────────────────────────────────────────────────────┤
│  Component Structure                                             │
│                                                                  │
│  ┌─────────────────────────────────────────┐                    │
│  │         App.svelte (Reactive)            │                    │
│  │  - $: reactive gameState                 │                    │
│  │  - reactive statements for persistence   │                    │
│  │  - event handlers for interactions       │                    │
│  │  - inline styles and markup              │                    │
│  └─────────────────┬───────────────────────┘                    │
│                    │                                              │
│          ┌─────────┴─────────┐                                    │
│          │                   │                                    │
│          ▼                   ▼                                    │
│  ┌─────────────┐      ┌──────────────┐                          │
│  │ Grid.svelte │    │     Svelte    │                          │
│  │ - Markup    │    │   Directives  │                          │
│  │ - Styles    │    │   - on:click  │                          │
│  │ - Script    │    │   - {#if}     │                          │
│  └─────────────┘    └──────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│              Svelte Compile-Time Layer                           │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │        Compile-Time Optimizations         │                   │
│  │  - $: statements → vanilla JS            │                   │
│  │  - Reactive updates → minimal DOM        │                   │
│  │  - Dead code elimination                  │                   │
│  │  - Constant prop tracking                 │                   │
│  └──────────────────────────────────────────┘                   │
│                                                                  │
│  Generated Code includes:                                       │
│  - Mutation tracking                                            │
│  - Automatic dependency detection                               │
│  - Optimized update loops                                       │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Game Logic Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │         gameLogic.ts Utilities            │                   │
│  │  (Same as React - pure functions)         │                   │
│  │  - initializeGrid(): Grid                │                   │
│  │  - shuffleGrid(grid, moves): Grid        │                   │
│  │  - moveTile(grid, row, col): Grid | null │                   │
│  │  - isSolved(grid): boolean               │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Persistence Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │            localStorage API               │                   │
│  │  (Same as React)                          │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

### Svelte Data Flow

```
User Click (on:click={handleTileClick})
    │
    ▼
Svelte Event Handler
    │
    ▼
handleTileClick(row, col) function
    │
    ▼
moveTile(grid, row, col)
    │
    ▼
Game Logic (pure function)
    │
    ▼
grid = newGrid (assignment triggers $: reactive)
    │
    ▼
Svelte compiles reactive statement
    │
    ▼
saveGameState(grid, moves) called
    │
    ▼
Template re-renders (only changed parts)
```

### Svelte Key Architectural Decisions

1. **Compile-Time Optimizations**: No runtime framework cost
2. **Reactive Statements**: Automatic dependency tracking with `$:`
3. **Single File Components**: Template, script, styles in one file
4. **Immutability**: Same as React, pure functions for game logic
5. **TypeScript**: Full type safety via lang="ts"

---

## Phaser POC Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Phaser Game Engine                           │
├─────────────────────────────────────────────────────────────────┤
│  Core Engine Layer                                               │
│                                                                  │
│  ┌─────────────────────────────────────────┐                    │
│  │            Phaser.Game                   │                    │
│  │  - Game Loop (60fps)                     │                    │
│  │  - Scene Manager                         │                    │
│  │  - Render Pipeline (Canvas/WebGL)        │                    │
│  │  - Input Manager (Mouse, Touch, Keyboard)│                    │
│  │  - Asset Manager                         │                    │
│  └─────────────────────────────────────────┘                    │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│  Scene Layer                                                     │
│                                                                  │
│  ┌─────────────────────────────────────────┐                    │
│  │         GameScene                        │                    │
│  │  - preload()  - asset loading           │                    │
│  │  - create()   - scene initialization    │                    │
│  │  - update()   - game loop (60fps)       │                    │
│  │  - onTileClick() - input handling       │                    │
│  └─────────────────────────────────────────┘                    │
│                                                                  │
│  Scene Components:                                               │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │ Tile Sprites │ │ Background   │ │ Text Objects │            │
│  │ - Rectangle  │ │ - Grid Cells │ │ - Moves      │            │
│  │ - Interactive│ │ - Styling    │ │ - Win Msg    │            │
│  │ - Animations │ │              │ │              │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Game Logic Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │         gameLogic.ts Utilities            │                   │
│  │  (Same logic, extended for Phaser)        │                   │
│  │  - initializeGrid(): Grid                │                   │
│  │  - shuffleGrid(grid, moves): Grid        │                   │
│  │  - moveTile(grid, row, col): Grid | null │                   │
│  │  - isSolved(grid): boolean               │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Persistence Layer                              │
│                                                                  │
│  ┌──────────────────────────────────────────┐                   │
│  │        DOM + localStorage                 │                   │
│  │  - HTML controls (moves, buttons)        │                   │
│  │  - localStorage for game state           │                   │
│  │  - Event handlers for UI                 │                   │
│  └──────────────────────────────────────────┘                   │
└─────────────────────────────────────────────────────────────────┘
```

### Phaser Data Flow

```
Phaser Game Loop (60fps)
    │
    ▼
GameScene.update() called
    │
    ▼
Wait for input...
    │
    ▼
User clicks tile (Phaser Input Manager)
    │
    ▼
Phaser pointer event fired
    │
    ▼
onTileClick(row, col) handler
    │
    ▼
moveTile(gameState.grid, row, col)
    │
    ▼
Game Logic (pure function)
    │
    ▼
Sprite position updated
    │
    ▼
DOM updated (moves counter)
    │
    ▼
saveGameState() called
```

### Phaser Key Architectural Decisions

1. **Game Loop Paradigm**: Continuous update loop vs event-driven
2. **Scene-Based Architecture**: Single scene for puzzle game
3. **Sprite-Based Rendering**: Graphics objects for all visual elements
4. **DOM Integration**: HTML controls for UI, Phaser for game area
5. **Event System**: Phaser's built-in event system for input

---

## Comparative Analysis

### State Management

| Aspect | React | Svelte | Phaser |
|--------|-------|--------|--------|
| Paradigm | Explicit hooks | Reactive assignments | Game loop/state |
| Updates | setState() calls | Assignments ($:) | Sprite updates |
| Persistence | useEffect | Reactive statements | Manual save |
| Learning Curve | Medium | Low | High |

### Rendering

| Aspect | React | Svelte | Phaser |
|--------|-------|--------|--------|
| Method | Virtual DOM | Compiled DOM | Canvas/WebGL |
| Frequency | On state change | On state change | 60fps loop |
| Granularity | Component-level | DOM node-level | Object-level |
| Optimization | Manual memo | Automatic | Engine-level |

### Performance Characteristics

**React**: ~5-10ms render time
- Virtual DOM diffing overhead
- Re-renders entire component tree
- Good for complex UIs with many elements

**Svelte**: ~2-5ms render time
- Compiled to imperative DOM updates
- Only updates changed nodes
- Zero runtime overhead

**Phaser**: ~1-3ms per frame
- Dedicated game engine
- Hardware-accelerated rendering
- Optimized for 60fps gameplay

### Code Complexity

**React** (~420 lines):
- Most boilerplate
- Explicit state management
- Clear separation of concerns

**Svelte** (~320 lines):
- Least boilerplate
- Minimal ceremony
- Everything in one file

**Phaser** (~370 lines):
- Game-specific patterns
- Dual DOM/Game complexity
- More setup required

## Recommendation Summary

For a **puzzle game project**, the architecture comparison shows:

1. **Svelte**: Best balance of simplicity, performance, and maintainability
2. **React**: Good for teams with React expertise or complex UI needs
3. **Phaser**: Overkill unless advanced game features are required

The compiled nature of Svelte aligns perfectly with puzzle games:
- Fast rendering for smooth tile movements
- Small bundle for quick loading
- Reactive updates ideal for state changes
- Minimal runtime overhead
