# ADR-010: Development Standards - Automated Quality Gates

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need development standards that:
- Ensure code quality and consistency
- Enforce best practices
- Automate quality checks
- Integrate with CI/CD
- Support developer productivity
- Prevent common errors
- Maintainability standards

## Decision

We will implement **automated development standards** with:

```
┌─────────────────────────────────────┐
│     Quality Gates                   │
├─────────────────────────────────────┤
│  Pre-commit Hooks                   │
│  ├── Linting (ESLint)               │
│  ├── Formatting (Prettier)          │
│  ├── Type Checking (TS)             │
│  └── Tests (Vitest)                 │
├─────────────────────────────────────┤
│  Code Standards                     │
│  ├── ESLint (airbnb-base)          │
│  ├── Prettier                       │
│  ├── TypeScript Strict              │
│  └── Svelte Specific Rules          │
├─────────────────────────────────────┤
│  Workflow                           │
│  ├── Conventional Commits           │
│  ├── Semantic Releases              │
│  └── Code Review Process            │
└─────────────────────────────────────┘
```

### Quality Gates

1. **TypeScript Strict Mode**
   - No implicit any
   - Strict null checks
   - Strict property initialization
   - No unchecked indexed access

2. **ESLint Rules**
   - Airbnb Base configuration
   - Svelte-specific rules
   - TypeScript rules
   - Import/order rules

3. **Prettier Formatting**
   - Consistent code style
   - Automatic formatting
   - Print width 100
   - Trailing commas

4. **Test Coverage**
   - Minimum 80% coverage
   - All PRs checked
   - Coverage reports generated

## Rationale

### Why Automated Standards?

1. **Consistency** (Score: 5/5)
   - Uniform code style
   - Predictable patterns
   - Easier code reviews
   - Reduced cognitive load

2. **Quality** (Score: 5/5)
   - Catch errors early
   - Prevent anti-patterns
   - Enforce best practices
   - Automated refactoring

3. **Productivity** (Score: 5/5)
   - Less manual review
   - Faster development
   - Automated fixes
   - Focus on logic

4. **Maintainability** (Score: 5/5)
   - Self-documenting code
   - Easy onboarding
   - Reduced technical debt
   - Long-term sustainability

### ESLint Configuration

```json
{
  "root": true,
  "extends": [
    "eslint:recommended",
    "airbnb-base",
    "@typescript-eslint/recommended",
    "plugin:svelte/recommended",
    "prettier"
  ],
  "plugins": [
    "@typescript-eslint",
    "svelte",
    "import"
  ],
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "ecmaVersion": 2020,
    "sourceType": "module"
  },
  "rules": {
    "import/order": [
      "error",
      {
        "groups": [
          "builtin",
          "external",
          "internal",
          "parent",
          "sibling",
          "index"
        ],
        "newlines-between": "always",
        "alphabetize": {
          "order": "asc",
          "caseInsensitive": true
        }
      }
    ],
    "no-console": "warn",
    "no-debugger": "error",
    "@typescript-eslint/no-unused-vars": [
      "error",
      {
        "argsIgnorePattern": "^_",
        "varsIgnorePattern": "^_"
      }
    ]
  }
}
```

### Prettier Configuration

```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "bracketSpacing": true,
  "arrowParens": "avoid",
  "endOfLine": "lf"
}
```

### TypeScript Strict Configuration

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictBindCallApply": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

## Implementation

### Pre-commit Hooks

```yaml
# .lintstagedrc
{
  "*.{ts,svelte}": [
    "eslint --fix --max-warnings 0",
    "svelte-check --tsconfig ./tsconfig.json"
  ],
  "*.{ts,svelte,js,css,html,json,md}": [
    "prettier --write"
  ],
  "package.json": [
    "prettier --write"
  ],
  "*.ts": [
    "tsc --noEmit"
  ]
}
```

### Husky Setup

```json
// package.json
{
  "scripts": {
    "prepare": "husky install"
  },
  "lint-staged": {
    "*.{ts,svelte}": [
      "eslint --fix --max-warnings 0",
      "svelte-check --tsconfig ./tsconfig.json"
    ],
    "*.{ts,svelte,js,css,html,json,md}": [
      "prettier --write"
    ]
  }
}
```

### Git Hook Setup

```bash
# .husky/pre-commit
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

npx lint-staged
```

## Code Standards

### Naming Conventions

