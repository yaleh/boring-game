# Component Library Documentation

**Total Components:** 43
**Version:** 1.0

## Component Hierarchy

```
Component Library (43 components)
├── Layout (5)
│   ├── Header
│   ├── Navigation
│   ├── MainContent
│   ├── Sidebar
│   └── Footer
├── Game Components (8)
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
└── Utility (10)
    ├── LoadingScreen
    ├── ErrorBoundary
    ├── FeatureFlag
    ├── Portal
    ├── FocusTrap
    ├── AccessibilityAnnouncer
    ├── PerformanceMonitor
    ├── DebugPanel
    ├── KeyboardShortcuts
    └── LazyLoad
```

## Layout Components (5)

### Header

Top navigation bar component.

**Location:** `src/components/layout/Header.svelte`

**Props:**
```typescript
interface HeaderProps {
  title?: string;
  showBackButton?: boolean;
  actions?: () => import('svelte').ComponentType;
}
```

**Example:**
```svelte
<Header title="Game" showBackButton={true}>
  <IconButton slot="actions" icon="settings" />
</Header>
```

**Slots:**
- `default` - Title area
- `actions` - Right-aligned actions

---

### Navigation

Bottom navigation bar for mobile.

**Location:** `src/components/layout/Navigation.svelte`

**Props:**
```typescript
interface NavigationProps {
  items: Array<{
    label: string;
    icon: string;
    href: string;
    active?: boolean;
  }>;
}
```

**Example:**
```svelte
<Navigation
  items={[
    { label: 'Game', icon: 'gamepad', href: '/game', active: true },
    { label: 'Stats', icon: 'chart', href: '/stats' }
  ]}
/>
```

---

### MainContent

Wraps main page content with proper spacing.

**Location:** `src/components/layout/MainContent.svelte`

**Props:**
```typescript
interface MainContentProps {
  padding?: 'none' | 'small' | 'medium' | 'large';
  maxWidth?: string;
}
```

**Example:**
```svelte
<MainContent padding="medium" maxWidth="800px">
  <slot />
</MainContent>
```

---

### Sidebar

Left or right sidebar component.

**Location:** `src/components/layout/Sidebar.svelte`

**Props:**
```typescript
interface SidebarProps {
  position?: 'left' | 'right';
  width?: string;
  collapsed?: boolean;
}
```

**Example:**
```svelte
<Sidebar position="left" width="250px">
  <nav slot="content">
    <MenuItem>Item 1</MenuItem>
    <MenuItem>Item 2</MenuItem>
  </nav>
</Sidebar>
```

---

### Footer

Page footer component.

**Location:** `src/components/layout/Footer.svelte`

**Props:**
```typescript
interface FooterProps {
  copyright?: string;
  links?: Array<{ label: string; href: string }>;
}
```

**Example:**
```svelte
<Footer
  copyright="© 2025 Game"
  links={[
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' }
  ]}
/>
```

---

## Game Components (8)

### GameBoard

Main game board container.

**Location:** `src/components/game/GameBoard.svelte`

**Props:**
```typescript
interface GameBoardProps {
  grid: Grid;
  interactive?: boolean;
  tileSize?: number;
  animateMoves?: boolean;
  onMove?: (move: Move) => void;
  onWin?: () => void;
}
```

**Events:**
- `move` - Fired when player makes a move
- `win` - Fired when game is won

**Example:**
```svelte
<GameBoard
  {grid}
  interactive={true}
  tileSize={64}
  on:move={(e) => handleMove(e.detail)}
  on:win={() => showWinModal()}
/>
```

---

### Grid

Renders the game grid.

**Location:** `src/components/game/Grid.svelte`

**Props:**
```typescript
interface GridProps {
  grid: Grid;
  tileSize?: number;
  gap?: number;
}
```

**Example:**
```svelte
<Grid {grid} tileSize={64} gap={4} />
```

---

### Tile

Individual tile component.

**Location:** `src/components/game/Tile.svelte`

**Props:**
```typescript
interface TileProps {
  tile: Tile;
  size?: number;
  interactive?: boolean;
  selected?: boolean;
  onClick?: (tile: Tile) => void;
}
```

