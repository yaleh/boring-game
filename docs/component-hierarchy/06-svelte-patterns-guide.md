# Svelte-Specific Component Patterns Guide

## Overview

This guide documents Svelte-specific architectural patterns and best practices for building scalable, maintainable components in the puzzle game.

**Key Svelte Features Leveraged:**
- ✅ Compile-time optimizations
- ✅ Reactive statements (`$:`)
- ✅ Svelte stores (native state management)
- ✅ Context API (theme, accessibility)
- ✅ Slots (composition)
- ✅ Transition/animation system
- ✅ Custom directives

---

## Reactive Patterns

### Reactive Statements (`$:`)

**Pattern 1: Derived State**

```typescript
// ❌ Anti-pattern: Manual computation
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  let moves: number;

  // Manual update required
  $: {
    moves = $gameStore.player.moves;
  }
</script>

<!-- React when needed -->
<div>Moves: {moves}</div>
```

```typescript
// ✅ Best practice: Direct reactive access
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  // Reactive automatic updates
  $: moves = $gameStore.player.moves;
  $: isWon = $gameStore.ui.isWon;
  $: canUndo = $gameStore.history.canUndo;
</script>

<div>Moves: {moves}</div>
```

**Pattern 2: Side Effects**

```typescript
// ✅ Side effects with reactive statements
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  $: {
    // Auto-save on state change
    if ($gameStore.ui.autoSave) {
      saveGameState($gameStore);
    }
  }

  $: {
    // Announce status changes
    if ($gameStore.ui.statusMessage) {
      announceToScreenReader($gameStore.ui.statusMessage);
    }
  }
</script>
```

**Pattern 3: Multiple Dependencies**

```typescript
// ✅ Complex reactive logic
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  // Multiple dependencies
  $: {
    if ($gameStore.player.moves > 0 && $gameStore.ui.isWon) {
      // Handle win condition
      showVictoryModal();
      saveHighScore($gameStore.player.score);
    }
  }

  // Computed property
  $: gameProgress = calculateProgress(
    $gameStore.player.moves,
    $gameStore.board.size,
    $gameStore.progress.target
  );
</script>

<div>Progress: {gameProgress}%</div>
```

---

### Derived Stores

**Pattern: Create Reusable Derived Data**

```typescript
// stores/derived.ts
import { derived } from 'svelte/store';
import { gameStore } from './gameStore';

// Create derived stores for components
export const canUndo = derived(
  gameStore,
  $gameStore => $gameStore.history.past.length > 0
);

export const canRedo = derived(
  gameStore,
  $gameStore => $gameStore.history.future.length > 0
);

export const gameProgress = derived(
  gameStore,
  $gameStore => {
    const totalTiles = $gameStore.board.size ** 2;
    const placedTiles = totalTiles - 1; // Exclude empty space
    const moves = $gameStore.player.moves;

    return {
      percentComplete: (placedTiles / totalTiles) * 100,
      efficiency: moves > 0 ? placedTiles / moves : 0
    };
  }
);

export const isValidMove = derived(
  [gameStore],
  ([$gameStore]) => (position: Position) => {
    const empty = $gameStore.board.emptyPosition;
    const distance = Math.abs(position.row - empty.row) +
                     Math.abs(position.col - empty.col);
    return distance === 1;
  }
);
```

**Usage in Components:**

```svelte
<!-- GameControls.svelte -->
<script lang="ts">
  import { canUndo, canRedo } from '../stores/derived';

  function handleUndo() {
    gameStore.undo();
  }

  function handleRedo() {
    gameStore.redo();
  }
</script>

<button disabled={!$canUndo} on:click={handleUndo}>
  Undo
</button>

<button disabled={!$canRedo} on:click={handleRedo}>
  Redo
</button>
```

---

## Store Integration Patterns

### Store Subscription

**Pattern 1: Auto-subscription with `$`**

```svelte
<!-- Simple store access -->
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  // Auto-subscribe and update when store changes
  $: moves = $gameStore.player.moves;
  $: isWon = $gameStore.ui.isWon;
</script>

<div>Moves: {moves}</div>
{#if isWon}
  <div class="victory">You won!</div>
{/if}
```

**Pattern 2: Store Method Calls**

```svelte
<!-- Call store methods directly -->
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  function newGame() {
    gameStore.newGame($gameStore.ui.boardSize);
  }

  function moveTile(tileId: string, position: Position) {
    gameStore.moveTile(tileId, position);
  }
</script>

<button on:click={newGame}>New Game</button>
```

