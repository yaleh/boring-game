# Props and Events Interface Definitions

## Overview

This document defines comprehensive TypeScript interfaces for all component props and events, ensuring type safety, clear contracts, and optimal developer experience.

**Design Principles:**
- ✅ Strict TypeScript interfaces for all props
- ✅ Strongly-typed event payloads
- ✅ Svelte-specific reactive patterns
- ✅ Accessibility-integrated (ARIA attributes)
- ✅ Validation at compile-time

---

## Core Type Definitions

### Game State Types

```typescript
// Position on the board
export interface Position {
  row: number;
  col: number;
}

// Tile entity
export interface Tile {
  id: string;
  value: number;
  position: Position;
  isEmpty: boolean;
}

// Grid state
export interface GridState {
  size: number;
  tiles: Tile[];
  emptyPosition: Position;
}

// Player state
export interface PlayerState {
  name?: string;
  moves: number;
  startTime?: number;
  endTime?: number;
  preferences: PlayerPreferences;
  statistics: PlayerStatistics;
}

// UI state
export interface UIState {
  theme: Theme;
  viewport: ViewportState;
  animationsEnabled: boolean;
  highContrast: boolean;
  isModalOpen: boolean;
  modalType?: ModalType;
  toasts: Toast[];
}

// Theme configuration
export interface Theme {
  name: string;
  colors: ThemeColors;
  spacing: ThemeSpacing;
  typography: ThemeTypography;
  borderRadius: number;
  shadows: ThemeShadows;
}

// Viewport state
export interface ViewportState {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
}
```

### Event Types

```typescript
// Base event interface
export interface ComponentEvent<T = unknown> {
  type: string;
  timestamp: number;
  payload: T;
}

// Tile interaction events
export interface TileMoveEvent {
  tileId: string;
  fromPosition: Position;
  toPosition: Position;
  isValid: boolean;
}

// Control events
export interface ControlEvent {
  action: 'undo' | 'redo' | 'newGame' | 'pause' | 'resume';
  timestamp: number;
}

// Game state events
export interface GameStateEvent {
  fromState: GameState;
  toState: GameState;
  action: string;
}
```

---

## Container Components (No Props)

### App

**Type:** Container Component
**Level:** 1
**Props:** None (uses stores/context directly)

```typescript
// No props interface - uses Svelte context and stores
// Access pattern:
import { getContext } from 'svelte';
import { gameStore } from '../stores/gameStore';

const theme = getContext('theme');
const accessibility = getContext('accessibility');

// Store subscriptions
$: gameState = $gameStore;
$: uiState = $gameStore.ui;
```

---

## Presentational Components (Level 3)

### Grid Component

**Type:** Presentational Component
**Level:** 3
**Store Access:** Derived stores only

```typescript
// Props interface
export interface GridProps {
  // Grid state from derived store
  grid: GridState;

  // Grid size
  size: number;

  // Theme for styling
  theme: Theme;

  // Accessibility
  ariaLabel?: string;

  // Interaction
  tabindex?: number;
}

// Events interface
export interface GridEvents {
  // Tile movement event
  'tile:move': CustomEvent<TileMoveEvent>;

  // Focus events
  'tile:focus': CustomEvent<{ tileId: string }>;
  'tile:blur': CustomEvent<{ tileId: string }>;

  // Keyboard navigation
  'key:navigation': CustomEvent<{
    direction: 'up' | 'down' | 'left' | 'right';
    currentPosition: Position;
  }>;
}

// Svelte component implementation pattern
<script lang="ts">
  export let grid: GridState;
  export let size: number;
  export let theme: Theme;
  export let ariaLabel: string = 'Puzzle grid';
  export let tabindex: number = 0;

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<GridEvents>();

  function handleTileMove(tileId: string, fromPos: Position, toPos: Position) {
    dispatch('tile:move', {
      tileId,
      fromPosition: fromPos,
      toPosition: toPos,
      isValid: true
    });
  }

  function handleKeyNavigation(event: KeyboardEvent) {
    const direction = event.key;
    dispatch('key:navigation', {
      direction,
      currentPosition: getCurrentPosition()
    });
  }
</script>

<div
  class="grid"
  role="grid"
  aria-label={ariaLabel}
  tabindex={tabindex}
  on:keydown={handleKeyNavigation}
  style="grid-template-columns: repeat({size}, 1fr);"
>
  <!-- Grid implementation -->
</div>
```

