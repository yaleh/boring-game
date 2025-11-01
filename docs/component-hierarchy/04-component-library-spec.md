# Reusable Component Library Specification

## Overview

This document defines the reusable component library for the Svelte puzzle game, organized into a scalable, maintainable structure supporting atomic design principles and component composition.

**Design Goals:**
- ✅ Reusable across game features and future projects
- ✅ Consistent API and behavior patterns
- ✅ Accessibility-first (WCAG 2.1 AA)
- ✅ Themeable and customizable
- ✅ Lightweight and performant
- ✅ Well-documented with examples

---

## Library Structure

```
src/lib/components/
├── ui/                          # UI Primitive Components
│   ├── Button.svelte
│   ├── Icon.svelte
│   ├── Modal.svelte
│   ├── Toggle.svelte
│   ├── Select.svelte
│   ├── Slider.svelte
│   ├── ProgressBar.svelte
│   ├── Tooltip.svelte
│   ├── Badge.svelte
│   ├── Overlay.svelte
│   └── index.ts                 # Barrel export
│
├── layout/                      # Layout Components
│   ├── Grid.svelte
│   ├── FlexContainer.svelte
│   ├── Stack.svelte
│   ├── Container.svelte
│   ├── Spacer.svelte
│   └── index.ts
│
├── feedback/                    # Feedback Components
│   ├── Toast.svelte
│   ├── Notification.svelte
│   ├── Alert.svelte
│   ├── LoadingSpinner.svelte
│   ├── SkeletonLoader.svelte
│   └── index.ts
│
├── form/                        # Form Components
│   ├── Input.svelte
│   ├── TextArea.svelte
│   ├── Checkbox.svelte
│   ├── RadioGroup.svelte
│   ├── FormField.svelte
│   └── index.ts
│
├── data-display/                # Data Display Components
│   ├── Counter.svelte
│   ├── Timer.svelte
│   ├── ProgressIndicator.svelte
│   ├── StatCard.svelte
│   ├── DataTable.svelte
│   └── index.ts
│
├── navigation/                  # Navigation Components
│   ├── Breadcrumbs.svelte
│   ├── Pagination.svelte
│   ├── Tabs.svelte
│   ├── Accordion.svelte
│   └── index.ts
│
├── accessibility/               # Accessibility Components
│   ├── ScreenReader.svelte
│   ├── FocusManager.svelte
│   ├── SkipLinks.svelte
│   ├── Announcer.svelte
│   └── index.ts
│
└── game/                        # Game-Specific Components
    ├── Tile.svelte
    ├── TileAnimator.svelte
    ├── Board.svelte
    ├── ScoreDisplay.svelte
    ├── GameBoard.svelte
    ├── AchievementBadge.svelte
    └── index.ts
```

---

## UI Primitives

### Button Component

**Purpose:** Interactive button element with variants and states

**File:** `src/lib/components/ui/Button.svelte`

**Props:**
```typescript
interface ButtonProps {
  // Content
  label?: string;
  icon?: string;
  iconPosition?: 'left' | 'right';
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;
  active?: boolean;

  // Accessibility
  ariaLabel?: string;
  ariaPressed?: boolean;
  type?: 'button' | 'submit' | 'reset';

  // Theme
  theme?: Theme;
}
```

**Usage Examples:**
```svelte
<!-- Basic usage -->
<Button label="Click me" on:click={handleClick} />

<!-- With icon -->
<Button label="Save" icon="save" iconPosition="left" />

<!-- Variants -->
<Button variant="primary" label="Primary" />
<Button variant="secondary" label="Secondary" />
<Button variant="danger" label="Delete" />
<Button variant="ghost" label="Cancel" />

<!-- Sizes -->
<Button size="sm" label="Small" />
<Button size="md" label="Medium" />
<Button size="lg" label="Large" />

<!-- States -->
<Button disabled label="Disabled" />
<Button loading label="Loading..." />
<Button active label="Active" />
```

