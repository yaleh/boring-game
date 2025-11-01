# ADR-003: Component Hierarchy Design - 43 Components

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a scalable component architecture for our puzzle game that:
- Maintains clear separation of concerns
- Supports 43+ components efficiently
- Minimizes prop drilling
- Enables easy testing
- Supports accessibility (WCAG 2.1 AA)
- Handles responsive design
- Follows composition over inheritance

## Decision

We will implement a **layered component hierarchy** with the following structure:

```
App (1)
├── Layout (5)
│   ├── Header
│   ├── Navigation
│   ├── MainContent
│   ├── Sidebar
│   └── Footer
├── Game (8)
│   ├── GameBoard
│   ├── Grid
│   ├── Tile
│   ├── TileGroup
│   ├── ScoreDisplay
│   ├── MoveCounter
│   ├── Timer
│   └── GameControls
├── UI Components (15)
│   ├── Button
│   ├── Icon
│   ├── Modal
│   ├── Dialog
│   ├── Menu
│   ├── MenuItem
│   ├── Dropdown
│   ├── Tooltip
│   ├── Toast
│   ├── ProgressBar
│   ├── Spinner
│   ├── Avatar
│   ├── Badge
│   ├── Card
│   └── Container
├── Forms (5)
│   ├── Input
│   ├── TextField
│   ├── Select
│   ├── Checkbox
│   └── RadioGroup
└── Utility (9)
    ├── LoadingScreen
    ├── ErrorBoundary
    ├── FeatureFlag
    ├── Portal
    ├── FocusTrap
    ├── Portal
    ├── AccessibilityAnnouncer
    ├── PerformanceMonitor
    └── DebugPanel
```

## Rationale

### Design Principles

1. **Single Responsibility** (Score: 5/5)
   - Each component has one clear purpose
   - Easy to understand and test
   - Reusable across contexts

2. **Composition over Inheritance** (Score: 5/5)
   - Components compose functionality
   - No deep inheritance hierarchies
   - Flexible composition patterns

3. **Container vs Presentational** (Score: 5/5)
   - Container components: logic, state, side effects
   - Presentational: rendering, props, styling
   - Clear separation of concerns

4. **Progressive Enhancement** (Score: 5/5)
   - Core functionality without JavaScript
   - Progressive enhancement with interactivity
   - Accessible base layer

### Layer Architecture

#### Layout Layer (5 components)
**Purpose:** Page structure and navigation
**Characteristics:**
- Page-level concerns
- Router integration
- Global state access

#### Game Layer (8 components)
**Purpose:** Game-specific UI and interaction
**Characteristics:**
- Tight coupling to game logic
- Performance-optimized rendering
- Animation integration

#### UI Components (15 components)
**Purpose:** Reusable design system
**Characteristics:**
- Framework-agnostic where possible
- Consistent styling (CSS variables)
- Accessibility built-in

#### Forms Layer (5 components)
**Purpose:** Form inputs and validation
**Characteristics:**
- Form state management
- Validation integration
- Error handling

#### Utility Layer (9 components)
**Purpose:** Cross-cutting concerns
**Characteristics:**
- Assistive features
- Performance monitoring
- Debugging tools

### Component Patterns

#### Compound Components
```svelte
<!-- Menu as compound component -->
<Menu>
  <MenuTrigger>Open Menu</MenuTrigger>
  <MenuContent>
    <MenuItem>Item 1</MenuItem>
    <MenuItem>Item 2</MenuItem>
  </MenuContent>
</Menu>
```

#### Render Props
```svelte
<GameBoard
  {grid}
  renderCell={(cell) => (
    <Tile value={cell.value} />
  )}
/>
```

#### Slot Composition
```svelte
<!-- Card with flexible content -->
<Card>
  <CardHeader slot="header">
    <CardTitle>Game Stats</CardTitle>
  </CardHeader>
  <CardContent>
    <ScoreDisplay />
  </CardContent>
</Card>
```

## Alternatives Considered

#### Atomic Design (Score: 3/5)
**Pros:**
- Clear hierarchy
- Reusable patterns
- Well-documented

**Cons:**
- Rigid structure
- Over-engineering risk
- Not game-specific