**Pattern 3: Manual Subscription (for Cleanup)**

```svelte
<!-- Manual subscription with cleanup -->
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { gameStore } from '../stores/gameStore';

  let moves = 0;
  let unsubscribe: () => void;

  onMount(() => {
    unsubscribe = gameStore.subscribe(state => {
      moves = state.player.moves;
    });
  });

  onDestroy(() => {
    unsubscribe?.();
  });
</script>

<div>Moves: {moves}</div>
```

---

### Store Updates with Immutability

**Pattern: Update Store Values**

```typescript
// ❌ Anti-pattern: Mutating state directly
function badMove(tileId: string) {
  const tile = $gameStore.tiles.find(t => t.id === tileId);
  tile.position = newPosition; // Direct mutation!
}

// ✅ Best practice: Immutable updates
function goodMove(tileId: string, newPosition: Position) {
  gameStore.moveTile(tileId, newPosition);
}

// Or directly update store
gameStore.update(state => ({
  ...state,
  player: {
    ...state.player,
    moves: state.player.moves + 1
  }
}));
```

---

## Context Patterns

### Theme Context

**Pattern: Provide/Consume Theme**

```typescript
// context/theme.ts
import { setContext, getContext } from 'svelte';
import { writable } from 'svelte/store';

export const ThemeContext = Symbol('theme');

export function createThemeContext() {
  const theme = writable<'light' | 'dark'>('light');

  function toggleTheme() {
    theme.update(t => t === 'light' ? 'dark' : 'light');
  }

  function setTheme(newTheme: 'light' | 'dark') {
    theme.set(newTheme);
  }

  return {
    theme,
    toggleTheme,
    setTheme
  };
}

export function getTheme() {
  return getContext(ThemeContext);
}
```

```svelte
<!-- App.svelte - Provide context -->
<script lang="ts">
  import { ThemeContext, createThemeContext } from '../context/theme';

  const themeContext = createThemeContext();
  setContext(ThemeContext, themeContext);
</script>

<slot />
```

```svelte
<!-- ThemeToggle.svelte - Consume context -->
<script lang="ts">
  import { ThemeContext } from '../context/theme';

  const { theme, toggleTheme } = getContext(ThemeContext);
</script>

<button on:click={toggleTheme}>
  {#if $theme === 'light'}
    Switch to Dark Mode
  {:else}
    Switch to Light Mode
  {/if}
</button>
```

### Accessibility Context

```typescript
// context/accessibility.ts
import { setContext, getContext } from 'svelte';
import { writable } from 'svelte/store';

export const AccessibilityContext = Symbol('accessibility');

export function createAccessibilityContext() {
  const motionPreference = writable<'reduce' | 'no-preference'>('no-preference');
  const highContrast = writable(false);
  const announceQueue = writable<string[]>([]);

  function announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
    announceQueue.update(queue => [...queue, message]);
    // Screen reader announcement implementation
  }

  return {
    motionPreference,
    highContrast,
    announceQueue,
    announce
  };
}
```

---

## Slot Patterns

### Default Slots

```svelte
<!-- Card.svelte -->
<script lang="ts">
  export let title: string;
  export let variant: 'default' | 'compact' = 'default';
</script>

<div class="card" class:compact={variant === 'compact'}>
  {#if title || $$slots.header}
    <header class="card-header">
      <slot name="header">
        <h3>{title}</h3>
      </slot>
    </header>
  {/if}

  <div class="card-body">
    <slot />
  </div>

  {#if $$slots.footer}
    <footer class="card-footer">
      <slot name="footer" />
    </footer>
  {/if}
</div>

<!-- Usage -->
<Card title="User Settings">
  <p>Settings content</p>
  <div slot="header">
    <h2>Advanced Settings</h2>
  </div>
  <div slot="footer">
    <button>Cancel</button>
    <button>Save</button>
  </div>
</Card>
```

### Scoped Slots (Slots with Data)

```svelte
<!-- DataList.svelte -->
<script lang="ts">
  export let items: any[] = [];

  // Pass data to slot
  function getSlotProps(item: any) {
    return { item, index: items.indexOf(item) };
  }
</script>

<ul class="data-list">
  {#each items as item}
    <li class="data-item">
      <slot item={item} index={items.indexOf(item)} />
    </li>
  {/each}
</ul>

<!-- Usage -->
<DataList items={tiles}>
  <span slot-scope={{ item, index }}>
    Tile {item.value} at ({item.position.row}, {item.position.col})
  </span>
</DataList>
```