---

### Tile Component

**Type:** Presentational Component
**Level:** 3
**Store Access:** None (props only)

```typescript
// Props interface
export interface TileProps {
  // Tile data
  tile: Tile;

  // Position on grid
  position: Position;

  // Theme
  theme: Theme;

  // Interaction state
  isMovable: boolean;

  // Accessibility
  ariaLabel?: string;
  tabindex?: number;

  // Animation
  isAnimating?: boolean;
  animationDuration?: number;
}

// Events interface
export interface TileEvents {
  // Click/tap interaction
  'tile:click': CustomEvent<{
    tileId: string;
    position: Position;
  }>;

  // Keyboard interaction
  'tile:keydown': CustomEvent<{
    tileId: string;
    key: string;
    position: Position;
  }>;

  // Focus management
  'tile:focus': CustomEvent<{ tileId: string }>;
  'tile:blur': CustomEvent<{ tileId: string }>;

  // Animation events
  'tile:animationstart': CustomEvent<{ tileId: string }>;
  'tile:animationend': CustomEvent<{ tileId: string }>;
}

// Component implementation
<script lang="ts">
  export let tile: Tile;
  export let position: Position;
  export let theme: Theme;
  export let isMovable: boolean;
  export let ariaLabel: string;
  export let tabindex: number = 0;
  export let isAnimating: boolean = false;
  export let animationDuration: number = 200;

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<TileEvents>();

  function handleClick() {
    if (!isMovable) return;

    dispatch('tile:click', {
      tileId: tile.id,
      position
    });
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!isMovable) return;

    const key = event.key;
    if (['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      event.preventDefault();
      dispatch('tile:keydown', {
        tileId: tile.id,
        key,
        position
      });
    }
  }

  function handleFocus() {
    dispatch('tile:focus', { tileId: tile.id });
  }

  function handleBlur() {
    dispatch('tile:blur', { tileId: tile.id });
  }
</script>

<div
  class="tile"
  class:movable={isMovable}
  class:empty={tile.isEmpty}
  class:animating={isAnimating}
  role="button"
  aria-label={ariaLabel || `Tile ${tile.value}`}
  aria-disabled={!isMovable}
  tabindex={isMovable ? tabindex : -1}
  on:click={handleClick}
  on:keydown={handleKeydown}
  on:focus={handleFocus}
  on:blur={handleBlur}
  style="
    background-color: {tile.isEmpty ? 'transparent' : theme.colors.primary};
    animation-duration: {animationDuration}ms;
  "
>
  {!tile.isEmpty ? tile.value : ''}
</div>
```

---

### ControlPanel Component

**Type:** Presentational Component
**Level:** 3
**Store Access:** Derived stores only

```typescript
// Props interface
export interface ControlPanelProps {
  // Control state from derived stores
  canUndo: boolean;
  canRedo: boolean;
  moves: number;
  isGameWon: boolean;

  // Theme
  theme: Theme;

  // Accessibility
  ariaLabel?: string;
}

// Events interface
export interface ControlPanelEvents {
  // Control actions
  'control:undo': CustomEvent<void>;
  'control:redo': CustomEvent<void>;
  'control:newgame': CustomEvent<void>;
  'control:pause': CustomEvent<void>;
  'control:resume': CustomEvent<void>;
}

// Component implementation
<script lang="ts">
  export let canUndo: boolean;
  export let canRedo: boolean;
  export let moves: number;
  export let isGameWon: boolean;
  export let theme: Theme;
  export let ariaLabel: string = 'Game controls';

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<ControlPanelEvents>();

  function handleUndo() {
    if (!canUndo) return;
    dispatch('control:undo');
  }

  function handleRedo() {
    if (!canRedo) return;
    dispatch('control:redo');
  }

  function handleNewGame() {
    dispatch('control:newgame');
  }

  function handlePause() {
    dispatch('control:pause');
  }
</script>

<div class="control-panel" role="toolbar" aria-label={ariaLabel}>
  <Button
    variant="secondary"
    disabled={!canUndo}
    on:click={handleUndo}
    ariaLabel="Undo last move"
  >
    <Icon name="undo" />
  </Button>

  <Button
    variant="secondary"
    disabled={!canRedo}
    on:click={handleRedo}
    ariaLabel="Redo last move"
  >
    <Icon name="redo" />
  </Button>

  <div class="moves-counter" aria-live="polite">
    Moves: {moves}
  </div>

  <Button
    variant="primary"
    on:click={handleNewGame}
    ariaLabel="Start new game"
  >
    New Game
  </Button>
</div>
```

