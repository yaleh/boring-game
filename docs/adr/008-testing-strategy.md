# ADR-008: Testing Strategy - Comprehensive Test Suite

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a comprehensive testing strategy for our puzzle game that:
- Covers unit, integration, and E2E testing
- Achieves 80%+ code coverage
- Supports component testing
- Provides performance testing
- Enables visual regression testing
- Integrates with CI/CD
- Supports TDD workflow
- Tests accessibility

## Decision

We will implement a **layered testing approach** using:

```
┌─────────────────────────────────────┐
│           Test Pyramid              │
├─────────────────────────────────────┤
│  E2E Tests (5%)                     │
│  - Critical user flows              │
│  - Playwright                       │
│  - ~10 tests                        │
├─────────────────────────────────────┤
│  Integration Tests (25%)            │
│  - Module interactions              │
│  - Vitest + Testing Library         │
│  - ~65 tests                        │
├─────────────────────────────────────┤
│  Unit Tests (70%)                   │
│  - Pure functions                   │
│  - Business logic                   │
│  - Vitest                           │
│  - ~180 tests                       │
└─────────────────────────────────────┘
```

### Testing Tools Stack
- **Unit/Integration:** Vitest 2.0
- **Components:** Testing Library (Svelte)
- **E2E:** Playwright 1.56
- **Coverage:** Vitest Coverage V8
- **Performance:** Lighthouse CI

## Rationale

### Testing Pyramid Approach

1. **Unit Tests (70%)** (Score: 5/5)
   - Fast execution
   - Easy to debug
   - High coverage
   - Pure functions

2. **Integration Tests (25%)** (Score: 5/5)
   - Test module interactions
   - Catch integration bugs
   - Reasonable speed
   - Good coverage

3. **E2E Tests (5%)** (Score: 5/5)
   - Critical paths only
   - Slow but valuable
   - Real user scenarios
   - Catch end-to-end bugs

### Tool Selection Rationale

#### Vitest (Unit/Integration)
**Why Vitest?**
- Jest-compatible API
- Native ES modules
- Fast execution
- Great TypeScript support
- Vite integration

**Configuration:**
```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      threshold: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80
        }
      }
    }
  }
});
```

#### Testing Library (Components)
**Why Testing Library?**
- Framework-agnostic
- Accessibility-focused
- Tests real user behavior
- Minimal implementation details

**Example:**
```typescript
import { render, screen } from '@testing-library/svelte';
import GameBoard from './GameBoard.svelte';

test('should render grid correctly', () => {
  const grid = createMockGrid();
  render(GameBoard, { props: { grid } });

  expect(screen.getByRole('grid')).toBeInTheDocument();
});

test('should handle tile click', async () => {
  const user = userEvent.setup();
  render(GameBoard, { props: { grid: createMockGrid() } });

  await user.click(screen.getByText('2'));
  // Assert state change
});
```

#### Playwright (E2E)
**Why Playwright?**
- Cross-browser support
- Reliable selectors
- Parallel execution
- Great debugging

**Example:**
```typescript
test('complete game flow', async ({ page }) => {
  await page.goto('/game');

  // Start new game
  await page.click('[data-testid="new-game"]');

  // Make moves
  await page.dragAndDrop('[data-tile="2"]', '[data-position="0-1"]');

  // Verify win condition
  await expect(page.locator('[data-testid="win-message"]')).toBeVisible();
});
```

### Test Coverage Targets

| Module | Coverage Target | Test Type |
|--------|----------------|-----------|
| Game Engine | 90% | Unit + Integration |
| Move Validator | 95% | Unit |
| Persistence | 85% | Unit + Integration |
| Animation | 80% | Integration |
| Components | 80% | Component + E2E |
| Utils | 95% | Unit |
| **Overall** | **80%** | **All** |

## Alternatives Considered

#### Jest Only (Score: 3/5)
**Pros:**
- Mature ecosystem
- Widely used
- Good documentation

**Cons:**
- Slower than Vitest
- Needs additional config
- No Vite integration

**Verdict:** Good but Vitest is better integrated

#### Cypress (Score: 4/5)
**Pros:**
- Great DX
- Time travel
- Good docs

**Cons:**
- Slower than Playwright
- Less reliable
- Single browser (without paid plan)

**Verdict:** Good but Playwright is better

#### Mocha/Chai (Score: 3/5)
**Pros:**
- Flexible
- Simple

**Cons:**
- Needs setup
- Less features than Jest/Vitest

**Verdict:** Too basic for our needs

### Test Types

#### 1. Unit Tests
**Purpose:** Test individual functions in isolation

**Example:**
```typescript
// utils/grid.spec.ts
import { describe, it, expect } from 'vitest';
import { createGrid, validateGrid } from './grid';

describe('createGrid', () => {
  it('should create grid with specified dimensions', () => {
    const grid = createGrid(4, 4);
    expect(grid).toHaveLength(4);
    expect(grid[0]).toHaveLength(4);
  });
});

describe('validateGrid', () => {
  it('should return true for valid grid', () => {
    const grid = createGrid(4, 4);
    expect(validateGrid(grid)).toBe(true);
  });

  it('should return false for invalid grid', () => {
    const invalid = [[], []];
    expect(validateGrid(invalid)).toBe(false);
  });
});
```

#### 2. Component Tests
**Purpose:** Test Svelte components