**Events:**
- `click` - Fired when tile is clicked

**Example:**
```svelte
<Tile
  {tile}
  size={64}
  interactive={true}
  selected={isSelected}
  on:click={() => selectTile(tile)}
/>
```

**Styling:**
```svelte
<style>
  .tile {
    width: 64px;
    height: 64px;
    background: white;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    transition: transform 0.2s ease;

    &.selected {
      transform: scale(1.1);
    }
  }
</style>
```

---

### TileGroup

Groups related tiles (for combo logic).

**Location:** `src/components/game/TileGroup.svelte`

**Props:**
```typescript
interface TileGroupProps {
  tiles: Tile[];
  groupType: 'combo' | 'special' | 'normal';
}
```

---

### ScoreDisplay

Displays current score.

**Location:** `src/components/game/ScoreDisplay.svelte`

**Props:**
```typescript
interface ScoreDisplayProps {
  score: number;
  label?: string;
  animated?: boolean;
}
```

**Example:**
```svelte
<ScoreDisplay score={1234} label="Score" animated={true} />
```

---

### MoveCounter

Displays number of moves made.

**Location:** `src/components/game/MoveCounter.svelte`

**Props:**
```typescript
interface MoveCounterProps {
  moves: number;
  target?: number;
  showTarget?: boolean;
}
```

**Example:**
```svelte
<MoveCounter moves={25} target={30} showTarget={true} />
```

---

### Timer

Game timer component.

**Location:** `src/components/game/Timer.svelte`

**Props:**
```typescript
interface TimerProps {
  startTime: number;
  running?: boolean;
  format?: 'mm:ss' | 'hh:mm:ss';
}
```

**Methods:**
- `start()` - Start timer
- `pause()` - Pause timer
- `reset()` - Reset timer

**Example:**
```svelte
<Timer startTime={startTimestamp} running={isPlaying} format="mm:ss" />
```

---

### GameControls

Collection of game control buttons.

**Location:** `src/components/game/GameControls.svelte`

**Props:**
```typescript
interface GameControlsProps {
  canUndo?: boolean;
  canRedo?: boolean;
  canPause?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onPause?: () => void;
  onReset?: () => void;
}
```

**Example:**
```svelte
<GameControls
  canUndo={true}
  canRedo={false}
  canPause={true}
  onUndo={() => undo()}
  onPause={() => pause()}
/>
```

---

## UI Components (15)

### Button

Primary interactive button.

**Location:** `src/components/ui/Button.svelte`

**Props:**
```typescript
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export let variant: ButtonProps['variant'] = 'primary';
export let size: ButtonProps['size'] = 'medium';
export let disabled = false;
export let loading = false;
export let fullWidth = false;
```

**Example:**
```svelte
<Button variant="primary" size="medium" on:click={handleClick}>
  Play Game
</Button>

<Button variant="outline" size="small" disabled={true}>
  Disabled
</Button>

<Button variant="secondary" loading={true}>
  Loading...
</Button>
```

**Slots:**
- `default` - Button content
- `icon` - Icon (optional)

---

### Icon

Displays SVG icons.

**Location:** `src/components/ui/Icon.svelte`

**Props:**
```typescript
interface IconProps {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}
```

**Example:**
```svelte
<Icon name="play" size={24} color="blue" />

<Button>
  <Icon name="play" slot="icon" />
  Play
</Button>
```

**Available Icons:**
- play, pause, stop
- chevron-left, chevron-right, chevron-up, chevron-down
- check, x, plus, minus
- settings, home, user, menu
- And 40+ more...

---

### Modal

Overlay modal dialog.

**Location:** `src/components/ui/Modal.svelte`

**Props:**
```typescript
interface ModalProps {
  open: boolean;
  title?: string;
  size?: 'small' | 'medium' | 'large' | 'fullscreen';
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
}
```

**Events:**
- `open` - Fired when modal opens
- `close` - Fired when modal closes

**Example:**
```svelte
<Modal bind:open={showModal} title="Settings" size="medium">
  <p>Modal content goes here</p>
  <div slot="footer">
    <Button on:click={() => showModal = false}>Cancel</Button>
    <Button variant="primary" on:click={() => save()}>Save</Button>
  </div>
</Modal>
```