---

### StatsPanel Component

**Type:** Presentational Component
**Level:** 3
**Store Access:** Derived stores only

```typescript
// Props interface
export interface StatsPanelProps {
  // Statistics from derived stores
  moves: number;
  elapsedTime: number;
  score: number;
  bestScore?: number;
  achievements: Achievement[];

  // Theme
  theme: Theme;

  // Display options
  showTimer?: boolean;
  showAchievements?: boolean;
  ariaLabel?: string;
}

// Events interface
export interface StatsPanelEvents {
  // No events - display only
  // StatsPanel is read-only
}

// Component implementation
<script lang="ts">
  export let moves: number;
  export let elapsedTime: number;
  export let score: number;
  export let bestScore: number | undefined;
  export let achievements: Achievement[] = [];
  export let theme: Theme;
  export let showTimer: boolean = true;
  export let showAchievements: boolean = true;
  export let ariaLabel: string = 'Game statistics';
</script>

<div class="stats-panel" role="region" aria-label={ariaLabel}>
  <div class="stat-item">
    <Icon name="move" />
    <span class="stat-label">Moves</span>
    <span class="stat-value">{moves}</span>
  </div>

  {#if showTimer}
    <div class="stat-item">
      <Icon name="timer" />
      <span class="stat-label">Time</span>
      <Timer startTime={startTime} />
    </div>
  {/if}

  <div class="stat-item">
    <Icon name="score" />
    <span class="stat-label">Score</span>
    <span class="stat-value">{score}</span>
    {#if bestScore && score >= bestScore}
      <Badge text="Best!" variant="success" />
    {/if}
  </div>

  {#if showAchievements}
    <AchievementPanel {achievements} />
  {/if}
</div>
```

---

### Modal Component

**Type:** Presentational Component
**Level:** 3
**Store Access:** Derived stores only

```typescript
// Props interface
export interface ModalProps {
  // Modal state
  isOpen: boolean;
  title: string;

  // Content
  children?: any;

  // Sizing
  size?: 'sm' | 'md' | 'lg' | 'xl';

  // Behavior
  closeOnOverlay?: boolean;
  closeOnEscape?: boolean;

  // Accessibility
  ariaLabel?: string;
  role?: 'dialog' | 'alertdialog';
}

// Events interface
export interface ModalEvents {
  // Lifecycle
  'modal:open': CustomEvent<void>;
  'modal:close': CustomEvent<void>;

  // Interaction
  'modal:overlay:click': CustomEvent<void>;
  'modal:escape': CustomEvent<void>;
}

// Component implementation
<script lang="ts">
  export let isOpen: boolean;
  export let title: string;
  export let size: 'sm' | 'md' | 'lg' | 'xl' = 'md';
  export let closeOnOverlay: boolean = true;
  export let closeOnEscape: boolean = true;
  export let ariaLabel: string = title;
  export let role: 'dialog' | 'alertdialog' = 'dialog';

  import { createEventDispatcher, onMount, onDestroy } from 'svelte';
  const dispatch = createEventDispatcher<ModalEvents>();

  let modalElement: HTMLElement;
  let previouslyFocusedElement: HTMLElement | null = null;

  onMount(() => {
    if (isOpen) {
      openModal();
    }
  });

  onDestroy(() => {
    if (previouslyFocusedElement) {
      previouslyFocusedElement.focus();
    }
  });

  function openModal() {
    dispatch('modal:open');
    previouslyFocusedElement = document.activeElement as HTMLElement;
    // Focus management
    setTimeout(() => {
      modalElement?.focus();
    }, 0);
  }

  function closeModal() {
    dispatch('modal:close');
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && closeOnEscape) {
      dispatch('modal:escape');
      closeModal();
    }
  }

  function handleOverlayClick() {
    if (closeOnOverlay) {
      dispatch('modal:overlay:click');
      closeModal();
    }
  }
</script>

{#if isOpen}
  <div class="modal-overlay" on:click={handleOverlayClick}>
    <div
      class="modal"
      class:sm={size === 'sm'}
      class:md={size === 'md'}
      class:lg={size === 'lg'}
      class:xl={size === 'xl'}
      role={role}
      aria-label={ariaLabel}
      aria-modal="true"
      tabindex="-1"
      bind:this={modalElement}
      on:keydown={handleKeydown}
    >
      <div class="modal-header">
        <h2>{title}</h2>
        <button
          class="close-button"
          on:click={closeModal}
          aria-label="Close modal"
        >
          <Icon name="close" />
        </button>
      </div>

      <div class="modal-body">
        <slot />
      </div>
    </div>
  </div>
{/if}
```

