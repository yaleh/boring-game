# Testing Quick Start Guide

## Running Tests

### Unit & Component Tests

```bash
# Run all tests once
npm test

# Run in watch mode (auto-rerun on changes)
npm run test:watch

# Run with coverage
npm run test:coverage

# Run only component tests
npm run test:component

# Update snapshots
npm run test:snapshot

# Run with Vitest UI
npm run test:ui
```

### E2E Tests

```bash
# Run E2E tests
npm run test:e2e

# Run with browser visible
npm run test:e2e:headed

# Debug mode (slows down execution, shows helpful logs)
npm run test:e2e:debug

# Interactive UI mode
npm run test:e2e:ui

# Show test report
npm run test:e2e:report
```

## Writing Tests

### Unit Test Example

```typescript
import { describe, it, expect } from 'vitest';
import { YourModule } from '@/engine/core/YourModule';

describe('YourModule', () => {
  it('should do something', () => {
    // Arrange
    const module = new YourModule();

    // Act
    const result = module.doSomething();

    // Assert
    expect(result).toBe('expected');
  });
});
```

### Component Test Example

```typescript
import { describe, it, expect, vi } from 'vitest';
import { renderComponent } from '@test/utils';
import { Fixtures } from '@test/fixtures';
import YourComponent from './YourComponent.svelte';

// Mock dependencies
vi.mock('@engine/stores/gameStore', () => ({
  gameStore: { subscribe: vi.fn() }
}));

describe('YourComponent', () => {
  it('should render properly', () => {
    // Arrange
    const gameState = Fixtures.TestScenarios.ACTIVE_GAME;

    // Act
    const { getByTestId } = renderComponent(YourComponent, {
      props: { gameState }
    });

    // Assert
    expect(getByTestId('component-root')).toBeTruthy();
  });

  it('should handle user interactions', async () => {
    // Arrange
    const { getByTestId, user } = renderComponent(YourComponent);

    // Act
    await user.click(getByTestId('action-button'));

    // Assert
    expect(getByTestId('result')).toHaveTextContent('Expected');
  });
});
```

### E2E Test Example

```typescript
import { test, expect } from '@playwright/test';

test.describe('Feature Name', () => {
  test('should complete user flow', async ({ page }) => {
    // Navigate
    await page.goto('/');

    // Interact
    await page.click('[data-testid="new-game-button"]');
    await page.keyboard.press('ArrowUp');

    // Assert
    await expect(page.locator('[data-testid="score"]')).toContainText('0');
  });
});
```

## Using Test Utilities

### Fixtures

```typescript
import { Fixtures } from '@test/fixtures';

// Create a game state
const gameState = Fixtures.createGameState({
  moves: 10,
  grid: Fixtures.createGridWithValues([
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [512, 1024, 2048, 4096],
    [8192, 16384, 32768, 65536]
  ])
});

// Use pre-configured scenarios
const wonGame = Fixtures.TestScenarios.WON_GAME;
const pausedGame = Fixtures.TestScenarios.PAUSED_GAME;
```

### Mocks

```typescript
import { createMockGameEngine, createMockPersistenceManager } from '@test/mocks';

// Create a mock engine
const mockEngine = createMockGameEngine();
mockEngine.makeMove.mockReturnValue(true);

// Use in tests
const persistence = createMockPersistenceManager();
await persistence.saveGame('test', gameData);
expect(persistence.saveGame).toHaveBeenCalledWith('test', gameData);
```

### Store Mocking

```typescript
import { mockStore } from '@test/utils';

// Create a writable store mock
const gameStore = mockStore(Fixtures.TestScenarios.EMPTY_GAME);

// Use in components
renderComponent(GameComponent, {
  props: { gameStore }
});
```

## Test Structure

### Unit Test File

```
src/engine/tests/
├── GameEngine.spec.ts
├── MoveValidator.spec.ts
└── Board.spec.ts
```

### Component Test File

```
src/components/tests/
├── GameBoard.spec.ts
├── ScoreDisplay.spec.ts
└── GameControls.spec.ts
```

### E2E Test File

```
e2e/
├── game-flow.spec.ts
├── performance.spec.ts
└── game-settings.spec.ts
```

## Mocking Strategies

### Module Mocking

```typescript
// Mock an entire module
vi.mock('@engine/core/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation(() => ({
    makeMove: vi.fn().mockReturnValue(true)
  }))
}));
```

### API Mocking

```typescript
// Mock fetch
global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: () => Promise.resolve({ data: 'test' })
});
```

### Browser API Mocking

```typescript
import { mockWebApis, mockResizeObserver } from '@test/utils';

// Setup at test start
beforeEach(() => {
  mockWebApis();
  mockResizeObserver();
});
```

## Best Practices

### 1. Test Structure (AAA Pattern)

```typescript
describe('Feature', () => {
  it('should do something', () => {
    // Arrange
    setupTestData();

    // Act
    const result = performAction();

    // Assert
    expect(result).toBeExpected();
  });
});
```

### 2. Test Naming