**CSS Custom Properties:**
```css
--button-padding-xs: 4px 8px;
--button-padding-sm: 6px 12px;
--button-padding-md: 8px 16px;
--button-padding-lg: 12px 24px;
--button-padding-xl: 16px 32px;

--button-font-size-xs: 12px;
--button-font-size-sm: 14px;
--button-font-size-md: 16px;
--button-font-size-lg: 18px;
--button-font-size-xl: 20px;

--button-border-radius: 4px;

--button-primary-bg: var(--color-primary);
--button-primary-color: var(--color-on-primary);
--button-primary-hover-bg: var(--color-primary-hover);

--button-secondary-bg: var(--color-secondary);
--button-secondary-color: var(--color-on-secondary);
--button-secondary-hover-bg: var(--color-secondary-hover);

--button-focus-ring: 0 0 0 3px var(--color-focus-ring);
```

---

### Icon Component

**Purpose:** Scalable icon display with theming

**File:** `src/lib/components/ui/Icon.svelte`

**Props:**
```typescript
interface IconProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  color?: string;
  class?: string;
  ariaLabel?: string;
  ariaHidden?: boolean;
}
```

**Usage Examples:**
```svelte
<!-- Basic icon -->
<Icon name="save" />

<!-- Sized icon -->
<Icon name="save" size="sm" />
<Icon name="save" size={24} />

<!-- Colored icon -->
<Icon name="warning" color="red" />

<!-- Accessible icon -->
<Icon name="menu" ariaLabel="Open menu" />
```

**Icon Library:** Lucide Svelte or Heroicons
- **Size scale:** 12px, 16px, 20px, 24px, 32px, 48px
- **Usage:** 25+ common icons (save, edit, delete, menu, etc.)
- **Customization:** CSS variables for colors

---

### Modal Component

**Purpose:** Overlay dialog for focused interactions

**File:** `src/lib/components/ui/Modal.svelte`

**Props:**
```typescript
interface ModalProps {
  isOpen: boolean;
  title: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  closeOnOverlay?: boolean;
  closeOnEscape?: boolean;
  preventClose?: boolean;
  ariaLabel?: string;
  role?: 'dialog' | 'alertdialog';
}
```

**Events:**
```typescript
'model:open' | 'modal:close' | 'modal:overlay:click' | 'modal:escape'
```

**Usage Examples:**
```svelte
<!-- Basic modal -->
<Modal isOpen={showModal} title="Confirm Action">
  <p>Are you sure you want to delete this?</p>
  <div slot="footer">
    <Button variant="ghost" on:click={() => showModal = false}>Cancel</Button>
    <Button variant="danger" on:click={handleDelete}>Delete</Button>
  </div>
</Modal>

<!-- Large modal -->
<Modal isOpen={showHelp} title="Help" size="lg">
  <HelpContent />
</Modal>

<!-- Alert dialog -->
<Modal
  isOpen={showError}
  title="Error"
  role="alertdialog"
  ariaLabel="Error occurred"
>
  <ErrorMessage />
</Modal>
```

---

### Toggle Component

**Purpose:** Binary input control

**File:** `src/lib/components/ui/Toggle.svelte`

**Props:**
```typescript
interface ToggleProps {
  checked: boolean;
  label?: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
}
```

**Events:**
```typescript
'toggle:change' | 'toggle:focus' | 'toggle:blur'
```

**Usage Examples:**
```svelte
<!-- Basic toggle -->
<Toggle
  bind:checked={animationsEnabled}
  label="Enable animations"
  on:toggle:change={handleAnimationsChange}
/>

<!-- With description -->
<Toggle
  bind:checked={highContrast}
  label="High contrast mode"
  description="Increases color contrast for better visibility"
/>

<!-- Disabled toggle -->
<Toggle
  bind:checked={featureEnabled}
  disabled
  label="Premium feature"
/>
```

---

### Tooltip Component

**Purpose:** Hover/focus contextual information

**File:** `src/lib/components/ui/Tooltip.svelte`

**Props:**
```typescript
interface TooltipProps {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  trigger?: 'hover' | 'focus' | 'click';
  delay?: number;
  disabled?: boolean;
}
```