**Slots:**
- `default` - Modal content
- `footer` - Modal footer

---

### Dialog

Simple dialog component.

**Location:** `src/components/ui/Dialog.svelte`

**Props:**
```typescript
interface DialogProps {
  open: boolean;
  type?: 'alert' | 'confirm' | 'prompt';
  title?: string;
  message?: string;
}
```

**Example:**
```svelte
<Dialog
  bind:open={showDialog}
  type="confirm"
  title="Delete Game"
  message="Are you sure?"
  on:confirm={handleConfirm}
/>
```

---

### Menu

Dropdown menu component.

**Location:** `src/components/ui/Menu.svelte`

**Props:**
```typescript
interface MenuProps {
  items: Array<{
    label: string;
    icon?: string;
    disabled?: boolean;
    action?: () => void;
  }>;
  align?: 'left' | 'right';
}
```

**Example:**
```svelte
<Menu
  items={[
    { label: 'New Game', icon: 'plus', action: () => newGame() },
    { label: 'Settings', icon: 'settings', action: () => openSettings() },
    { label: 'Quit', icon: 'logout', action: () => quit() }
  ]}
  align="right"
/>
```

---

### MenuItem

Individual menu item.

**Location:** `src/components/ui/MenuItem.svelte`

**Props:**
```typescript
interface MenuItemProps {
  label: string;
  icon?: string;
  disabled?: boolean;
  active?: boolean;
}

export let label: string;
export let icon: string | undefined = undefined;
export let disabled = false;
export let active = false;
```

**Example:**
```svelte
<MenuItem label="New Game" icon="plus" on:click={newGame} />

<!-- Used in compound component -->
<Menu>
  <MenuItem label="Item 1" />
  <MenuItem label="Item 2" active={true} />
</Menu>
```

---

### Dropdown

Select dropdown component.

**Location:** `src/components/ui/Dropdown.svelte`

**Props:**
```typescript
interface DropdownProps {
  options: Array<{ label: string; value: string; disabled?: boolean }>;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
}

export let options: DropdownProps['options'];
export let value: string | undefined = undefined;
export let placeholder = 'Select...';
export let disabled = false;
```

**Example:**
```svelte
<Dropdown
  options={[
    { label: 'Easy', value: 'easy' },
    { label: 'Medium', value: 'medium' },
    { label: 'Hard', value: 'hard' }
  ]}
  bind:value={difficulty}
/>
```

---

### Tooltip

Tooltip for additional information.

**Location:** `src/components/ui/Tooltip.svelte`

**Props:**
```typescript
interface TooltipProps {
  text: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}
```

**Example:**
```svelte
<Tooltip text="Click to play" position="top">
  <Button>Play</Button>
</Tooltip>
```

---

### Toast

Transient notification message.

**Location:** `src/components/ui/Toast.svelte`

**Props:**
```typescript
interface ToastProps {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
  closable?: boolean;
}
```

**Example:**
```svelte
<Toast
  message="Game saved!"
  type="success"
  duration={3000}
  closable={true}
/>
```

---

### ProgressBar

Shows progress of a task.

**Location:** `src/components/ui/ProgressBar.svelte`

**Props:**
```typescript
interface ProgressBarProps {
  value: number; // 0-100
  max?: number;
  showLabel?: boolean;
  animated?: boolean;
  color?: string;
}
```

**Example:**
```svelte
<ProgressBar value={65} showLabel={true} animated={true} />

<!-- Determinate -->
<ProgressBar value={75} max={100} />

<!-- Indeterminate -->
<ProgressBar animated={true} />
```

---

### Spinner

Loading spinner indicator.

**Location:** `src/components/ui/Spinner.svelte`

**Props:**
```typescript
interface SpinnerProps {
  size?: number;
  color?: string;
  thickness?: number;
}
```

**Example:**
```svelte
<Spinner size={32} color="blue" />

<div class="loading">
  <Spinner size={24} />
  <span>Loading...</span>
</div>
```

---

### Avatar

User avatar component.