---

## UI Primitives (Level 4)

### Button Component

**Type:** UI Primitive
**Level:** 4
**Store Access:** None (props only)

```typescript
// Button variants and sizes
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

// Props interface
export interface ButtonProps {
  // Content
  label?: string;
  children?: any;

  // Visual
  variant?: ButtonVariant;
  size?: ButtonSize;

  // State
  disabled?: boolean;
  loading?: boolean;
  active?: boolean;

  // Icon support
  icon?: string;
  iconPosition?: 'left' | 'right';

  // Accessibility
  ariaLabel?: string;
  ariaPressed?: boolean;
  tabindex?: number;

  // HTML attributes
  type?: 'button' | 'submit' | 'reset';
  name?: string;
  value?: string;
}

// Events interface
export interface ButtonEvents {
  'button:click': CustomEvent<MouseEvent>;
  'button:keydown': CustomEvent<KeyboardEvent>;
  'button:focus': CustomEvent<FocusEvent>;
  'button:blur': CustomEvent<FocusEvent>;
}

// Component implementation
<script lang="ts">
  export let label: string = '';
  export let variant: ButtonVariant = 'primary';
  export let size: ButtonSize = 'md';
  export let disabled: boolean = false;
  export let loading: boolean = false;
  export let active: boolean = false;
  export let icon: string = '';
  export let iconPosition: 'left' | 'right' = 'left';
  export let ariaLabel: string = label;
  export let ariaPressed: boolean | undefined = undefined;
  export let tabindex: number = 0;
  export let type: 'button' | 'submit' | 'reset' = 'button';
  export let name: string = '';
  export let value: string = '';

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<ButtonEvents>();

  function handleClick(event: MouseEvent) {
    if (disabled || loading) {
      event.preventDefault();
      return;
    }
    dispatch('button:click', event);
  }

  function handleKeydown(event: KeyboardEvent) {
    if (disabled || loading) return;

    if (['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      dispatch('button:keydown', event);
      // Trigger click on Enter/Space
      dispatch('button:click', event as any);
    }
  }
</script>

<button
  class="button"
  class:variant-primary={variant === 'primary'}
  class:variant-secondary={variant === 'secondary'}
  class:variant-ghost={variant === 'ghost'}
  class:variant-danger={variant === 'danger'}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
  class:size-lg={size === 'lg'}
  class:loading
  class:active
  disabled={disabled || loading}
  aria-label={ariaLabel}
  aria-pressed={ariaPressed}
  tabindex={disabled ? -1 : tabindex}
  type={type}
  {name}
  {value}
  on:click={handleClick}
  on:keydown={handleKeydown}
>
  {#if loading}
    <Icon name="spinner" />
  {:else}
    {#if icon && iconPosition === 'left'}
      <Icon name={icon} />
    {/if}
    {#if label || $$slots.default}
      <span class="button-label">
        {#if label}
          {label}
        {:else}
          <slot />
        {/if}
      </span>
    {/if}
    {#if icon && iconPosition === 'right'}
      <Icon name={icon} />
    {/if}
  {/if}
</button>
```

---

### Icon Component

**Type:** UI Primitive
**Level:** 4
**Store Access:** None (props only)