**Usage Examples:**
```svelte
<!-- Hover tooltip -->
<Tooltip content="Save your progress">
  <Button label="Save" icon="save" />
</Tooltip>

<!-- Tooltip with custom position -->
<Tooltip content="Delete item" position="top">
  <Button variant="danger" icon="trash" />
</Tooltip>

<!-- Focus-triggered tooltip -->
<Tooltip content="Keyboard shortcuts" trigger="focus">
  <Icon name="keyboard" />
</Tooltip>
```

---

## Layout Components

### Grid Component

**Purpose:** Responsive grid layout system

**File:** `src/lib/components/layout/Grid.svelte`

**Props:**
```typescript
interface GridProps {
  columns?: number | ResponsiveNumber;
  gap?: number | ResponsiveNumber;
  autoFlow?: 'row' | 'column' | 'dense';
  justifyItems?: 'start' | 'center' | 'end' | 'stretch';
  alignItems?: 'start' | 'center' | 'end' | 'stretch';
  class?: string;
}
```

**Usage Examples:**
```svelte
<!-- Fixed columns -->
<Grid columns={3} gap="md">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
</Grid>

<!-- Responsive columns -->
<Grid columns={{ mobile: 1, tablet: 2, desktop: 3 }} gap="md">
  <div>Item 1</div>
  <div>Item 2</div>
  <div>Item 3</div>
  <div>Item 4</div>
</Grid>

<!-- With alignment -->
<Grid columns={3} justifyItems="center" alignItems="center">
  <div>Centered</div>
</Grid>
```

---

### Stack Component

**Purpose:** Vertical/horizontal spacing utility

**File:** `src/lib/components/layout/Stack.svelte`

**Props:**
```typescript
interface StackProps {
  direction?: 'vertical' | 'horizontal';
  gap?: number | ResponsiveNumber;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';
  wrap?: boolean;
  class?: string;
}
```

**Usage Examples:**
```svelte
<!-- Vertical stack -->
<Stack direction="vertical" gap="md">
  <h1>Title</h1>
  <p>Description</p>
  <Button label="Action" />
</Stack>

<!-- Horizontal stack -->
<Stack direction="horizontal" gap="sm" align="center">
  <Icon name="user" />
  <span>Username</span>
  <Button size="sm" label="Edit" />
</Stack>

<!-- Responsive gap -->
<Stack direction="vertical" gap={{ mobile: 'sm', desktop: 'lg' }}>
  <div>Item 1</div>
  <div>Item 2</div>
</Stack>
```

---

### Spacer Component

**Purpose:** Flexible space divider

**File:** `src/lib/components/layout/Spacer.svelte`

**Props:**
```typescript
interface SpacerProps {
  size?: number | ResponsiveNumber;
  axis?: 'vertical' | 'horizontal' | 'both';
  class?: string;
}
```

**Usage Examples:**
```svelte
<!-- Vertical space -->
<Stack direction="vertical" gap="sm">
  <h1>Title</h1>
  <Spacer size="lg" />
  <p>Content below</p>
</Stack>

<!-- Horizontal space -->
<Stack direction="horizontal" gap="sm">
  <Button label="Cancel" />
  <Spacer size="md" />
  <Button label="Save" />
</Spacer>
```

---

## Feedback Components

### Toast Component

**Purpose:** Temporary notification messages

**File:** `src/lib/components/feedback/Toast.svelte`

**Props:**
```typescript
interface ToastProps {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
  dismissible?: boolean;
  actions?: ToastAction[];
}
```

**Usage Examples:**
```svelte
<!-- Basic toast -->
<Toast
  message="Game saved successfully!"
  type="success"
  duration={3000}
/>

<!-- With actions -->
<Toast
  message="New version available"
  type="info"
  duration={0}
  actions={[
    { label: 'Update', action: handleUpdate },
    { label: 'Later', action: handleLater }
  ]}
/>
```

---

### Alert Component

**Purpose:** Persistent important messages

**File:** `src/lib/components/feedback/Alert.svelte`

**Props:**
```typescript
interface AlertProps {
  title?: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  dismissible?: boolean;
  icon?: string;
  actions?: AlertAction[];
}
```