### Named Slots with Fallbacks

```svelte
<!-- Modal.svelte -->
<div class="modal-overlay">
  <div class="modal">
    <div class="modal-header">
      <slot name="header">
        <h3>Default Title</h3>
      </slot>
      <button class="close-button" on:click>
        <Icon name="close" />
      </button>
    </div>

    <div class="modal-body">
      <slot>
        <p>Default content if no slot provided</p>
      </slot>
    </div>

    {#if $$slots.footer}
      <div class="modal-footer">
        <slot name="footer" />
      </div>
    {/if}
  </div>
</div>
```

---

## Transition and Animation Patterns

### CSS Transitions

```svelte
<!-- Tile.svelte -->
<script lang="ts">
  export let tile: Tile;
  export let position: Position;

  // Animate position changes
  function handlePositionChange() {
    const element = tileElement;
    if (!element) return;

    // Apply transform animation
    element.style.transform = `translate(
      ${position.col * tileSize}px,
      ${position.row * tileSize}px
    )`;
  }
</script>

<div
  bind:this={tileElement}
  class="tile"
  style="
    transform: translate(
      {position.col * tileSize}px,
      {position.row * tileSize}px
    );
    transition: transform 0.3s ease;
  "
>
  {tile.value}
</div>

<style>
  .tile {
    position: absolute;
    width: var(--tile-size);
    height: var(--tile-size);
  }
</style>
```

### Svelte Transition Directive

```svelte
<!-- Toast.svelte -->
<script lang="ts">
  import { fade, fly } from 'svelte/transition';

  export let message: string;
  export let type: 'info' | 'success' | 'error' = 'info';

  let visible = true;

  function dismiss() {
    visible = false;
  }
</script>

{#if visible}
  <div
    class="toast"
    class:info={type === 'info'}
    class:success={type === 'success'}
    class:error={type === 'error'}
    transition:fly={{ y: 50, duration: 300 }}
  >
    {message}
    <button on:click={dismiss}>&times;</button>
  </div>
{/if}
```

### Custom Animation

```svelte
<!-- TileAnimator.svelte -->
<script lang="ts">
  import { cubicOut } from 'svelte/easing';

  export let fromPosition: Position;
  export let toPosition: Position;
  export let duration: number = 300;

  let progress = 0;
  let animationFrame: number;

  function animate() {
    const startTime = performance.now();

    function frame(currentTime: number) {
      const elapsed = currentTime - startTime;
      progress = Math.min(elapsed / duration, 1);

      // Ease out
      const eased = cubicOut(progress);

      // Update position
      currentPosition = lerpPosition(fromPosition, toPosition, eased);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(frame);
      }
    }

    animationFrame = requestAnimationFrame(frame);
  }

  function lerpPosition(from: Position, to: Position, t: number): Position {
    return {
      row: from.row + (to.row - from.row) * t,
      col: from.col + (to.col - from.col) * t
    };
  }

  // Start animation
  animate();
</script>

<div
  style="
    transform: translate(
      {currentPosition.col * tileSize}px,
      {currentPosition.row * tileSize}px
    );
  "
>
  <slot />
</div>
```

---

## Custom Directive Patterns

### Focus Directive

```typescript
// directives/focus.ts
import type { Action } from 'svelte/action';

export const focus: Action<HTMLElement, boolean> = (node, shouldFocus) => {
  if (shouldFocus) {
    node.focus();
  }

  return {
    update(newShouldFocus: boolean) {
      if (newShouldFocus) {
        node.focus();
      }
    },
    destroy() {
      // Cleanup if needed
    }
  };
};

// Usage
<script lang="ts">
  import { focus } from '../directives/focus';

  let shouldFocus = false;
</script>

<input use:focus={shouldFocus} />
```

### Click Outside Directive

```typescript
// directives/clickOutside.ts
import type { Action } from 'svelte/action';

export const clickOutside: Action<HTMLElement, (event: Event) => void> = (
  node,
  handler
) => {
  function handleClick(event: Event) {
    if (node && !node.contains(event.target as Node)) {
      handler(event);
    }
  }

  document.addEventListener('click', handleClick, true);

  return {
    destroy() {
      document.removeEventListener('click', handleClick, true);
    }
  };
};

// Usage
<div use:clickOutside={() => showModal = false}>
  Modal content
</div>
```

### Intersection Observer Directive

