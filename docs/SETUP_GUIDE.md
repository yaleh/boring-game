# Setup & Development Guide

**Quick Start:** Get up and running in under 30 minutes!

## Prerequisites

### Required Software

1. **Node.js 18+**
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify: `node --version` (should be 18.x or higher)

2. **npm 9+**
   - Comes with Node.js
   - Verify: `npm --version` (should be 9.x or higher)

3. **Git**
   - Download from [git-scm.com](https://git-scm.com/)
   - Verify: `git --version`

### Recommended Tools

- **VS Code** with extensions:
  - Svelte for VS Code
  - TypeScript and JavaScript Language Features
  - ESLint
  - Prettier
  - Vitest Explorer

## Quick Start (5 minutes)

### 1. Clone Repository

```bash
git clone <repository-url>
cd boring-game
```

### 2. Install Dependencies

```bash
npm install
```

This installs all project dependencies (~300MB, takes 1-2 minutes).

### 3. Start Development Server

```bash
npm run dev
```

Server starts at `http://localhost:5173` (takes ~5 seconds).

### 4. Run Tests

```bash
# In a new terminal
npm test
```

Tests run and should pass (takes ~10 seconds).

**🎉 You're ready to develop!**

## Development Workflow

### Daily Development

```bash
# 1. Start dev server
npm run dev

# 2. Run tests in watch mode (optional)
npm run test:watch

# 3. Start coding!
# Changes auto-reload via HMR in <50ms
```

### Code Quality Checks

```bash
# Check code style
npm run lint

# Fix auto-fixable issues
npm run lint:fix

# Check TypeScript
npm run type-check

# Format code
npm run format
```

### Pre-commit Hooks

Pre-commit hooks automatically run:
- ESLint (auto-fix)
- TypeScript check
- Prettier formatting
- Unit tests

No manual steps needed!

## Project Structure

```
boring-game/
├── src/
│   ├── components/          # 43 reusable UI components
│   │   ├── ui/              # Design system components
│   │   │   ├── Button/
│   │   │   ├── Modal/
│   │   │   └── ...
│   │   ├── game/            # Game-specific components
│   │   │   ├── GameBoard/
│   │   │   ├── Tile/
│   │   │   └── ...
│   │   └── layout/          # Layout components
│   ├── engine/              # Core game engine
│   │   ├── core/            # GameEngine, EventEmitter
│   │   ├── systems/         # Board, MoveValidator, History
│   │   └── types/           # TypeScript interfaces
│   ├── stores/              # Svelte stores for state
│   ├── persistence/         # Data persistence layer
│   ├── animation/           # Animation system
│   ├── routes/              # Page components
│   └── test/                # Test utilities
├── docs/                    # Documentation
│   ├── adr/                 # Architecture Decision Records
│   ├── api/                 # API documentation
│   └── ...
├── e2e/                     # End-to-end tests
├── scripts/                 # Build and utility scripts
├── package.json
├── vite.config.ts
├── tsconfig.json
└── ...
```

### Key Directories

| Directory | Purpose | Contains |
|-----------|---------|----------|
| `src/engine` | Game logic | Core engine, systems, types |
| `src/components` | UI components | 43 reusable components |
| `src/stores` | State management | Svelte stores |
| `src/persistence` | Data layer | Persistence strategies |
| `docs/adr` | Architecture | All ADRs with rationale |
| `tests` | Test suites | Unit, integration, e2e tests |

## Common Tasks

### Adding a New Component

1. **Create component file**

```bash
mkdir -p src/components/ui/NewComponent
```

2. **Create Svelte component**

```typescript
<!-- src/components/ui/NewComponent/NewComponent.svelte -->
<script lang="ts">
  export let title: string;
  export let size: 'small' | 'medium' | 'large' = 'medium';
</script>

<div class="new-component" data-size={size}>
  <h3>{title}</h3>
</div>

<style>
  .new-component {
    padding: 1rem;
  }
</style>
```

3. **Export from index**

```typescript
// src/components/ui/NewComponent/index.ts
export { default } from './NewComponent.svelte';
```

4. **Export from ui package**

```typescript
// src/components/ui/index.ts
export { default as NewComponent } from './NewComponent';
```

5. **Write tests**

```typescript
// src/components/ui/NewComponent/NewComponent.spec.ts
import { render, screen } from '@testing-library/svelte';
import NewComponent from './NewComponent.svelte';

describe('NewComponent', () => {
  it('should render title', () => {
    render(NewComponent, { props: { title: 'Test' } });
    expect(screen.getByText('Test')).toBeInTheDocument();
  });
});
```

### Adding a New Store

1. **Create store file**

```typescript
// src/stores/myStore.ts
import { writable } from 'svelte/store';

export interface MyStoreData {
  value: number;
  status: 'idle' | 'loading' | 'error';
}

export const myStore = writable<MyStoreData>({
  value: 0,
  status: 'idle'
});

// Helper functions
export function updateValue(newValue: number) {
  myStore.update((state) => ({ ...state, value: newValue }));
}
```

2. **Export from stores index**

```typescript
// src/stores/index.ts
export * from './myStore';
```

### Adding Engine Logic

1. **Create system file**

```typescript
// src/engine/systems/MySystem.ts
import type { GameState } from '../types';

export class MySystem {
  process(state: GameState): GameState {
    // Implementation
    return state;
  }
}
```

2. **Export from systems index**

```typescript
// src/engine/systems/index.ts
export * from './MySystem';
```

### Running Specific Tests

```bash
# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run specific test file
npm test GameEngine.spec.ts

# Run component tests
npm run test:component

# Run with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

### Building for Production

```bash
# Build
npm run build

# Preview production build
npm run preview

# Analyze bundle
npm run analyze
```

### Running Performance Checks

```bash
# Run performance tests
npm run test:performance

# Run Lighthouse CI
npm run lighthouse

# Full performance check
npm run performance:check
```

## Development Best Practices

### 1. Code Style

- **Auto-formatting:** Prettier runs on save
- **Linting:** ESLint checks code quality
- **TypeScript:** Strict mode enabled

### 2. Component Development

```svelte
<script lang="ts">
  // 1. Type your props
  export let title: string;
  export let disabled = false;

  // 2. Use reactive statements
  $: isActive = !disabled;

  // 3. Name handlers with "handle" prefix
  function handleClick() {
    // Handle click
  }
</script>

<!-- 4. Use semantic HTML -->
<button
  class="my-component"
  class:disabled
  on:click={handleClick}
  disabled={disabled}
>
  {title}
</button>

<style>
  .my-component {
    padding: 1rem;
  }

  .disabled {
    opacity: 0.5;
  }
</style>
```

### 3. State Management

```typescript
import { derived } from 'svelte/store';
import { gameStore } from './gameStore';

// Derived store
export const canUndo = derived(
  gameStore,
  ($game) => $game.moveHistory.length > 0
);

// Update function
export function undoMove() {
  gameStore.update((state) => {
    // Immutable update
    return {
      ...state,
      moves: state.moves - 1
    };
  });
}
```

### 4. Error Handling

```typescript
try {
  const result = await riskyOperation();
  return { success: true, data: result };
} catch (error) {
  if (error instanceof GameError) {
    console.error(`Game error: ${error.message}`);
    return { success: false, error: error.code };
  }
  throw error;
}
```

### 5. Testing

```typescript
import { describe, it, expect } from 'vitest';

describe('MyFeature', () => {
  it('should do something', () => {
    // Arrange
    const input = createInput();

    // Act
    const result = myFunction(input);

    // Assert
    expect(result).toBe(expected);
  });
});
```

## Troubleshooting

### Common Issues

#### 1. Dev Server Won't Start

```bash
# Check if port is in use
lsof -i :5173

# Kill process if needed
kill -9 <PID>

# Try different port
npm run dev -- --port 3000
```

#### 2. TypeScript Errors

```bash
# Clear TypeScript cache
rm -rf node_modules/.cache

# Restart TypeScript server in VS Code
Ctrl/Cmd + Shift + P -> "TypeScript: Restart TS Server"
```

#### 3. Tests Failing

```bash
# Update snapshots
npm run test:update

# Clear vitest cache
rm -rf node_modules/.cache/vitest

# Run with verbose output
npm test -- --reporter=verbose
```

#### 4. ESLint Errors

```bash
# Auto-fix issues
npm run lint:fix

# Check specific file
npx eslint src/file.ts
```

### Getting Help

1. **Check Documentation:**
   - [API Reference](./API_REFERENCE.md)
   - [Component Library](./COMPONENT_LIBRARY.md)
   - [Architecture Overview](./ARCHITECTURE_OVERVIEW.md)

2. **Search ADRs:**
   - [All ADRs](./adr/)
   - Search by keyword in decision rationale

3. **Review Code:**
   - Example implementations in `/src/engine`
   - Test files in `/src/**/*spec.ts`

4. **Ask Questions:**
   - Code comments explain complex logic
   - Documentation links provide context

## Next Steps

Now that you're set up:

1. **Read the [Architecture Overview](./ARCHITECTURE_OVERVIEW.md)** to understand the system design
2. **Review the [Developer Handbook](./DEVELOPER_HANDBOOK.md)** for best practices
3. **Check the [Component Library](./COMPONENT_LIBRARY.md)** to see available components
4. **Explore the [API Reference](./API_REFERENCE.md)** for detailed API documentation

## Summary

- ✅ Install Node.js 18+
- ✅ Clone repository
- ✅ Run `npm install`
- ✅ Run `npm run dev`
- ✅ Start coding!

**Questions?** Check the [Troubleshooting Guide](./TROUBLESHOOTING.md) or review the documentation.

---

**Last Updated:** 2025-10-31
**Version:** 1.0