**Verdict:** Too rigid for game development

#### Component Soup (Score: 1/5)
**Pros:**
- Maximum flexibility

**Cons:**
- No structure
- Hard to maintain
- Inconsistent patterns

**Verdict:** Not suitable for senior-level development

#### Monolithic Components (Score: 2/5)
**Pros:**
- Simple structure
- Fewer files

**Cons:**
- Hard to test
- Not reusable
- Difficult to maintain

**Verdict:** Scales poorly

### Hierarchy Depth

**Decision:** Maximum 4 levels deep

```
Level 0: App
Level 1: Routes/Layout
Level 2: Features
Level 3: UI Primitives
```

**Rationale:**
- Reduces complexity
- Easier to trace data flow
- Better performance (fewer subscriptions)
- Simpler testing

## Implementation

### Component Template

```typescript
// Component interface
export interface ComponentProps {
  // Required props
  grid: Grid;

  // Optional props with defaults
  size?: 'small' | 'medium' | 'large';
  theme?: 'light' | 'dark';

  // Event handlers
  onMove?: (move: Move) => void;
  onWin?: () => void;

  // Slots
  $$slots?: any;
  $$scope?: any;
}

// Svelte component
<script lang="ts">
  import type { ComponentProps } from './types';

  export let grid: Grid;
  export let size: 'small' | 'medium' | 'large' = 'medium';
  export let theme: 'light' | 'dark' = 'light';
  export let onMove: (move: Move) => void = () => {};
  export let onWin: () => void = () => {};

  // Reactive statements
  $: isValid = validateGrid(grid);
</script>

<div class="component-name" data-size={size} data-theme={theme}>
  <!-- Content -->
</div>

<style>
  .component-name {
    /* Component styles */
  }
</style>
```

### Directory Structure

```
src/components/
├── ui/                    # Reusable UI components
│   ├── Button/
│   ├── Icon/
│   ├── Modal/
│   └── ...
├── game/                  # Game-specific components
│   ├── GameBoard/
│   ├── Tile/
│   └── ...
├── forms/                 # Form components
│   ├── Input/
│   └── ...
└── layout/                # Layout components
    ├── Header/
    ├── Navigation/
    └── ...
```

### Props Interface Design

```typescript
// Consistent prop naming
interface BaseProps {
  // HTML attributes
  id?: string;
  class?: string;

  // Event handlers
  onClick?: (event: MouseEvent) => void;
  onFocus?: (event: FocusEvent) => void;

  // A11y
  ariaLabel?: string;
  ariaDescribedBy?: string;
}

// Component-specific props extend base
interface GameBoardProps extends BaseProps {
  grid: Grid;
  interactive?: boolean;
  size?: BoardSize;
}
```

## Implications

### Positive
- Clear component organization
- Easy to find and reuse components
- Consistent patterns across app
- Excellent testability
- Good accessibility support

### Challenges
- Many files to manage (43 components)
- Requires strong naming conventions
- Need component documentation

### Mitigations
- Consistent folder structure
- Automated component generation
- Component documentation site
- Storybook for visual testing

## Testing Strategy

### Component Tests
- Unit tests for logic
- Integration tests for composition
- Snapshot tests for rendering
- Accessibility tests

### Test Structure
```typescript
describe('GameBoard', () => {
  it('should render grid correctly', () => {
    const { getByRole } = render(GameBoard, {
      props: { grid: mockGrid }
    });
    expect(getByRole('grid')).toBeInTheDocument();
  });

  it('should handle tile clicks', async () => {
    const onMove = vi.fn();
    render(GameBoard, {
      props: { grid: mockGrid, onMove }
    });
    await fireEvent.click(getTile());
    expect(onMove).toHaveBeenCalled();
  });
});
```

## Status

**Accepted** - Implementation complete in Stage 1.3

## Review Date

End of Phase 2

## References

- [Component Hierarchy Diagram](../diagrams/component-hierarchy.svg)
- [Component Library Documentation](../COMPONENT_LIBRARY.md)
- [Accessibility Guide](../guides/accessibility.md)
- [Component Testing Guide](../guides/component-testing.md)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