**Location:** `src/components/ui/Avatar.svelte`

**Props:**
```typescript
interface AvatarProps {
  src?: string;
  alt?: string;
  name?: string;
  size?: 'small' | 'medium' | 'large';
  rounded?: boolean;
}
```

**Example:**
```svelte
<Avatar src="/avatar.jpg" alt="User Avatar" size="medium" />

<Avatar name="John Doe" size="large" />
```

---

### Badge

Status badge component.

**Location:** `src/components/ui/Badge.svelte`

**Props:**
```typescript
interface BadgeProps {
  text: string;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  size?: 'small' | 'medium';
  dot?: boolean;
}
```

**Example:**
```svelte
<Badge text="New" variant="success" />

<Badge text="3" variant="primary" dot={true} />

<Badge text="Pro" variant="secondary" size="small" />
```

---

### Card

Card container component.

**Location:** `src/components/ui/Card.svelte`

**Props:**
```typescript
interface CardProps {
  padding?: 'none' | 'small' | 'medium' | 'large';
  shadow?: boolean;
  border?: boolean;
  hoverable?: boolean;
}
```

**Example:**
```svelte
<Card padding="medium" shadow={true} hoverable={true}>
  <h3 slot="header">Card Title</h3>
  <p>Card content</p>
  <div slot="footer">
    <Button>Action</Button>
  </div>
</Card>
```

**Slots:**
- `header` - Card header (optional)
- `default` - Card content
- `footer` - Card footer (optional)

---

### Container

Layout container component.

**Location:** `src/components/ui/Container.svelte`

**Props:**
```typescript
interface ContainerProps {
  maxWidth?: string;
  padding?: string;
  center?: boolean;
  fluid?: boolean;
}
```

**Example:**
```svelte
<Container maxWidth="800px" padding="1rem" center={true}>
  <slot />
</Container>

<Container fluid={true}>
  <slot />
</Container>
```

---

## Forms (5)

### Input

Basic text input.

**Location:** `src/components/forms/Input.svelte`

**Props:**
```typescript
interface InputProps {
  type?: 'text' | 'email' | 'password' | 'number' | 'search';
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  error?: string;
  label?: string;
}

export let type: InputProps['type'] = 'text';
export let value: string | undefined = undefined;
export let placeholder = '';
export let disabled = false;
export let error: string | undefined = undefined;
```

**Events:**
- `input` - Fired on input change
- `change` - Fired when input loses focus
- `blur` - Fired when input loses focus

**Example:**
```svelte
<Input
  type="text"
  placeholder="Enter your name"
  bind:value={name}
  label="Name"
  required={true}
/>

<Input
  type="password"
  placeholder="Enter password"
  bind:value={password}
  error="Password is required"
/>
```

---

### TextField

Multi-line text input.

**Location:** `src/components/forms/TextField.svelte`

**Props:**
```typescript
interface TextFieldProps {
  value?: string;
  placeholder?: string;
  rows?: number;
  resize?: 'none' | 'both' | 'horizontal' | 'vertical';
  disabled?: boolean;
  label?: string;
}

export let value: string | undefined = undefined;
export let placeholder = '';
export let rows = 4;
export let resize: TextFieldProps['resize'] = 'vertical';
```

**Example:**
```svelte
<TextField
  bind:value={description}
  placeholder="Enter description"
  rows={4}
  resize="vertical"
  label="Description"
/>
```

---

### Select

Select dropdown.

**Location:** `src/components/forms/Select.svelte`

**Props:**
```typescript
interface SelectProps {
  options: Array<{ label: string; value: string; disabled?: boolean }>;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  multiple?: boolean;
  label?: string;
}

export let options: SelectProps['options'];
export let value: string | undefined = undefined;
export let placeholder = 'Select...';
export let disabled = false;
export let multiple = false;
```

**Example:**
```svelte
<Select
  options={[
    { label: 'Option 1', value: 'opt1' },
    { label: 'Option 2', value: 'opt2', disabled: true },
    { label: 'Option 3', value: 'opt3' }
  ]}
  bind:value={selectedValue}
  label="Select Option"
/>
```

---

### Checkbox