```typescript
// Good
it('should save game to localStorage when size is small', () => {});

// Bad
it('should work', () => {});
```

### 3. Avoid Interdependent Tests

```typescript
// Good - each test is independent
it('should save game', () => {
  const game = createGame();
  const result = saveGame(game);
  expect(result.success).toBe(true);
});

it('should load game', () => {
  const result = loadGame('saved-id');
  expect(result).toBeDefined();
});

// Bad - tests depend on each other
it('should save game', () => {
  // ...
});

it('should load saved game', () => {
  // This depends on the previous test running
});
```

### 4. Use Test Data Builders

```typescript
// Good
const game = Fixtures.createGameState({
  moves: 100,
  grid: Fixtures.createWinGrid()
});

// Instead of
const game = {
  grid: [[{ id: 1, value: 2, x: 0, y: 0 }, ...]],
  isWon: true,
  moves: 100,
  // ...
};
```

### 5. Keep Tests Fast

```typescript
// Good - mock slow operations
it('should validate move quickly', async () => {
  const validator = createMockMoveValidator();
  const result = await validator.validateMove(move);
  expect(result).toBe(true);
});

// Bad - use real slow operations
it('should validate move', async () => {
  const validator = new RealMoveValidator(); // Slow!
  const result = await validator.validateMove(move);
  expect(result).toBe(true);
});
```

## Coverage

### Checking Coverage

```bash
# Generate coverage report
npm run test:coverage

# View HTML report
open coverage/index.html
```

### Coverage Thresholds

- **Lines**: 80%
- **Functions**: 80%
- **Branches**: 80%
- **Statements**: 80%

### Coverage Exclusions

```typescript
// Files excluded from coverage
// - Test files (*.spec.ts, *.test.ts)
// - Type definitions (*.d.ts)
// - Build files (dist/, node_modules/)
// - Test utilities (src/test/**/*)
```

## Debugging Tests

### Vitest Debugging

```bash
# Run specific test file
npm test -- Board.spec.ts

# Run specific test
npm test -- --reporter=verbose "should validate move"

# Debug mode
npm test -- --inspect-brk
```

### Playwright Debugging

```bash
# Debug mode (opens browser)
npm run test:e2e:debug

# UI mode
npm run test:e2e:ui

# Trace viewer
npx playwright show-trace trace.zip
```

### Test Report

```bash
# View Playwright report
npm run test:e2e:report
# Opens HTML report with screenshots, videos, traces
```

## Common Patterns

### Testing Async Code

```typescript
import { waitFor } from '@test/utils';

it('should update after async operation', async () => {
  // Act
  performAsyncOperation();

  // Assert with waitFor
  await waitFor(() => {
    const element = document.querySelector('[data-testid="updated"]');
    return element !== null;
  });
});
```

### Testing Event Emissions

```typescript
it('should emit event on click', async () => {
  const { component, emit } = renderComponent(Component);

  await user.click(component);

  expect(emit).toHaveBeenCalledWith('customEvent', {
    data: 'test'
  });
});
```

### Testing Store Updates

```typescript
it('should update store on action', async () => {
  const store = mockStore(initialValue);
  const { user } = renderComponent(Component, {
    props: { store }
  });

  await user.click('[data-testid="update-button"]');

  // Check store was updated
  expect(store.update).toHaveBeenCalled();
});
```

## CI/CD Integration

Tests run automatically on:

- **Pull Requests**: All tests + coverage + quality checks
- **Push to Main/Develop**: Full pipeline

### Pipeline Jobs

1. **Test Job**: Unit + Component tests + Coverage
2. **E2E Job**: Playwright tests across browsers
3. **Quality Job**: ESLint + TypeCheck + Prettier
4. **Lighthouse Job**: Performance budgets
5. **Build Job**: Build verification

### Artifacts

After CI runs, you can download:

- **Coverage Report**: HTML + LCOV
- **Playwright Report**: HTML with screenshots/videos
- **Lighthouse Report**: Performance metrics
- **Build Artifacts**: Production build

## Troubleshooting

### Tests Timing Out

```typescript
// Increase timeout for slow tests
it('should do something slow', async () => {
  // Test code
}, 30000); // 30 second timeout
```

### Flaky Tests

```typescript
// Use waitFor for async operations
await waitFor(() => {
  expect(element).toBeVisible();
});

// Mock time-dependent code
vi.useFakeTimers();
```

### Memory Issues

```typescript
// Cleanup after tests
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library Svelte](https://testing-library.com/docs/svelte-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)

## Tips

1. **Use data-testid for E2E tests** - Don't rely on CSS classes
2. **Keep tests isolated** - Each test should pass independently
3. **Test behavior, not implementation** - Focus on what, not how
4. **Use meaningful assertions** - `toBeVisible()` is better than `toBeTruthy()`
5. **Mock external dependencies** - APIs, random values, time, etc.
6. **Keep fixtures simple** - Only include what's needed
7. **Run tests locally before pushing** - Use `npm test && npm run test:e2e`
