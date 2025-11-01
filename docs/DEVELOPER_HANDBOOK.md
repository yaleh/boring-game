# Developer Handbook

**Version:** 1.0
**Last Updated:** 2025-10-31

## Welcome!

This handbook contains best practices, conventions, and guidelines for developing the web puzzle game. It's designed to help you write maintainable, performant, and scalable code.

## Table of Contents

1. [Coding Standards](#coding-standards)
2. [Best Practices](#best-practices)
3. [Common Patterns](#common-patterns)
4. [Architecture Patterns](#architecture-patterns)
5. [Code Review Guidelines](#code-review-guidelines)
6. [Contributing Workflow](#contributing-workflow)
7. [Git Guidelines](#git-guidelines)
8. [Testing Guidelines](#testing-guidelines)

---

## Coding Standards

### TypeScript Standards

#### Strict Mode

TypeScript strict mode is enabled. Follow these rules:

```typescript
// ✅ GOOD: No implicit any
function processData(data: unknown): void {
  // Type guard
  if (typeof data === 'string') {
    console.log(data.toUpperCase());
  }
}

// ❌ BAD: Implicit any
function processData(data) {
  console.log(data.toUpperCase()); // Error!
}

// ✅ GOOD: Explicit return types
function calculateScore(moves: number): number {
  return 1000 - moves * 10;
}

// ❌ BAD: Implicit return type
function calculateScore(moves: number) {
  return 1000 - moves * 10;
}

// ✅ GOOD: Strict null checks
function getTile(grid: Grid, position: Position): Tile | null {
  return grid[position.row]?.[position.col] ?? null;
}

// ❌ BAD: Doesn't handle null
function getTile(grid: Grid, position: Position): Tile {
  return grid[position.row][position.col]; // Error if undefined!
}
```

#### Type Definitions

```typescript
// ✅ GOOD: Use interfaces for object shapes
interface GameState {
  grid: Grid;
  score: number;
  moves: number;
}

// ✅ GOOD: Use types for unions
type GameStatus = 'playing' | 'won' | 'lost';

// ✅ GOOD: Use branded types for IDs
type UserId = string & { readonly brand: unique symbol };
function createUserId(id: string): UserId {
  return id as UserId;
}
```

---

### Naming Conventions

#### Variables & Functions

```typescript
// ✅ GOOD: camelCase
const gameState = createGameState();
const validMoves = getValidMoves();
const userScore = calculateScore(25);

// ❌ BAD: PascalCase for variables
const GameState = createGameState();

// ✅ GOOD: Uppercase for constants
const MAX_MOVES = 100;
const API_ENDPOINT = '/api/game';

// ✅ GOOD: Private properties prefixed with _
class GameEngine {
  private _gameState: GameState;

  get gameState() {
    return this._gameState;
  }
}
```

#### Classes & Interfaces

```typescript
// ✅ GOOD: PascalCase for classes
class GameEngine {
  // ...
}

interface GameState {
  // ...
}

// ✅ GOOD: Suffix for interfaces
interface ComponentProps {
  // ...
}

// ✅ GOOD: Prefix with "I" for interfaces (optional)
interface IGameState {
  // ...
}
```

#### Files

```typescript
// ✅ GOOD: kebab-case for files
game-engine.ts
move-validator.ts
game-board.svelte

// ❌ BAD: camelCase for files
gameEngine.ts

// ✅ GOOD: Directory structure
src/
├── components/
│   └── game-board/
│       ├── GameBoard.svelte
│       ├── index.ts
│       └── GameBoard.spec.ts
```

#### CSS Classes

```css
/* ✅ GOOD: BEM methodology */
.game-board {
  /* Block */
}

.game-board__tile {
  /* Element */
}

.game-board__tile--active {
  /* Modifier */
}

/* ✅ GOOD: CSS custom properties */
.game-board {
  --primary-color: blue;
  --spacing-unit: 8px;
  padding: var(--spacing-unit);
}

/* ✅ GOOD: Component-scoped styles */
<style>
  .component-name {
    /* Styles apply only to this component */
  }
</style>
```

---

### Code Organization

#### Import Order

```typescript
// 1. External libraries (alphabetical)
import { writable } from 'svelte/store';
import type { GameState } from '@engine/types';

// 2. Internal modules (alphabetical)
import { GameEngine } from '@engine/core/GameEngine';
import { MoveValidator } from '@engine/systems/MoveValidator';

// 3. Relative imports
import Component from './Component.svelte';
import { helperFunction } from './utils';

// 4. Type-only imports
import type { ComponentProps } from './types';
```

#### File Structure

```typescript
// ✅ GOOD: Organize file content
/**
 * File description
 */

imports

// Constants
const CONSTANT = 'value';

// Types
interface TypeName {
  // ...
}

// Functions
function functionName(): void {
  // ...
}

// Classes
class ClassName {
  // ...
}

// Default export (if applicable)
export default ClassName;
```

#### Function Organization

```typescript
// ✅ GOOD: Group related functions
class GameEngine {
  // Constructor first
  constructor(config: GameEngineConfig) {
    // ...
  }

  // Public methods
  public makeMove(move: Move): ActionResult {
    // ...
  }

  // Private methods
  private validateMove(move: Move): boolean {
    // ...
  }

  // Getters
  get state(): GameState {
    return this._state;
  }
}
```

---

## Best Practices

### Error Handling

#### Use Typed Errors

```typescript
// ✅ GOOD: Custom error class
class GameError extends Error {
  constructor(
    public code: string,
    message: string,
    public cause?: Error
  ) {
    super(message);
    this.name = 'GameError';
  }
}

// ❌ BAD: Generic errors
function riskyOperation(): void {
  throw new Error('Something went wrong');
}

// ✅ GOOD: Handle specific errors
try {
  await saveGameState(state);
} catch (error) {
  if (error instanceof GameError) {
    console.error(`Game error (${error.code}):`, error.message);
    // Handle specific game error
  } else {
    console.error('Unexpected error:', error);
    // Handle unexpected error
  }
}
```

#### Use Result Types

```typescript
// ✅ GOOD: Result type for operations that can fail
function parseJSON<T>(input: string): Result<T, ParseError> {
  try {
    const data = JSON.parse(input);
    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'PARSE_ERROR',
        message: error.message
      }
    };
  }
}

// Usage
const result = parseJSON<GameState>(input);
if (result.success) {
  console.log(result.data);
} else {
  console.error(result.error.message);
}
```

---

### Async/Await

#### Error Handling

```typescript
// ✅ GOOD: Try-catch with async/await
async function loadGame(): Promise<GameState | null> {
  try {
    const state = await persistenceManager.loadGameState();
    return state;
  } catch (error) {
    console.error('Failed to load game:', error);
    return null;
  }
}

// ✅ GOOD: Parallel operations
async function loadGameData(): Promise<[GameState, Settings]> {
  const [state, settings] = await Promise.all([
    loadGameState(),
    loadSettings()
  ]);
  return [state, settings];
}

// ❌ BAD: Nested promises
loadGameState().then((state) => {
  loadSettings().then((settings) => {
    // Hard to read and error-prone
  });
});
```

#### Cancellation

```typescript
// ✅ GOOD: Support cancellation
async function fetchGameData(
  signal?: AbortSignal
): Promise<GameState> {
  const response = await fetch('/api/game', { signal });
  return response.json();
}

// Usage with cancellation
const controller = new AbortController();
fetchGameData(controller.signal);

// Later
controller.abort(); // Cancel the request
```

---

### Performance

#### Avoid Premature Optimization

```typescript
// ✅ GOOD: Write clear code first
function calculateScore(moves: number): number {
  return 1000 - moves * 10;
}

// ✅ GOOD: Optimize only if needed
function calculateScore(moves: number): number {
  // Profile shows this is a bottleneck
  // Optimize with memoization
  const key = `score-${moves}`;
  if (scoreCache.has(key)) {
    return scoreCache.get(key)!;
  }
  const score = 1000 - moves * 10;
  scoreCache.set(key, score);
  return score;
}
```

#### Minimize Re-renders

```svelte
<!-- ✅ GOOD: Use derived stores -->
<script>
  import { derived } from 'svelte/store';
  import { gameStore } from '@stores/gameStore';

  const canUndo = derived(
    gameStore,
    ($game) => $game.moveHistory.length > 0
  );
</script>

<!-- ❌ BAD: Reactive statement for computed value -->
<script>
  let canUndo = false;

  $: {
    canUndo = $gameStore.moveHistory.length > 0;
  }
</script>
```

---

## Common Patterns

### Observer Pattern

```typescript
// ✅ GOOD: EventEmitter for loose coupling
class EventEmitter {
  private listeners: Map<string, Function[]> = new Map();

  on<T>(event: string, handler: (data: T) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(handler);
  }

  emit<T>(event: string, data: T): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach(handler => handler(data));
    }
  }
}

// Usage
const emitter = new EventEmitter();
emitter.on('game:move', (state) => console.log(state));
emitter.emit('game:move', gameState);
```

---

### Factory Pattern

```typescript
// ✅ GOOD: Factory for creating objects
class GameEngineFactory {
  static create(config: GameEngineConfig): GameEngine {
    const eventEmitter = new EventEmitter();
    const board = new Board(config.board);
    const moveHistory = new MoveHistory();
    const validator = new MoveValidator(config.validator);

    return new GameEngine({
      eventEmitter,
      board,
      moveHistory,
      validator
    });
  }
}

// Usage
const engine = GameEngineFactory.create(config);
```

---

### Strategy Pattern

```typescript
// ✅ GOOD: Swappable algorithms
interface ValidationStrategy {
  validate(move: Move, board: Board): ValidationResult;
}

class StandardValidation implements ValidationStrategy {
  validate(move: Move, board: Board): ValidationResult {
    // Standard validation logic
  }
}

class PermissiveValidation implements ValidationStrategy {
  validate(move: Move, board: Board): ValidationResult {
    // More permissive validation
  }
}

// Usage
const validator = new MoveValidator(new StandardValidation());
// Or
const validator = new MoveValidator(new PermissiveValidation());
```

---

### Dependency Injection

```typescript
// ✅ GOOD: Inject dependencies
interface DependencyContainer {
  eventEmitter: EventEmitter;
  board: Board;
  validator: MoveValidator;
}

class GameEngine {
  private container: DependencyContainer;

  constructor(container: DependencyContainer) {
    this.container = container;
  }

  makeMove(move: Move): void {
    const isValid = this.container.validator.validate(move, this.container.board);
    if (isValid) {
      this.container.board.moveTile(move);
    }
  }
}

// Usage - easy to test with mocks
const mockContainer = {
  eventEmitter: mockEventEmitter(),
  board: mockBoard(),
  validator: mockValidator()
};
const engine = new GameEngine(mockContainer);
```

---

## Architecture Patterns

### Layered Architecture

```
┌─────────────────────────────────┐
│        Presentation Layer        │  ← Svelte components
├─────────────────────────────────┤
│         Application Layer        │  ← Stores, actions
├─────────────────────────────────┤
│          Domain Layer            │  ← Game engine
├─────────────────────────────────┤
│         Infrastructure Layer     │  ← Persistence
└─────────────────────────────────┘
```

### Hexagonal Architecture

```
┌─────────────────────────────────┐
│          Web Adapters            │  ← Svelte, HTTP
├─────────────────────────────────┤
│         Application Core         │  ← Use cases
├─────────────────────────────────┤
│         Domain Core              │  ← Business logic
├─────────────────────────────────┤
│      Infrastructure Adapters     │  ← Database, API
└─────────────────────────────────┘
```

---

## Code Review Guidelines

### Review Checklist

#### Code Quality
- [ ] Code follows naming conventions
- [ ] Functions are small and focused (max 50 lines)
- [ ] No duplicate code
- [ ] Proper error handling
- [ ] No console.log in production code
- [ ] TypeScript types are correct
- [ ] No implicit any types

#### Architecture
- [ ] Separation of concerns
- [ ] Dependencies are injected, not hard-coded
- [ ] Components have single responsibility
- [ ] State management is consistent
- [ ] Event-driven design is used appropriately

#### Performance
- [ ] No obvious performance issues
- [ ] Bundle size not increased unnecessarily
- [ ] Re-renders are minimized
- [ ] Animations use transforms, not layout

#### Tests
- [ ] Tests added for new features
- [ ] Tests updated for changes
- [ ] Tests are meaningful
- [ ] Coverage remains above 80%

#### Documentation
- [ ] JSDoc for public APIs
- [ ] Comments explain complex logic
- [ ] README updated if needed
- [ ] ADRs updated for new decisions

### Review Comments

#### Be Specific

```markdown
❌ "This is wrong"

✅ "This function doesn't handle the case when grid is empty. Consider adding a guard clause at the start to return early."
```

```markdown
❌ "Should use a better name"

✅ "Consider renaming `data` to `gameState` to make the intent clearer."
```

#### Explain Reasoning

```markdown
❌ "Use a map here"

✅ "Use a Map instead of an array for O(1) lookups instead of O(n). This improves performance when checking if a tile exists."
```

#### Ask Questions

```markdown
"Could you explain why you chose to validate the move here instead of in the MoveValidator class?"
```

---

## Contributing Workflow

### Branch Strategy

```bash
# Feature development
git checkout -b feature/new-game-mode
# Make changes
git commit -m "feat: add new game mode"
git push origin feature/new-game-mode

# Create pull request
# ...

# After review and merge
git checkout main
git pull origin main
git branch -d feature/new-game-mode
```

### Branch Naming

- `feature/feature-name` - New features
- `fix/bug-description` - Bug fixes
- `refactor/component-name` - Refactoring
- `docs/document-name` - Documentation
- `test/test-name` - Test additions
- `chore/maintenance` - Maintenance

### Pull Request Process

1. **Create PR** with:
   - Clear title
   - Detailed description
   - Link to issue (if applicable)
   - Screenshots/videos (if UI changes)

2. **Ensure checks pass**:
   - All tests passing
   - Linting passed
   - TypeScript compilation successful
   - Coverage > 80%

3. **Request review** from team members

4. **Address feedback**:
   - Respond to all comments
   - Make requested changes
   - Update PR description if needed

5. **Merge** after approval:
   - Use squash and merge for clean history
   - Delete branch after merge

---

## Git Guidelines

### Commit Messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```bash
# Format
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

#### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, etc.)
- **refactor**: Code refactoring
- **test**: Adding or updating tests
- **chore**: Build process or auxiliary tool changes

#### Examples

```bash
# Good
feat(engine): add move validation system

implement comprehensive move validation with error reporting

closes #123

# Good
docs(api): update GameEngine API reference

add examples for makeMove and undo methods

# Good
refactor(persistence): simplify schema migration

- Extract migration logic to separate module
- Improve error handling
- Add migration tests

BREAKING CHANGE: Migration format updated
```

### Commit Message Guidelines

1. **Write in present tense**
   ```bash
   ✅ feat: add validation
   ❌ feat: added validation
   ```

2. **Keep subject line under 50 characters**
   ```bash
   ✅ feat(engine): add comprehensive validation system for moves
   ❌ feat(engine): add a really comprehensive validation system for moves that checks all the rules
   ```

3. **Limit body to 72 characters per line**

4. **Use bullet points for multiple changes**

---

## Testing Guidelines

### Test Structure

Use AAA pattern (Arrange, Act, Assert):

```typescript
describe('GameEngine', () => {
  it('should validate moves before executing', () => {
    // Arrange
    const engine = createTestEngine();
    const move = { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' };

    // Act
    const result = engine.makeMove(move);

    // Assert
    expect(result.success).toBe(true);
  });
});
```

### Test Naming

```typescript
describe('ComponentName', () => {
  it('should do something when condition', () => {
    // Test name describes behavior
  });

  it('should handle edge case', () => {
    // Test name describes edge case
  });
});
```

### Mock Dependencies

```typescript
// Mock external modules
vi.mock('@engine/core/GameEngine', () => ({
  GameEngine: vi.fn().mockImplementation(() => ({
    makeMove: vi.fn(),
    undo: vi.fn()
  }))
}));

// Mock Svelte stores
vi.mock('@stores/gameStore', () => ({
  gameStore: {
    subscribe: vi.fn(),
    update: vi.fn(),
    set: vi.fn()
  }
}));
```

### Test Coverage

Aim for:
- **Unit tests**: 90% on business logic
- **Integration tests**: 80% on module interactions
- **Component tests**: 80% on UI components
- **Overall**: 80% minimum

---

## Quick Reference

### DO ✅
- Write self-documenting code
- Keep functions small and focused
- Use TypeScript strictly
- Follow naming conventions
- Write tests first (TDD)
- Handle errors explicitly
- Document public APIs
- Use dependency injection
- Optimize when necessary
- Ask questions when unsure

### DON'T ❌
- Use `any` types
- Commit console.log statements
- Mix concerns in one function
- Hard-code dependencies
- Ignore TypeScript errors
- Write untested code
- Skip error handling
- Use global state
- Optimize prematurely
- Stay silent about problems

### Tools & Resources 📚

**Development:**
- VS Code with Svelte extension
- Vitest for testing
- ESLint + Prettier
- TypeScript

**Architecture:**
- [Clean Architecture](https://8thlight.com/blog/uncle-bob/2012/08/13/the-clean-architecture.html)
- [SOLID Principles](https://en.wikipedia.org/wiki/SOLID)
- [Design Patterns](https://refactoring.guru/design-patterns)

**Performance:**
- [Web Vitals](https://web.dev/vitals/)
- [Lighthouse](https://developers.google.com/web/tools/lighthouse)
- [Chrome DevTools](https://developer.chrome.com/docs/devtools/)

---

## Getting Help

### Documentation
- [API Reference](./API_REFERENCE.md) - Detailed API documentation
- [Component Library](./COMPONENT_LIBRARY.md) - Component documentation
- [Architecture Overview](./ARCHITECTURE_OVERVIEW.md) - System design
- [ADRs](./adr/) - Architecture decisions

### Asking Questions
1. Check documentation first
2. Search existing issues
3. Ask in team chat
4. Create issue with:
   - Clear description
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable

### Code Reviews
- Request reviews from team members
- Be open to feedback
- Ask questions about suggestions
- Learn from reviews

---

**Last Updated:** 2025-10-31
**Version:** 1.0