Checkbox input.

**Location:** `src/components/forms/Checkbox.svelte`

**Props:**
```typescript
interface CheckboxProps {
  checked?: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label?: string;
}

export let checked = false;
export let disabled = false;
export let indeterminate = false;
export let label: string | undefined = undefined;
```

**Events:**
- `change` - Fired when checkbox state changes

**Example:**
```svelte
<Checkbox bind:checked={agree} label="I agree to terms" />

<Checkbox checked={options.all} indeterminate={options.some}>
  Select All
</Checkbox>
```

---

### RadioGroup

Radio button group.

**Location:** `src/components/forms/RadioGroup.svelte`

**Props:**
```typescript
interface RadioGroupProps {
  options: Array<{ label: string; value: string; disabled?: boolean }>;
  value?: string;
  disabled?: boolean;
  direction?: 'horizontal' | 'vertical';
}

export let options: RadioGroupProps['options'];
export let value: string | undefined = undefined;
export let disabled = false;
export let direction: RadioGroupProps['direction'] = 'vertical';
```

**Example:**
```svelte
<RadioGroup
  options={[
    { label: 'Easy', value: 'easy' },
    { label: 'Medium', value: 'medium' },
    { label: 'Hard', value: 'hard' }
  ]}
  bind:value={difficulty}
  direction="horizontal"
/>
```

---

## Utility Components (10)

### LoadingScreen

Full-screen loading indicator.

**Location:** `src/components/util/LoadingScreen.svelte`

**Props:**
```typescript
interface LoadingScreenProps {
  message?: string;
  showProgress?: boolean;
  progress?: number;
}

export let message = 'Loading...';
export let showProgress = false;
export let progress = 0;
```

**Example:**
```svelte
<LoadingScreen message="Loading game..." showProgress={true} progress={65} />
```

---

### ErrorBoundary

Catches and displays component errors.

**Location:** `src/components/util/ErrorBoundary.svelte`

**Props:**
```typescript
interface ErrorBoundaryProps {
  fallback?: import('svelte').ComponentType;
  onError?: (error: Error) => void;
}

export let fallback: ErrorBoundaryProps['fallback'] = undefined;
```

**Example:**
```svelte
<ErrorBoundary onError={(error) => console.error(error)}>
  <slot />
</ErrorBoundary>

<!-- With custom fallback -->
<ErrorBoundary fallback={CustomErrorComponent}>
  <slot />
</ErrorBoundary>
```

---

### FeatureFlag

Conditionally renders based on feature flags.

**Location:** `src/components/util/FeatureFlag.svelte`

**Props:**
```typescript
interface FeatureFlagProps {
  name: string;
  enabled?: boolean;
  fallback?: import('svelte').ComponentType;
}

export let name: string;
export let enabled = false;
export let fallback: FeatureFlagProps['fallback'] = undefined;
```

**Example:**
```svelte
<FeatureFlag name="new-ui" enabled={features.newUI}>
  <NewUIComponent />
</FeatureFlag>

<FeatureFlag name="beta-feature" enabled={false}>
  <BetaComponent />
  <span slot="fallback">Feature coming soon!</span>
</FeatureFlag>
```

**Slots:**
- `default` - Feature content
- `fallback` - Content when feature disabled

---

### Portal

Renders content in a different DOM location.

**Location:** `src/components/util/Portal.svelte`

**Props:**
```typescript
interface PortalProps {
  target?: string; // CSS selector or 'body'
}

export let target: PortalProps['target'] = 'body';
```

**Example:**
```svelte
<!-- Portal to body -->
<Portal target="body">
  <Modal bind:open={showModal} />
</Portal>

<!-- Portal to custom element -->
<Portal target="#sidebar">
  <Menu items={menuItems} />
</Portal>
```

---

### FocusTrap

Traps focus within a component.

**Location:** `src/components/util/FocusTrap.svelte`

**Props:**
```typescript
interface FocusTrapProps {
  active?: boolean;
  initialFocus?: string;
}

export let active = true;
export let initialFocus: string | undefined = undefined;
```