```typescript
// directives/intersection.ts
import type { Action } from 'svelte/action';

export const intersection: Action<
  HTMLElement,
  (entry: IntersectionObserverEntry) => void
> = (node, callback) => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => callback(entry));
    },
    {
      root: null,
      rootMargin: '0px',
      threshold: 0.1
    }
  );

  observer.observe(node);

  return {
    destroy() {
      observer.unobserve(node);
    }
  };
};

// Usage
<div use:intersection={(entry) => console.log('Visible:', entry.isIntersecting)}>
  Scroll to see me
</div>
```

---

## Component Lifecycle Patterns

### onMount

```svelte
<script lang="ts">
  import { onMount } from 'svelte';

  onMount(() => {
    // Component initialized
    initializeComponent();

    // Setup subscriptions
    const unsubscribe = gameStore.subscribe(state => {
      // React to changes
    });

    // Setup event listeners
    const handleResize = () => {
      // Handle resize
    };
    window.addEventListener('resize', handleResize);

    // Return cleanup function
    return () => {
      unsubscribe();
      window.removeEventListener('resize', handleResize);
    };
  });
</script>
```

### onDestroy

```svelte
<script lang="ts">
  import { onDestroy } from 'svelte';

  let interval: number;

  onMount(() => {
    interval = setInterval(() => {
      // Update timer
    }, 1000);
  });

  onDestroy(() => {
    clearInterval(interval);
  });
</script>
```

### beforeUpdate/afterUpdate

```svelte
<script lang="ts">
  import { beforeUpdate, afterUpdate } from 'svelte';

  let previousValue: string;

  beforeUpdate(() => {
    previousValue = currentValue;
  });

  afterUpdate(() => {
    if (previousValue !== currentValue) {
      // Value changed, react accordingly
      console.log('Value updated:', previousValue, '->', currentValue);
    }
  });

  let currentValue: string;
</script>
```

---

## Performance Optimization Patterns

### use:action for Performance

```typescript
// Avoid reactive statements for expensive operations
// ❌ Anti-pattern
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  $: {
    // Expensive computation on every update
    const result = expensiveComputation($gameStore.tiles);
    processResult(result);
  }
</script>

<!-- ✅ Best practice: Use action -->
<script lang="ts">
  function useExpensiveComputation(node: HTMLElement) {
    const unsubscribe = gameStore.subscribe(state => {
      const result = expensiveComputation(state.tiles);
      processResult(result);
    });

    return {
      destroy() {
        unsubscribe();
      }
    };
  }
</script>

<div use:useExpensiveComputation></div>
```

### Lazy Loading Components

```svelte
<script>
  // Lazy load non-critical components
  const SettingsModal = lazy(() => import('./SettingsModal.svelte'));
  const HelpModal = lazy(() => import('./HelpModal.svelte'));
  const AchievementModal = lazy(() => import('./AchievementModal.svelte'));
</script>

{#if showSettings}
  <Suspense fallback={<LoadingSpinner />}>
    <SettingsModal />
  </Suspense>
{/if}
```

### Conditional Rendering Optimization

```svelte
<!-- Mount/unmount instead of show/hide -->
{#if showComponent}
  <HeavyComponent />
{/if}

<!-- Use key for list re-rendering -->
{#each items as item (item.id)}
  <ItemComponent {item} />
{/each}

<!-- Avoid deep reactivity -->
<script lang="ts">
  // ❌ Bad
  $: $gameStore.player.settings.theme = newTheme;

  // ✅ Good
  gameStore.update(state => ({
    ...state,
    player: {
      ...state.player,
      settings: {
        ...state.player.settings,
        theme: newTheme
      }
    }
  }));
</script>
```

---

## Error Handling Patterns

### Try/Catch in Reactive Statements

```svelte
<script lang="ts">
  import { gameStore } from '../stores/gameStore';

  // Safe reactive computation
  $: {
    try {
      const result = processGameState($gameStore);
      displayResult(result);
    } catch (error) {
      console.error('Error processing game state:', error);
      displayError('Unable to process game state');
    }
  }
</script>
```

### Error Boundaries

```svelte
<!-- ErrorBoundary.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';

  export let fallback: any = DefaultErrorFallback;
  export let onError: (error: Error, errorInfo: any) => void;

  let hasError = false;
  let error: Error | null = null;
  let errorInfo: any = null;

  onMount(() => {
    // Listen for errors from children
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handlePromiseRejection);
  });

  function handleError(event: ErrorEvent) {
    hasError = true;
    error = new Error(event.message);
    errorInfo = event.error;

    onError?.(error, errorInfo);
  }

  function handlePromiseRejection(event: PromiseRejectionEvent) {
    hasError = true;
    error = new Error(event.reason);
    onError?.(error, null);
  }
</script>

{#if hasError}
  <svelte:component this={fallback} {error} />
{:else}
  <slot />
{/if}
```