**Usage Examples:**
```svelte
<!-- Success alert -->
<Alert
  title="Level Complete!"
  message="You solved the puzzle in 25 moves"
  type="success"
  icon="check-circle"
/>

<!-- Error alert -->
<Alert
  title="Connection Error"
  message="Unable to save progress. Please try again."
  type="error"
  icon="wifi-off"
  dismissible
/>

<!-- With actions -->
<Alert
  title="Unsaved Changes"
  message="You have unsaved changes"
  type="warning"
  actions={[
    { label: 'Save', variant: 'primary', action: handleSave },
    { label: 'Discard', variant: 'ghost', action: handleDiscard }
  ]}
/>
```

---

### LoadingSpinner Component

**Purpose:** Loading state indicator

**File:** `src/lib/components/feedback/LoadingSpinner.svelte`

**Props:**
```typescript
interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  color?: string;
  label?: string;
}
```

**Usage Examples:**
```svelte
<!-- Basic spinner -->
<LoadingSpinner size="md" />

<!-- With label -->
<LoadingSpinner size="lg" label="Loading..." />

<!-- Custom color -->
<LoadingSpinner color="var(--color-primary)" />
```

---

## Data Display Components

### Counter Component

**Purpose:** Numeric display with formatting

**File:** `src/lib/components/data-display/Counter.svelte`

**Props:**
```typescript
interface CounterProps {
  value: number;
  label?: string;
  format?: 'number' | 'decimal' | 'percentage' | 'currency';
  precision?: number;
  showTrend?: boolean;
  trendDirection?: 'up' | 'down' | 'neutral';
}
```

**Usage Examples:**
```svelte
<!-- Basic counter -->
<Counter value={42} label="Moves" />

<!-- Formatted counter -->
<Counter value={0.85} format="percentage" precision={2} />

<!-- With trend -->
<Counter
  value={150}
  label="Score"
  showTrend
  trendDirection="up"
/>
```

---

### Timer Component

**Purpose:** Time display and tracking

**File:** `src/lib/components/data-display/Timer.svelte`

**Props:**
```typescript
interface TimerProps {
  startTime?: number;
  endTime?: number;
  isRunning?: boolean;
  format?: 'mm:ss' | 'hh:mm:ss' | 'ms';
  autoStart?: boolean;
  showLabel?: boolean;
}
```

**Events:**
```typescript
'timer:start' | 'timer:stop' | 'timer:tick' | 'timer:complete'
```

**Usage Examples:**
```svelte
<!-- Elapsed time -->
<Timer startTime={gameStartTime} format="mm:ss" showLabel />

<!-- Countdown timer -->
<Timer
  endTime={currentTime + 60000}
  format="mm:ss"
  isRunning={true}
  on:timer:complete={handleTimeout}
/>

<!-- Manual control -->
<Timer bind:startTime bind:endTime bind:isRunning />
```

---

### ProgressBar Component

**Purpose:** Progress visualization

**File:** `src/lib/components/data-display/ProgressBar.svelte`

**Props:**
```typescript
interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showPercentage?: boolean;
  animated?: boolean;
  variant?: 'determinate' | 'indeterminate';
  size?: 'sm' | 'md' | 'lg';
}
```

**Usage Examples:**
```svelte
<!-- Determinate progress -->
<ProgressBar
  value={70}
  max={100}
  label="Level progress"
  showPercentage
  animated
/>

<!-- Indeterminate progress -->
<ProgressBar
  variant="indeterminate"
  label="Loading"
/>
```

---

### StatCard Component

**Purpose:** Statistical information display

**File:** `src/lib/components/data-display/StatCard.svelte`

**Props:**
```typescript
interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: string;
  variant?: 'default' | 'success' | 'warning' | 'error';
  size?: 'sm' | 'md' | 'lg';
}
```

**Usage Examples:**
```svelte
<!-- Basic stat card -->
<StatCard
  title="Total Moves"
  value={150}
  icon="move"
/>

<!-- With change indicator -->
<StatCard
  title="Best Score"
  value={2500}
  change={-50}
  changeLabel="vs last week"
  icon="trophy"
  variant="success"
/>
```

---

## Accessibility Components

### ScreenReader Component