**Example:**
```svelte
<FocusTrap active={isModalOpen}>
  <div>
    <button>Button 1</button>
    <button>Button 2</button>
    <button>Button 3</button>
  </div>
</FocusTrap>
```

---

### AccessibilityAnnouncer

Announces messages to screen readers.

**Location:** `src/components/util/AccessibilityAnnouncer.svelte`

**Props:**
```typescript
interface AccessibilityAnnouncerProps {
  message?: string;
  politeness?: 'polite' | 'assertive';
  clearDelay?: number;
}

export let message = '';
export let politeness: AccessibilityAnnouncerProps['politeness'] = 'polite';
export let clearDelay = 3000;
```

**Example:**
```svelte
<AccessibilityAnnouncer
  message="Game won! Congratulations!"
  politeness="assertive"
/>
```

---

### PerformanceMonitor

Displays performance metrics in development.

**Location:** `src/components/util/PerformanceMonitor.svelte`

**Props:**
```typescript
interface PerformanceMonitorProps {
  showInProduction?: boolean;
}

export let showInProduction = false;
```

**Example:**
```svelte
<PerformanceMonitor showInProduction={false} />
```

---

### DebugPanel

Development debug panel.

**Location:** `src/components/util/DebugPanel.svelte`

**Props:**
```typescript
interface DebugPanelProps {
  data?: any;
  collapsed?: boolean;
}

export let data: any = undefined;
export let collapsed = true;
```

**Example:**
```svelte
<DebugPanel {data} collapsed={false} />
```

---

### KeyboardShortcuts

Global keyboard shortcut handler.

**Location:** `src/components/util/KeyboardShortcuts.svelte`

**Props:**
```typescript
interface KeyboardShortcutsProps {
  shortcuts: Array<{
    key: string;
    handler: () => void;
    description?: string;
  }>;
}

export let shortcuts: KeyboardShortcutsProps['shortcuts'];
```

**Example:**
```svelte
<KeyboardShortcuts
  shortcuts={[
    { key: 'ctrl+n', handler: () => newGame(), description: 'New Game' },
    { key: 'ctrl+s', handler: () => saveGame(), description: 'Save Game' },
    { key: 'escape', handler: () => closeModal(), description: 'Close Modal' }
  ]}
/>
```

---

### LazyLoad

Lazy-loads content when it enters viewport.

**Location:** `src/components/util/LazyLoad.svelte`

**Props:**
```typescript
interface LazyLoadProps {
  src: string;
  placeholder?: string;
  threshold?: number;
}

export let src: string;
export let placeholder = '';
export let threshold = 0;
```

**Example:**
```svelte
<LazyLoad src="/image.jpg" placeholder="/placeholder.jpg" />

<!-- For components -->
<LazyLoad>
  <HeavyComponent />
</LazyLoad>
```

---

## Component Guidelines

### Props Naming

- Use camelCase for prop names
- Prefix boolean props with common prefixes (e.g., `show`, `has`, `is`)
- Use descriptive, action-oriented names

```typescript
// Good
export let isVisible = false;
export let showIcon = true;
export let disabled = false;

// Avoid
export let visible = false;
export let icon = false;
export let disable = false;
```

### Event Naming

- Use kebab-case for event names
- Use action-oriented names

```typescript
// Component
function handleClick() {
  dispatch('button-click', { id });
}

// Usage
<Button on:button-click={handleButtonClick} />
```

### Slot Naming

- Use descriptive slot names
- Common slots: `header`, `footer`, `icon`, `default`

```svelte
<Card>
  <h3 slot="header">Title</h3>
  <p>Content</p>
  <Button slot="footer">Action</Button>
</Card>
```

### Styling

- Use Svelte's `<style>` tag
- Use CSS custom properties for theming
- Scope styles to component

```svelte
<style>
  .button {
    padding: var(--spacing-md, 1rem);
    background: var(--primary-color, blue);
    border-radius: var(--radius, 4px);
  }
</style>
```

### Accessibility

- Use semantic HTML elements
- Provide proper ARIA attributes
- Ensure keyboard navigation

```svelte
<button
  class="button"
  aria-label={ariaLabel}
  aria-expanded={isExpanded}
  role="button"
  tabindex="0"
  on:keydown={handleKeydown}
>
  <slot />
</button>
```