```typescript
// Props interface
export interface IconProps {
  // Icon identification
  name: string;

  // Sizing
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';

  // Styling
  color?: string;
  class?: string;

  // Accessibility
  ariaLabel?: string;
  ariaHidden?: boolean;
}

// Events interface
export interface IconEvents {
  // No events - icon is display-only
}

// Component implementation
<script lang="ts">
  export let name: string;
  export let size: 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 'md';
  export let color: string = 'currentColor';
  export let class: string = '';
  export let ariaLabel: string = '';
  export let ariaHidden: boolean = true;
</script>

<svg
  class="icon {class}"
  class:size-xs={size === 'xs'}
  class:size-sm={size === 'sm'}
  class:size-md={size === 'md'}
  class:size-lg={size === 'lg'}
  class:size-xl={size === 'xl'}
  style="color: {color};"
  aria-label={ariaLabel}
  aria-hidden={ariaHidden || !ariaLabel}
  focusable="false"
>
  <use href="#icon-{name}"></use>
</svg>
```

---

### Toggle Component

**Type:** UI Primitive
**Level:** 4
**Store Access:** None (props only)

```typescript
// Props interface
export interface ToggleProps {
  // State
  checked: boolean;

  // Content
  label?: string;
  description?: string;

  // Visual
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;

  // Accessibility
  ariaLabel?: string;
  ariaDescribedBy?: string;
  role?: 'switch' | 'checkbox';
}

// Events interface
export interface ToggleEvents {
  'toggle:change': CustomEvent<{ checked: boolean }>;
  'toggle:focus': CustomEvent<FocusEvent>;
  'toggle:blur': CustomEvent<FocusEvent>;
}

// Component implementation
<script lang="ts">
  export let checked: boolean;
  export let label: string = '';
  export let description: string = '';
  export let size: 'sm' | 'md' | 'lg' = 'md';
  export let disabled: boolean = false;
  export let ariaLabel: string = label;
  export let ariaDescribedBy: string = '';
  export let role: 'switch' | 'checkbox' = 'switch';

  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher<ToggleEvents>();

  function handleChange(event: Event) {
    if (disabled) return;

    const target = event.target as HTMLInputElement;
    checked = target.checked;
    dispatch('toggle:change', { checked });
  }
</script>

<label class="toggle" class:disabled>
  <input
    type="checkbox"
    class="toggle-input"
    {checked}
    {disabled}
    role={role}
    aria-label={ariaLabel}
    aria-describedby={ariaDescribedBy}
    on:change={handleChange}
  />
  <span class="toggle-track">
    <span class="toggle-thumb"></span>
  </span>
  {#if label || description}
    <span class="toggle-content">
      {#if label}
        <span class="toggle-label">{label}</span>
      {/if}
      {#if description}
        <span class="toggle-description">{description}</span>
      {/if}
    </span>
  {/if}
</label>
```

---

## Event System Patterns

### Event Creation Pattern

```typescript
// Always use createEventDispatcher with type parameter
import { createEventDispatcher } from 'svelte';
const dispatch = createEventDispatcher<ComponentEvents>();

// Dispatch with proper typing
dispatch('tile:move', {
  tileId: 'tile-1',
  fromPosition: { row: 0, col: 0 },
  toPosition: { row: 0, col: 1 },
  isValid: true
});
```

### Event Handling Pattern

```typescript
// In parent container component
function handleTileMove(event: CustomEvent<TileMoveEvent>) {
  const { tileId, fromPosition, toPosition, isValid } = event.detail;

  if (isValid) {
    gameStore.moveTile(tileId, fromPosition, toPosition);
  }
}
```

### Derived Store Pattern

```typescript
// Creating derived stores for presentational components
import { derived } from 'svelte/store';
import { gameStore } from '../stores/gameStore';

export const gridDerivedStore = derived(
  gameStore,
  $gameStore => ({
    grid: $gameStore.board.grid,
    size: $gameStore.board.size,
    theme: $gameStore.ui.theme
  })
);
```

---

## Prop Validation

### Runtime Validation with Zod