---

## Testing Patterns

### Component Testing with Vitest

```typescript
// Tile.test.ts
import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Tile from '../Tile.svelte';

describe('Tile Component', () => {
  it('renders with value', () => {
    const { getByRole } = render(Tile, {
      props: {
        tile: { id: '1', value: 1, position: { row: 0, col: 0 } },
        position: { row: 0, col: 0 },
        isMovable: true
      }
    });

    expect(getByRole('button')).toHaveTextContent('1');
  });

  it('emits click event', async () => {
    const { component, getByRole } = render(Tile, {
      props: {
        tile: { id: '1', value: 1, position: { row: 0, col: 0 } },
        position: { row: 0, col: 0 },
        isMovable: true
      }
    });

    const clickHandler = vi.fn();
    component.$on('tile:click', clickHandler);

    await fireEvent.click(getByRole('button'));
    expect(clickHandler).toHaveBeenCalled();
  });

  it('handles keyboard navigation', async () => {
    const { getByRole } = render(Tile, {
      props: {
        tile: { id: '1', value: 1, position: { row: 0, col: 0 } },
        position: { row: 0, col: 0 },
        isMovable: true
      }
    });

    const button = getByRole('button');
    await fireEvent.keyDown(button, { key: 'Enter' });
    // Assert keyboard handler was called
  });
});
```

### Store Testing

```typescript
// gameStore.test.ts
import { describe, it, expect } from 'vitest';
import { gameStore } from '../gameStore';

describe('Game Store', () => {
  it('initializes with correct state', () => {
    const initialState = gameStore.get();
    expect(initialState.board.size).toBe(3);
    expect(initialState.player.moves).toBe(0);
  });

  it('updates moves on tile move', () => {
    gameStore.newGame(3);
    const initial = gameStore.get().player.moves;

    gameStore.moveTile('1', { row: 0, col: 1 });
    const updated = gameStore.get().player.moves;

    expect(updated).toBe(initial + 1);
  });

  it('supports undo/redo', () => {
    gameStore.newGame(3);
    const moves1 = gameStore.get().player.moves;

    gameStore.moveTile('1', { row: 0, col: 1 });
    const moves2 = gameStore.get().player.moves;

    gameStore.undo();
    const moves3 = gameStore.get().player.moves;

    expect(moves2).toBe(moves1 + 1);
    expect(moves3).toBe(moves1);
  });
});
```

---

## Best Practices Summary

### ✅ Do's

1. **Use reactive statements (`$:`) for derived values**
2. **Use derived stores for complex computations**
3. **Use context for theme and accessibility**
4. **Use slots for component composition**
5. **Use transitions for smooth animations**
6. **Use custom directives for reusable behaviors**
7. **Cleanup subscriptions in `onDestroy`**
8. **Use TypeScript for type safety**
9. **Test components with Vitest and Testing Library**
10. **Optimize with conditional rendering and lazy loading**

### ❌ Don'ts

1. **Don't mutate state directly (use immutable updates)**
2. **Don't use complex reactive chains (use derived stores)**
3. **Don't ignore TypeScript strict mode**
4. **Don't skip cleanup in `onMount`/`onDestroy`**
5. **Don't use `div` for buttons (use semantic HTML)**
6. **Don't forget accessibility (ARIA, keyboard, focus)**
7. **Don't use `{#if}` for expensive show/hide (use CSS)**
8. **Don't forget error boundaries**
9. **Don't skip testing reactive statements**
10. **Don't forget performance implications**

---

## Conclusion

These Svelte-specific patterns provide:

✅ **Optimal Performance** - Compile-time optimizations, minimal reactivity
✅ **Type Safety** - Full TypeScript integration with strict mode
✅ **Clean Architecture** - Separation of concerns with stores and context
✅ **Composability** - Slots and custom directives for flexibility
✅ **Animations** - Smooth transitions with built-in system
✅ **Maintainability** - Clear patterns and best practices
✅ **Testability** - Easy to test with Vitest
✅ **Accessibility** - Built-in support for ARIA and keyboard navigation

By following these patterns, the puzzle game achieves excellent code quality, performance, and maintainability while leveraging Svelte's unique strengths.