### Testing

Each component should have:

1. **Unit tests** - Test props, events, rendering
2. **Component tests** - Test user interactions
3. **Accessibility tests** - Test with screen readers

```typescript
describe('Button Component', () => {
  it('should render with correct props', () => {
    render(Button, {
      props: { variant: 'primary', disabled: true }
    });
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('should emit click event', async () => {
    const user = userEvent.setup();
    const { getByRole } = render(Button, { props: {} });

    await user.click(getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });
});
```

---

## Component Index

| Component | Location | Type | Description |
|-----------|----------|------|-------------|
| Header | `layout/Header.svelte` | Layout | Top navigation |
| Navigation | `layout/Navigation.svelte` | Layout | Bottom nav |
| MainContent | `layout/MainContent.svelte` | Layout | Content wrapper |
| Sidebar | `layout/Sidebar.svelte` | Layout | Side panel |
| Footer | `layout/Footer.svelte` | Layout | Page footer |
| GameBoard | `game/GameBoard.svelte` | Game | Main board |
| Grid | `game/Grid.svelte` | Game | Grid renderer |
| Tile | `game/Tile.svelte` | Game | Tile component |
| TileGroup | `game/TileGroup.svelte` | Game | Tile grouping |
| ScoreDisplay | `game/ScoreDisplay.svelte` | Game | Score display |
| MoveCounter | `game/MoveCounter.svelte` | Game | Move count |
| Timer | `game/Timer.svelte` | Game | Game timer |
| GameControls | `game/GameControls.svelte` | Game | Control buttons |
| Button | `ui/Button.svelte` | UI | Interactive button |
| Icon | `ui/Icon.svelte` | UI | SVG icon |
| Modal | `ui/Modal.svelte` | UI | Modal dialog |
| Dialog | `ui/Dialog.svelte` | UI | Simple dialog |
| Menu | `ui/Menu.svelte` | UI | Dropdown menu |
| MenuItem | `ui/MenuItem.svelte` | UI | Menu item |
| Dropdown | `ui/Dropdown.svelte` | UI | Select dropdown |
| Tooltip | `ui/Tooltip.svelte` | UI | Hover tooltip |
| Toast | `ui/Toast.svelte` | UI | Notification |
| ProgressBar | `ui/ProgressBar.svelte` | UI | Progress indicator |
| Spinner | `ui/Spinner.svelte` | UI | Loading spinner |
| Avatar | `ui/Avatar.svelte` | UI | User avatar |
| Badge | `ui/Badge.svelte` | UI | Status badge |
| Card | `ui/Card.svelte` | UI | Card container |
| Container | `ui/Container.svelte` | UI | Layout container |
| Input | `forms/Input.svelte` | Forms | Text input |
| TextField | `forms/TextField.svelte` | Forms | Text area |
| Select | `forms/Select.svelte` | Forms | Select input |
| Checkbox | `forms/Checkbox.svelte` | Forms | Checkbox input |
| RadioGroup | `forms/RadioGroup.svelte` | Forms | Radio group |
| LoadingScreen | `util/LoadingScreen.svelte` | Utility | Full-screen loader |
| ErrorBoundary | `util/ErrorBoundary.svelte` | Utility | Error handler |
| FeatureFlag | `util/FeatureFlag.svelte` | Utility | Feature toggles |
| Portal | `util/Portal.svelte` | Utility | DOM portal |
| FocusTrap | `util/FocusTrap.svelte` | Utility | Focus trap |
| AccessibilityAnnouncer | `util/AccessibilityAnnouncer.svelte` | Utility | Screen reader |
| PerformanceMonitor | `util/PerformanceMonitor.svelte` | Utility | Perf metrics |
| DebugPanel | `util/DebugPanel.svelte` | Utility | Debug UI |
| KeyboardShortcuts | `util/KeyboardShortcuts.svelte` | Utility | Shortcut handler |
| LazyLoad | `util/LazyLoad.svelte` | Utility | Lazy loading |

**Total: 43 components**

---

**Last Updated:** 2025-10-31
**Version:** 1.0