```typescript
// Install zod: npm install zod
import { z } from 'zod';

// Define schemas
export const TilePropsSchema = z.object({
  tile: z.object({
    id: z.string(),
    value: z.number(),
    position: z.object({
      row: z.number(),
      col: z.number()
    }),
    isEmpty: z.boolean()
  }),
  position: z.object({
    row: z.number(),
    col: z.number()
  }),
  isMovable: z.boolean(),
  ariaLabel: z.string().optional(),
  tabindex: z.number().optional()
});

// Validate in component
<script lang="ts">
  import { TilePropsSchema } from '../schemas/props';

  export let tile: Tile;
  export let position: Position;
  export let isMovable: boolean;
  export let ariaLabel: string = '';
  export let tabindex: number = 0;

  // Validate props in development
  $: {
    if (import.meta.env.DEV) {
      try {
        TilePropsSchema.parse({
          tile,
          position,
          isMovable,
          ariaLabel,
          tabindex
        });
      } catch (error) {
        console.error('Invalid Tile props:', error);
      }
    }
  }
</script>
```

---

## Accessibility Integration

### ARIA Attributes

```typescript
// All interactive components include ARIA attributes
interface AccessibleProps {
  ariaLabel?: string;
  ariaDescribedBy?: string;
  ariaExpanded?: boolean;
  ariaDisabled?: boolean;
  role?: string;
  tabindex?: number;
}
```

### Focus Management

```typescript
// Focus management pattern
function manageFocus() {
  // Store previously focused element
  const previouslyFocused = document.activeElement;

  // Set focus to new element
  element.focus();

  // Return cleanup function
  return () => {
    if (previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus();
    }
  };
}
```

### Keyboard Navigation

```typescript
// Keyboard navigation pattern
function handleKeydown(event: KeyboardEvent) {
  const key = event.key;
  const target = event.target as HTMLElement;

  switch (key) {
    case 'ArrowUp':
      focusPreviousRow();
      event.preventDefault();
      break;
    case 'ArrowDown':
      focusNextRow();
      event.preventDefault();
      break;
    case 'ArrowLeft':
      focusPreviousCol();
      event.preventDefault();
      break;
    case 'ArrowRight':
      focusNextCol();
      event.preventDefault();
      break;
    case 'Enter':
    case ' ':
      activateElement(target);
      event.preventDefault();
      break;
  }
}
```

---

## Responsive Props

### Viewport-Based Props

```typescript
interface ResponsiveProps {
  // Fixed value
  size: number;

  // Or responsive object
  size: {
    mobile: number;
    tablet: number;
    desktop: number;
  };

  // Or use viewport store
}

// In component
<script>
  export let size: number | ResponsiveSizeObject;

  import { viewportStore } from '../stores/viewport';

  $: currentSize = typeof size === 'number'
    ? size
    : $viewportStore.isMobile
      ? size.mobile
      : $viewportStore.isTablet
        ? size.tablet
        : size.desktop;
</script>
```

---

## Type Safety Best Practices

### 1. Use Strict TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitReturns": true,
    "noImplicitThis": true,
    "alwaysStrict": true
  }
}
```

### 2. Export All Interfaces

```typescript
// Export from index.ts for easy importing
export type {
  GridProps,
  GridEvents,
  TileProps,
  TileEvents,
  ButtonProps,
  ButtonEvents,
  // ... all interfaces
};
```

### 3. Use Branded Types for IDs

```typescript
// Prevent type errors with branded types
type TileId = string & { readonly brand: unique symbol };
type GameId = string & { readonly brand: unique symbol };

function createTileId(id: string): TileId {
  return id as TileId;
}

function validateTileId(id: string): id is TileId {
  return id.startsWith('tile-');
}
```

---

## Conclusion

The TypeScript interface definitions provide:

✅ **Complete type safety** - All props and events typed
✅ **Clear component contracts** - Interfaces define expectations
✅ **Svelte integration** - Using createEventDispatcher properly
✅ **Accessibility by default** - ARIA attributes in interfaces
✅ **Validation support** - Runtime validation with Zod
✅ **Developer experience** - IntelliSense and error detection
✅ **Responsive patterns** - Viewport-aware props
✅ **Reusable primitives** - UI primitives fully typed

This type system ensures reliable, maintainable code with excellent developer experience.