#### Variables & Functions
```typescript
// camelCase
const gameState = createGameState();
const updateScore = (playerId: string, points: number) => { /* ... */ };

// Constants (UPPER_SNAKE_CASE)
const MAX_SCORE = 1000;
const API_ENDPOINTS = {
  GAME_SAVE: '/api/game/save',
  GAME_LOAD: '/api/game/load'
};

// Private properties (prefix with _)
class GameEngine {
  private _gameState: GameState;
}
```

#### Classes & Interfaces
```typescript
// PascalCase for classes and interfaces
interface GameState {
  grid: Grid;
  score: number;
}

class GameEngine implements GameEngineInterface {
  // ...
}

// Suffix for interfaces
interface ComponentProps {}
interface GameState {}
interface ValidationResult {}

// Suffix for types
type GameStatus = 'playing' | 'won' | 'lost';
type MoveType = 'slide' | 'swap' | 'rotate';
```

#### Components (Svelte)
```svelte
<!-- PascalCase for component names -->
<script lang="ts">
  import GameBoard from './GameBoard.svelte';
</script>

<!-- camelCase for props -->
<script lang="ts">
  export let gridSize: number = 4;
  export let isInteractive: boolean = true;
</script>
```

### Folder Structure Conventions

```
src/
├── components/      # Svelte components
├── routes/         # Page components
├── stores/         # State management
├── utils/          # Utility functions
├── types/          # TypeScript types
├── api/            # API calls
└── styles/         # Global styles
```

### Import Order

```typescript
// 1. External libraries
import { writable } from 'svelte/store';
import type { GameState } from '@engine/types';

// 2. Internal modules
import { GameEngine } from '@engine/core/GameEngine';
import { MoveValidator } from '@engine/systems/MoveValidator';

// 3. Local components
import GameBoard from '../components/GameBoard.svelte';
```

### Code Documentation

#### JSDoc for Functions
```typescript
/**
 * Validates a move against the game rules
 *
 * @param move - The move to validate
 * @param board - The current game board
 * @returns Validation result with isValid flag and errors
 *
 * @example
 * ```typescript
 * const result = validateMove(
 *   { from: { row: 0, col: 0 }, to: { row: 0, col: 1 }, type: 'slide' },
 *   board
 * );
 * if (result.isValid) {
 *   // Execute move
 * }
 * ```
 */
function validateMove(
  move: Move,
  board: Board
): ValidationResult {
  // Implementation
}
```

#### Interface Documentation
```typescript
/**
 * Represents a tile on the game board
 */
interface Tile {
  /** Unique identifier for the tile */
  id: number;

  /** Current value of the tile */
  value: number;

  /** Position on the board */
  position?: Position;
}
```

### Error Handling Standards

```typescript
// Use typed errors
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

// Handle errors appropriately
try {
  await saveGameState(state);
} catch (error) {
  if (error instanceof GameError) {
    console.error(`Game error (${error.code}):`, error.message);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

### Testing Standards

```typescript
// Describe block for each component/module
describe('GameEngine', () => {
  // Test should structure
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

## Conventional Commits

### Format
```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types
- **feat:** New feature
- **fix:** Bug fix
- **docs:** Documentation changes
- **style:** Code style changes (formatting, etc.)
- **refactor:** Code refactoring
- **test:** Adding or updating tests
- **chore:** Build process or auxiliary tool changes

### Examples
```
feat(engine): add move validation system

implement comprehensive move validation with error reporting

closes #123
```

```
docs(api): update GameEngine API reference

add examples for makeMove and undo methods
```

```
refactor(persistence): simplify schema migration

- Extract migration logic to separate module
- Improve error handling
- Add migration tests

BREAKING CHANGE: Migration format updated
```

## Code Review Process

### Review Checklist

#### Code Quality
- [ ] Code follows naming conventions
- [ ] Functions are small and focused
- [ ] No duplicate code
- [ ] Proper error handling
- [ ] No console.log in production code

#### Tests
- [ ] Tests added for new features
- [ ] Tests updated for changes
- [ ] Coverage remains above 80%
- [ ] Tests are meaningful

#### Performance
- [ ] No performance regressions
- [ ] Bundle size check passed
- [ ] Efficient data structures used

#### Documentation
- [ ] JSDoc for public APIs
- [ ] README updated if needed
- [ ] Comments explain complex logic

## Status

**Accepted** - Implementation complete in Stage 3.2

## Review Date

End of Phase 2

## References

- [Development Standards Document](../DEVELOPMENT_STANDARDS.md)
- [Naming Conventions](../NAMING_CONVENTIONS.md)
- [Folder Structure](../FOLDER_STRUCTURE.md)
- [Code Review Checklist](../CODE_REVIEW_CHECKLIST.md)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