**Purpose:** Screen reader announcements

**File:** `src/lib/components/accessibility/ScreenReader.svelte`

**Props:**
```typescript
interface ScreenReaderProps {
  politeness?: 'polite' | 'assertive' | 'off';
  message?: string;
  priority?: 'low' | 'normal' | 'high';
}
```

**Events:**
```typescript
'announce' | 'clear'
```

**Usage Examples:**
```svelte
<!-- Announce game state -->
<ScreenReader
  message={`Game won in ${moves} moves`}
  politeness="polite"
/>

<!-- Assertive announcement -->
<ScreenReader
  message="Connection lost"
  politeness="assertive"
  priority="high"
/>
```

---

### FocusManager Component

**Purpose:** Focus orchestration and trapping

**File:** `src/lib/components/accessibility/FocusManager.svelte`

**Props:**
```typescript
interface FocusManagerProps {
  trap?: boolean;
  loop?: boolean;
  active?: boolean;
  initialFocus?: string;
  restoreFocus?: boolean;
}
```

**Events:**
```typescript
'focus:enter' | 'focus:exit' | 'focus:trap'
```

**Usage Examples:**
```svelte
<!-- Trap focus in modal -->
<FocusManager trap active={showModal}>
  <Modal isOpen={showModal}>
    <!-- Modal content with focusable elements -->
  </Modal>
</FocusManager>

<!-- Focus loop in menu -->
<FocusManager trap loop active={showMenu}>
  <nav>
    <!-- Navigation items -->
  </nav>
</FocusManager>
```

---

## Game-Specific Components

### Tile Component

**Purpose:** Puzzle tile display and interaction

**File:** `src/lib/components/game/Tile.svelte`

**Props:**
```typescript
interface GameTileProps {
  tile: Tile;
  position: Position;
  isMovable: boolean;
  theme: Theme;
  animationDuration?: number;
}
```

**Events:**
```typescript
'tile:move' | 'tile:focus' | 'tile:blur'
```

**Usage Examples:**
```svelte
<!-- In Grid component -->
<Grid>
  {#each tiles as tile}
    <Tile
      {tile}
      position={tile.position}
      isMovable={canMove(tile)}
      {theme}
      on:tile:move={handleTileMove}
    />
  {/each}
</Grid>
```

---

### ScoreDisplay Component

**Purpose:** Game score visualization

**File:** `src/lib/components/game/ScoreDisplay.svelte`

**Props:**
```typescript
interface ScoreDisplayProps {
  score: number;
  bestScore?: number;
  moves: number;
  timeElapsed?: number;
  showBreakdown?: boolean;
}
```

**Usage Examples:**
```svelte
<ScoreDisplay
  score={1500}
  bestScore={2000}
  moves={25}
  timeElapsed={120}
  showBreakdown
/>
```

---

### AchievementBadge Component

**Purpose:** Achievement unlock display

**File:** `src/lib/components/game/AchievementBadge.svelte`

**Props:**
```typescript
interface AchievementBadgeProps {
  achievement: Achievement;
  unlocked: boolean;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}
```

**Usage Examples:**
```svelte
<AchievementBadge
  achievement={achievement}
  unlocked={true}
  size="md"
  showDetails
/>
```

---

## Component Composition Patterns

### Slot Pattern

```svelte
<!-- Use slots for flexible content -->
<script>
  export let title: string;
  export let variant: 'default' | 'compact' | 'detailed' = 'default';
</script>

<div class="card" class:variant-compact={variant === 'compact'}>
  <header class="card-header">
    <h3>{title}</h3>
  </header>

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
<Card title="User Profile">
  <p>Profile information</p>
  <div slot="footer">
    <Button label="Edit" />
  </div>
</Card>
```

---

### Compound Component Pattern