**Example:**
```typescript
// components/GameBoard.spec.ts
import { render, screen } from '@testing-library/svelte';
import { vi } from 'vitest';
import GameBoard from './GameBoard.svelte';

test('should render all tiles', () => {
  const grid = createMockGrid();
  render(GameBoard, { props: { grid } });

  const tiles = screen.getAllByRole('button');
  expect(tiles).toHaveLength(grid.length * grid[0].length);
});

test('should emit move event', async () => {
  const user = userEvent.setup();
  const onMove = vi.fn();

  render(GameBoard, {
    props: { grid: createMockGrid(), onMove }
  });

  await user.click(screen.getByText('2'));

  expect(onMove).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'slide'
    })
  );
});
```

#### 3. Integration Tests
**Purpose:** Test module interactions

**Example:**
```typescript
// engine/integration.spec.ts
import { GameEngine } from '@engine/core/GameEngine';

test('should complete game flow', () => {
  const engine = createTestEngine();

  // Make series of moves
  engine.makeMove({ from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' });
  engine.makeMove({ from: { row: 0, col: 1 }, to: { row: 1, col: 1 }, type: 'slide' });

  // Verify state
  expect(engine.getState().moves).toBe(2);
  expect(engine.getState().status).toBe('playing');

  // Undo move
  engine.undo();
  expect(engine.getState().moves).toBe(1);
});
```

#### 4. E2E Tests
**Purpose:** Test critical user paths

**Example:**
```typescript
// e2e/game-flow.spec.ts
import { test, expect } from '@playwright/test';

test('new player completes first game', async ({ page }) => {
  await page.goto('/');

  // Start new game
  await page.click('text=New Game');

  // Complete tutorial
  await page.click('text=Skip Tutorial');

  // Play game
  for (let i = 0; i < 10; i++) {
    await page.dragAndDrop(`[data-tile="${i}"]`, `[data-position="${i}-1"]`);
  }

  // Verify win
  await expect(page.locator('text=You Win!')).toBeVisible();
  await expect(page.locator('[data-testid="score"]')).toHaveText(/^\d+$/);
});

test('save and load game', async ({ page }) => {
  await page.goto('/game');

  // Make moves
  await page.dragAndDrop('[data-tile="2"]', '[data-position="0-1"]');

  // Save game
  await page.click('text=Save');
  await expect(page.locator('text=Saved')).toBeVisible();

  // Refresh page
  await page.reload();

  // Verify game loaded
  await expect(page.locator('[data-testid="moves"]')).toHaveText('1');
});
```

### Test Fixtures & Utilities

#### Fixtures
```typescript
// test/fixtures.ts
export const createMockGrid = (rows = 4, cols = 4): Grid => {
  return Array(rows).fill(null).map((_, row) =>
    Array(cols).fill(null).map((__, col) => ({
      id: row * cols + col,
      value: Math.floor(Math.random() * 10)
    }))
  );
};

export const createMockGameState = (): GameState => ({
  grid: createMockGrid(),
  isWon: false,
  moves: 0,
  status: 'playing',
  timestamp: Date.now()
});
```

#### Test Utils
```typescript
// test/utils.ts
import { render, RenderOptions } from '@testing-library/svelte';

export function renderComponent<T>(
  Component: any,
  options: RenderOptions & { props?: T } = {}
) {
  return render(Component, options);
}

export function mockModule(modulePath: string) {
  return vi.mock(modulePath, () => ({
    // Mock implementation
  }));
}
```

### CI Integration

#### GitHub Actions
```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm test

      - name: Run E2E tests
        run: npm run test:e2e

      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Performance Testing

### Web Vitals
```typescript
// performance/web-vitals.spec.ts
import { measureFID, measureLCP, measureCLS } from 'web-vitals';

test('should have good First Input Delay', async () => {
  const fid = await measureFID();
  expect(fid).toBeLessThan(100);
});

test('should have good Largest Contentful Paint', async () => {
  const lcp = await measureLCP();
  expect(lcp).toBeLessThan(2500);
});
```

### Bundle Size
```typescript
// build/bundle-size.spec.ts
import { build } from 'vite';

test('should not exceed bundle size budget', async () => {
  const { output } = await build();

  const jsBundle = output.find((o) => o.type === 'chunk');
  const size = getGzipSize(jsBundle.code);

  expect(size).toBeLessThan(500 * 1024); // 500KB
});
```

## Testing Best Practices

### 1. Test Structure (AAA)
- **Arrange:** Setup test data
- **Act:** Execute the function
- **Assert:** Verify the results

### 2. Naming Conventions
```typescript
test('should [action] when [condition]', () => { /* ... */ });

// Good examples
test('should return true when grid is valid', () => { /* ... */ });
test('should emit move event when tile is clicked', () => { /* ... */ });
test('should save state to localStorage', () => { /* ... */ });
```

### 3. Test Isolation
- Each test is independent
- No shared state between tests
- Clean up after each test

### 4. Mock Dependencies
```typescript
vi.mock('@engine/core/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation(() => ({
    makeMove: vi.fn(),
    undo: vi.fn()
  }))
}));
```

## Status

**Accepted** - Implementation complete in Stage 3.4

## Review Date

End of Phase 2

## References

- [Testing Guide](../TESTING_GUIDE.md)
- [Test Configuration](../vitest.config.ts)
- [Playwright Config](../playwright.config.ts)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
