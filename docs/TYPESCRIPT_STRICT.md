# TypeScript Strict Mode Configuration

## Overview
This project enforces strict TypeScript settings to ensure maximum type safety and catch potential errors at compile time rather than runtime. This is critical for a game where state management and performance are paramount.

## Enabled Strict Options

### Core Strict Checks

#### `strict: true`
Enables all strict type-checking options. This is the master switch for strict mode.

#### `noImplicitAny: true` ✅ ENHANCED
**Rationale:** Prevents implicit `any` types that bypass type checking.

```typescript
// ❌ Bad - Implicit any
function processData(data) {
  return data.value;
}

// ✅ Good - Explicit type
function processData(data: GameData) {
  return data.value;
}
```

#### `strictNullChecks: true`
**Rationale:** Enforces explicit handling of `null` and `undefined`, critical for game state where null references can crash the game.

```typescript
// ❌ Bad - Unchecked null
function getEntity(id: string): Entity {
  return entityMap.get(id); // Could return undefined!
}

// ✅ Good - Explicit handling
function getEntity(id: string): Entity | undefined {
  return entityMap.get(id);
}
```

#### `strictFunctionTypes: true`
**Rationale:** Ensures function parameters are type-safe, preventing parameter widening.

```typescript
// ❌ Bad - Function type mismatch
type EventHandler = (event: MouseEvent) => void;
const handler: EventHandler = (e: Event) => {}; // Too permissive!

// ✅ Good - Strict function types
type EventHandler = (event: MouseEvent) => void;
const handler: EventHandler = (e: MouseEvent) => {}; // Correct!
```

#### `strictBindCallApply: true`
**Rationale:** Ensures `.bind()`, `.call()`, and `.apply()` maintain type correctness.

```typescript
class GameEntity {
  constructor(private name: string) {}

  getName(this: GameEntity): string {
    return this.name;
  }
}

const entity = new GameEntity('Player');
const getName = entity.getName;
getName(); // ❌ Error! Needs explicit binding
```

#### `strictPropertyInitialization: true`
**Rationale:** Ensures all class properties are initialized, preventing undefined property access.

```typescript
class Animation {
  private duration: number; // ❌ Must initialize!

  start() {
    this.duration = 1000;
  }
}

// ✅ Good
class Animation {
  private duration: number = 0;

  start() {
    this.duration = 1000;
  }
}
```

### Enhanced Checks (Enabled in Stage 3.2)

#### `noUncheckedIndexedAccess: true` ✅ NEW
**Rationale:** Arrays and objects accessed via index return `T | undefined` instead of just `T`. Critical for game data structures.

```typescript
const grid: GridCell[][] = [];

// ❌ Bad - Could be undefined
const cell = grid[0][0];
cell.isOccupied; // Runtime error!

// ✅ Good - Explicitly typed as potentially undefined
const cell = grid[0][0];
if (cell) {
  cell.isOccupied;
}
```

#### `exactOptionalPropertyTypes: true` ✅ NEW
**Rationale:** Distinguishes between `undefined` being present vs. absent in object types.

```typescript
interface Entity {
  name: string;
  health?: number; // Must explicitly pass undefined, not omit
}

// ❌ Bad
const entity: Entity = { name: 'Player' };
updateHealth(entity, undefined); // Should use null or omit

// ✅ Good
const entity: Entity = { name: 'Player' };
updateHealth(entity, null);
```

#### `useUnknownInCatchVariables: true` ✅ NEW
**Rationale:** Requires explicit type checking of caught errors.

```typescript
// ❌ Bad - Any type
try {
  loadGame();
} catch (error) {
  console.log(error.message); // Error has type 'any'
}

// ✅ Good - Unknown type
try {
  loadGame();
} catch (error) {
  if (error instanceof Error) {
    console.log(error.message);
  }
}
```

#### `noImplicitReturns: true`
**Rationale:** Ensures all code paths return a value or throw, preventing undefined returns.

```typescript
// ❌ Bad - Implicit undefined return
function checkCollision(entity: Entity): boolean {
  if (entity.x < 0) {
    return false;
  }
  // Implicit undefined return!
}

// ✅ Good - All paths explicit
function checkCollision(entity: Entity): boolean {
  if (entity.x < 0) {
    return false;
  }
  return true;
}
```

#### `noFallthroughCasesInSwitch: true`
**Rationale:** Prevents common bug pattern in switch statements.

```typescript
// ❌ Bad - Accidental fallthrough
switch (entity.type) {
  case 'player':
    updatePlayer();
  case 'enemy': // Falls through!
    updateEnemy();
}

// ✅ Good - Explicit break
switch (entity.type) {
  case 'player':
    updatePlayer();
    break;
  case 'enemy':
    updateEnemy();
    break;
}
```

#### `noImplicitOverride: true`
**Rationale:** Requires explicit `override` keyword for inherited methods, making inheritance clearer.

```typescript
class GameObject {
  update(): void {}
}

class Player extends GameObject {
  update(): void { // ❌ Should use 'override'
    super.update();
  }
}

// ✅ Good
class Player extends GameObject {
  override update(): void {
    super.update();
  }
}
```

### Additional Safety Options

#### `noUnusedLocals: true` ✅ ENHANCED
**Rationale:** Prevents dead code, keeping codebase clean.

#### `noUnusedParameters: true` ✅ ENHANCED
**Rationale:** Ensures all parameters are used, reducing confusion.

#### `noImplicitThis: true`
**Rationale:** Enforces explicit `this` typing in methods.

```typescript
class Component {
  private value: number = 0;

  render(this: Component): void {
    // ❌ Bad - 'this' implicitly any
  }

  render(this: Component): void {
    // ✅ Good - explicit this
  }
}
```

## Migration Strategy

### Step 1: Enable Options Gradually
Start with `noImplicitAny` and `strictNullChecks`, then gradually add others.

### Step 2: Use `as` Type Assertions
```typescript
// Temporary workaround
const element = document.querySelector('#game') as HTMLElement;
```

### Step 3: Fix Root Causes
```typescript
// Better than assertion
const element = document.querySelector('#game');
if (element instanceof HTMLElement) {
  // element is now HTMLElement
}
```

### Step 4: Use Non-Null Assertion (When Safe)
```typescript
// Only use when certain value is not null
const element = document.querySelector('#game')!;
```

## Benefits for Game Development

1. **Runtime Safety:** Catches null/undefined errors before they crash the game
2. **Performance:** Type information enables better optimizations
3. **Maintainability:** Clear type contracts make code easier to understand
4. **Refactoring:** Type system catches breaking changes automatically
5. **Documentation:** Types serve as inline documentation

## References

- [TypeScript Strict Mode](https://www.typescriptlang.org/tsconfig#strict)
- [TypeScript Handbook - Type Checks](https://www.typescriptlang.org/docs/handbook/2/type-checking.html)
- [Game Development Type Safety](https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes-func.html#types-as-comments)