```svelte
<!-- Select with SelectOption children -->
<script>
  import { createEventDispatcher } from 'svelte';

  export let value: string;
  export let label: string;
  export let disabled: boolean = false;

  const dispatch = createEventDispatcher();

  let isOpen = false;
  let options = [];

  // Collect options from children
  // Implementation details...
</script>

<div class="select">
  <button
    class="select-trigger"
    disabled={disabled}
    on:click={() => isOpen = !isOpen}
  >
    <span>{value || label}</span>
    <Icon name="chevron-down" />
  </button>

  {#if isOpen}
    <div class="select-options">
      <slot />
    </div>
  {/if}
</div>

<!-- Usage -->
<Select bind:value label="Choose option">
  <SelectOption value="option1">Option 1</SelectOption>
  <SelectOption value="option2">Option 2</SelectOption>
</Select>
```

---

## Theme Integration

### CSS Custom Properties

```css
/* src/lib/styles/theme.css */
:root {
  /* Colors */
  --color-primary: #4a90e2;
  --color-primary-hover: #357abd;
  --color-secondary: #50c878;
  --color-danger: #e24a4a;
  --color-warning: #f0ad4e;
  --color-info: #5bc0de;

  /* Spacing */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;

  /* Typography */
  --font-size-xs: 12px;
  --font-size-sm: 14px;
  --font-size-md: 16px;
  --font-size-lg: 18px;
  --font-size-xl: 24px;

  /* Borders */
  --border-radius-sm: 4px;
  --border-radius-md: 8px;
  --border-radius-lg: 12px;
  --border-radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.1);
  --shadow-md: 0 4px 6px rgba(0,0,0,0.1);
  --shadow-lg: 0 10px 15px rgba(0,0,0,0.1);

  /* Focus Ring */
  --focus-ring: 0 0 0 3px rgba(74, 144, 226, 0.3);
}
```

### Theme Switching

```typescript
// src/lib/stores/theme.ts
import { writable } from 'svelte/store';

export const theme = writable<'light' | 'dark'>('light');

export function toggleTheme() {
  theme.update(current => current === 'light' ? 'dark' : 'light');
}
```

```css
/* Component styles adapt to theme */
.button {
  background-color: var(--color-primary);
  color: white;
}

[data-theme="dark"] .button {
  background-color: var(--color-primary-dark);
}
```

---

## Documentation Standards

### Component Documentation Template

```typescript
/**
 * Button Component
 *
 * A versatile button component with multiple variants, sizes, and states.
 * Supports icons, loading states, and full accessibility compliance.
 *
 * @example Basic usage
 * <Button label="Click me" on:click={handleClick} />
 *
 * @example With icon
 * <Button label="Save" icon="save" iconPosition="left" />
 *
 * @example Variants
 * <Button variant="primary" label="Primary" />
 * <Button variant="danger" label="Delete" />
 *
 * @see https://example.com/docs/button
 */
```

### Story Files

```typescript
// src/lib/components/ui/Button.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte';
import Button from './Button.svelte';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: {
    label: 'Click me',
    variant: 'primary',
    size: 'md'
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'danger']
    },
    size: {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg', 'xl']
    }
  }
} satisfies Meta<Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { variant: 'primary' }
};

export const WithIcon: Story = {
  args: { label: 'Save', icon: 'save', iconPosition: 'left' }
};
```

---

## Testing Strategy

### Component Unit Tests

```typescript
// src/lib/components/ui/Button.test.ts
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/svelte';
import Button from './Button.svelte';

describe('Button', () => {
  it('renders with label', () => {
    const { getByRole } = render(Button, {
      props: { label: 'Click me' }
    });

    expect(getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('emits click event', async () => {
    const { component, getByRole } = render(Button, {
      props: { label: 'Click me' }
    });

    let clicked = false;
    component.$on('button:click', () => { clicked = true; });

    await fireEvent.click(getByRole('button'));
    expect(clicked).toBe(true);
  });

  it('applies variant classes', () => {
    const { container } = render(Button, {
      props: { label: 'Click me', variant: 'danger' }
    });

    expect(container.querySelector('.variant-danger')).toBeInTheDocument();
  });

  it('respects disabled state', () => {
    const { getByRole } = render(Button, {
      props: { label: 'Click me', disabled: true }
    });

    const button = getByRole('button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });
});
```

### Accessibility Tests

```typescript
// src/lib/components/ui/Button.a11y.test.ts
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import { axe } from 'jest-axe';
import Button from './Button.svelte';

describe('Button Accessibility', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(Button, {
      props: { label: 'Accessible Button' }
    });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has proper ARIA attributes', () => {
    const { getByRole } = render(Button, {
      props: {
        label: 'Click me',
        ariaLabel: 'Custom label'
      }
    });

    const button = getByRole('button');
    expect(button).toHaveAttribute('aria-label', 'Custom label');
  });
});
```

---

## Bundle Size Optimization

### Tree Shaking

```typescript
// Named exports for tree shaking
export { default as Button } from './Button.svelte';
export { default as Icon } from './Icon.svelte';
export { default as Modal } from './Modal.svelte';

// Barrel index
// src/lib/components/ui/index.ts
export { default as Button } from './Button.svelte';
export { default as Icon } from './Icon.svelte';
export { default as Modal } from './Modal.svelte';
```

### Code Splitting

```typescript
// Lazy load non-critical components
const Modal = lazy(() => import('./Modal.svelte'));
const Toast = lazy(() => import('./Toast.svelte'));

// Usage with Suspense
{#if showModal}
  <Suspense fallback={<LoadingSpinner />}>
    <Modal />
  </Suspense>
{/if}
```

### Bundle Size Targets

| Component Type | Individual Size | Bundle Impact |
|---------------|----------------|---------------|
| UI Primitives | <2 KB | <50 components = <100 KB |
| Layout | <1 KB | <10 components = <10 KB |
| Feedback | <2 KB | <10 components = <20 KB |
| Data Display | <2 KB | <10 components = <20 KB |
| Game-Specific | <3 KB | <10 components = <30 KB |

**Total Estimated Bundle Size:** ~180 KB (36% of 500KB target) ✅

---

## Naming Conventions

### File Naming

```
✅ Correct
- Button.svelte
- TileAnimator.svelte
- GameBoard.svelte
- ScreenReader.svelte

❌ Incorrect
- button.svelte
- tile-animator.svelte
- gameBoard.svelte
- screen_reader.svelte
```

### CSS Classes

```css
/* Component-level */
.component-name { }

/* Variants */
.component-name--variant-primary { }
.component-name--variant-secondary { }

/* States */
.component-name--disabled { }
.component-name--loading { }
.component-name--active { }

/* Elements */
.component-name__header { }
.component-name__body { }
.component-name__footer { }
.component-name__icon { }

/* Modifiers */
.component-name--size-sm { }
.component-name--size-lg { }
```

---

## Performance Guidelines

### Rendering Optimization

1. **Minimal Reactive Statements:**
```typescript
// ❌ Too many reactive statements
$: if (a) { b = c; }
$: if (d) { e = f; }
$: if (g) { h = i; }

// ✅ Combined reactive logic
$: {
  if (a) b = c;
  if (d) e = f;
  if (g) h = i;
}
```

2. **Derived Stores for Complex Calculations:**
```typescript
// ✅ Use derived stores
const expensiveCalculation = derived(
  store,
  $store => expensiveComputation($store.data)
);
```

3. **Conditional Rendering:**
```svelte
{#if condition}
  <HeavyComponent />
{/if}
```

### Memory Management

```typescript
// Cleanup subscriptions
import { onDestroy } from 'svelte';

let unsubscribe: () => void;

onDestroy(() => {
  unsubscribe?.();
});

// Cleanup intervals/timeouts
let interval: number;

onDestroy(() => {
  clearInterval(interval);
});
```

---

## Conclusion

The reusable component library provides:

✅ **Complete UI primitive set** - 25+ reusable components
✅ **Consistent API patterns** - Unified prop and event interfaces
✅ **Accessibility-first** - WCAG 2.1 AA compliance built-in
✅ **Themeable architecture** - CSS custom properties and theme switching
✅ **Atomic design structure** - Organized by purpose and complexity
✅ **Comprehensive documentation** - Examples and Storybook integration
✅ **Testing strategy** - Unit tests and accessibility tests
✅ **Performance optimized** - Tree-shaking and code splitting
✅ **Bundle size conscious** - <200 KB total impact

This library serves as the foundation for the puzzle game and can be extracted for use in future projects.
