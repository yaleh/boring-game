# Naming Conventions

## Overview
Consistent naming is crucial for maintainability, especially in game development where complexity grows rapidly. This document establishes naming conventions for all code in the project.

## General Principles

### 1. Use Full Words, Not Abbreviations
```typescript
// ❌ Bad
const hp = 100;
const vel = { x: 0, y: 0 };
const updt(dt: number) {}

// ✅ Good
const healthPoints = 100;
const velocity = { x: 0, y: 0 };
const update(deltaTime: number) {}
```

**Exceptions:** Widely accepted abbreviations in game development:
- `vec` for vector (when context is clear)
- `pos` for position (when dimension is specified)
- `id` for identifier
- `num` for number (when used as prefix/suffix)

### 2. Be Descriptive and Intent-Revealing
```typescript
// ❌ Bad
const data = loadLevel();
process(data);

// ✅ Good
const levelData = loadCurrentLevel();
processLevel(levelData);
```

### 3. Use Domain-Specific Terminology
Game development has established terminology. Use it consistently:
- Entity, Component, System
- Spawn, Despawn, Instantiate
- GameObject, Scene, State
- Delta Time, Frame Rate, Tick

## File Naming Conventions

### Type: PascalCase
Use PascalCase for all file names.

```typescript
// ✅ Good
GameEngine.ts
CollisionSystem.ts
PlayerController.svelte
AnimationManager.js

// ❌ Bad
gameEngine.ts
collision_system.ts
playerController.svelte
animation-manager.js
```

### Special Files

#### Components (Svelte)
```typescript
// ✅ Good
GridComponent.svelte
PlayerHUD.svelte
PuzzlePiece.svelte
GameMenu.svelte

// ❌ Bad
grid.svelte
PlayerHud.vue  // Wrong framework
puzzle-piece.component.svelte
```

#### Tests
```typescript
// ✅ Good
CollisionSystem.test.ts
GameEngine.spec.ts
Component.test.svelte

// ❌ Bad
test.collision.ts
CollisionSystem.ts.test
test_collision.js
```

#### Configuration
```typescript
// ✅ Good
vite.config.ts
tsconfig.json
eslint.config.cjs
prettier.config.js

// ❌ Bad
ViteConfig.ts
tsconfig.base.js
.eslintrc
```

## TypeScript/JavaScript Naming

### 1. Variables and Constants

#### Variables (camelCase)
```typescript
// ✅ Good
let playerHealth = 100;
let currentLevel = 1;
let gameScore = 0;

// ❌ Bad
let player_health = 100;
let CurrentLevel = 1;
let gamescore = 0;
```

#### Constants (UPPER_SNAKE_CASE)
```typescript
// ✅ Good
const MAX_HEALTH = 100;
const GRAVITY = -9.81;
const TILE_SIZE = 32;

// ❌ Bad
const maxHealth = 100;
const gravity = -9.81;
const tileSize = 32;

// ✅ Acceptable for object/array constants
const COLORS = {
  PLAYER: '#00ff00',
  ENEMY: '#ff0000',
} as const;

const DIRECTIONS = ['north', 'south', 'east', 'west'] as const;
```

#### Boolean Variables (prefixed with is/has/should)
```typescript
// ✅ Good
let isGameActive = false;
let hasCollision = true;
let shouldRender = true;
let canJump = false;
let isGrounded = true;

// ❌ Bad
let gameActive = false;
let collision = true;
let render = true;
```

#### Collections (plural nouns)
```typescript
// ✅ Good
const entities: Entity[] = [];
const activePlayers: Player[] = [];
const completedLevels: Set<number> = new Set();

// ❌ Bad
const entityList: Entity[] = [];
const playerArray: Player[] = [];
```

### 2. Functions and Methods

#### Function Names (camelCase, verb-first)
```typescript
// ✅ Good
function calculateDamage(attacker: Entity, defender: Entity): number {
  return attacker.power - defender.defense;
}

function spawnEntity(type: EntityType): Entity {
  return entityManager.create(type);
}

function isValidMove(position: Position): boolean {
  return position.x >= 0 && position.x < grid.width;
}

// ❌ Bad
function damageCalculation(attacker: Entity, defender: Entity): number
function EntitySpawn(type: EntityType): Entity
function validMoveCheck(position: Position): boolean
```

#### Method Naming Patterns

**Getters/Setters**
```typescript
// ✅ Good
class Entity {
  private _health: number = 100;

  get health(): number {
    return this._health;
  }

  set health(value: number) {
    this._health = Math.max(0, Math.min(100, value));
  }
}
```

**Event Handlers**
```typescript
// ✅ Good
function handleClick(event: MouseEvent): void
function onPlayerJoin(player: Player): void
function onAnimationComplete(): void
```

**Async Methods**
```typescript
// ✅ Good
async function loadLevel(levelId: string): Promise<LevelData> {
  return await api.getLevel(levelId);
}

async function saveGame(): Promise<void> {
  await storage.save(gameState);
}
```

### 3. Classes and Interfaces

#### Classes (PascalCase, noun-first)
```typescript
// ✅ Good
class GameEngine {}
class CollisionSystem {}
class EntityManager {}
class AnimationTween {}

// ❌ Bad
class gameEngine {}
class collision_system {}
class manageEntities {}
```

#### Interfaces (PascalCase, often prefixed with I or describes noun)
```typescript
// ✅ Good
interface Entity {
  id: string;
  position: Vector2D;
}

interface GameConfig {
  width: number;
  height: number;
  physics: PhysicsConfig;
}

// Also acceptable (TypeScript convention)
interface IEntity {
  id: string;
}

interface Renderable {
  render(ctx: CanvasRenderingContext2D): void;
}
```

#### Abstract Classes (PascalCase, prefixed with Base or Abstract)
```typescript
// ✅ Good
abstract class BaseSystem {
  abstract update(entities: Entity[]): void;
}

abstract class EntityComponent {
  protected entity: Entity;

  constructor(entity: Entity) {
    this.entity = entity;
  }
}
```

### 4. Type Aliases

#### Simple Types (PascalCase)
```typescript
// ✅ Good
type EntityId = string;
type HealthPoints = number;
type Dimension = { width: number; height: number };

// ❌ Bad
type entity_id = string;
type health_points = number;
```

#### Complex Types (descriptive noun)
```typescript
// ✅ Good
type GameState = {
  entities: Entity[];
  score: number;
  level: number;
};

type CollisionEvent = {
  entityA: Entity;
  entityB: Entity;
  point: Vector2D;
};

// ❌ Bad
type state = { ... };
type event = { ... };
```

### 5. Enums

#### Enum Names (PascalCase)
```typescript
// ✅ Good
enum Direction {
  North = 'north',
  South = 'south',
  East = 'east',
  West = 'west',
}

enum GamePhase {
  Loading,
  Playing,
  Paused,
  GameOver,
}

// ❌ Bad
enum direction {
  NORTH = 'north',
  SOUTH = 'south',
}
```

#### Enum Values (UPPER_SNAKE_CASE for numeric, camelCase for string)
```typescript
// ✅ Good
enum EntityType {
  PLAYER = 'player',
  ENEMY = 'enemy',
  NPC = 'npc',
  ITEM = 'item',
}

enum AnimationState {
  IDLE = 0,
  WALKING = 1,
  RUNNING = 2,
}
```

## Svelte-Specific Naming

### Components
```typescript
// ✅ Good
<!-- GameGrid.svelte -->
<script lang="ts">
  export let rows: number;
  export let columns: number;
</script>

<!-- PuzzlePiece.svelte -->
<script lang="ts">
  export let piece: PuzzlePiece;
</script>
```

### Props (camelCase)
```typescript
// ✅ Good
<script lang="ts">
  export let gameState: GameState;
  export let isActive: boolean = false;
  export let playerScore: number;
</script>
```

### Slots
```typescript
// ✅ Good
<slot name="header" />
<slot name="footer" />

<!-- Usage -->
<Component>
  <div slot="header">Game Title</div>
  <div slot="footer">Controls</div>
</Component>
```

### Events (kebab-case)
```typescript
// ✅ Good
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  const dispatch = createEventDispatcher();

  function handleClick() {
    dispatch('piece-selected', { id: piece.id });
  }
</script>

<!-- Dispatch custom events with kebab-case names -->
```

## Svelte Store Naming

### Stores (suffixed with $)
```typescript
// ✅ Good
export const gameState$ = writable<GameState>(initialState);
export const currentLevel$ = writable<Level | null>(null);
export const score$ = writable<number>(0);

// Derived stores also end with $
export const isGameOver$ = derived(
  gameState$,
  ($gameState) => $gameState.phase === GamePhase.GameOver
);

// ❌ Bad
export const gameState = writable<GameState>(initialState);
export const currentLevel = writable<Level | null>(null);
```

## Special Naming Conventions

### Game-Specific Patterns

#### Entity Properties
```typescript
// ✅ Good
interface Entity {
  id: EntityId;              // Unique identifier
  type: EntityType;          // Type/category
  active: boolean;           // Lifecycle state
  position: Vector2D;        // Location
  velocity: Vector2D;        // Movement
  rotation: number;          // Orientation
}
```

#### System Methods
```typescript
// ✅ Good
class CollisionSystem {
  update(entities: Entity[]): CollisionEvent[] { }
  detect(entities: Entity[]): CollisionEvent[] { }
  resolve(collisions: CollisionEvent[]): void { }
}

class AnimationSystem {
  play(entity: Entity, animation: string): void { }
  pause(entity: Entity): void { }
  resume(entity: Entity): void { }
}
```

#### Configuration Objects
```typescript
// ✅ Good
const GameConfig = {
  physics: {
    gravity: -9.81,
    friction: 0.8,
  },
  rendering: {
    fps: 60,
    resolution: { width: 1920, height: 1080 },
  },
} as const;

// ❌ Bad
const config = {
  physics_gravity: -9.81,
  render_fps: 60,
};
```

### Private Members (prefixed with _)
```typescript
// ✅ Good
class Entity {
  private _id: string;
  private _position: Vector2D;

  constructor(id: string) {
    this._id = id;
    this._position = { x: 0, y: 0 };
  }
}
```

### Constants in Classes
```typescript
// ✅ Good
class MathUtils {
  static readonly EPSILON = 0.00001;
  static readonly MAX_VALUE = Number.MAX_SAFE_INTEGER;

  static distance(a: Vector2D, b: Vector2D): number {
    return Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
  }
}
```

## Anti-Patterns to Avoid

### ❌ Hungarian Notation
```typescript
// ❌ Bad
let strPlayerName = 'Player';
let iHealthPoints = 100;
let bIsActive = true;

// ✅ Good
let playerName = 'Player';
let healthPoints = 100;
let isActive = true;
```

### ❌ Generics
```typescript
// ❌ Bad
let data: any = getData();
function process(info: any): void { }
const temp = calculate();

// ✅ Good
let playerData: PlayerData = getPlayerData();
function processLevel(levelInfo: LevelInfo): void { }
const temporaryPosition = calculateTargetPosition();
```

### ❌ Single Letters (except common patterns)
```typescript
// ❌ Bad
function f(x: number, y: number): number { }
const q = new Queue();

// ✅ Good
function calculateDistance(xCoordinate: number, yCoordinate: number): number { }
const animationQueue = new Queue<Animation>();
```

**Exception:** Loop variables and math variables
```typescript
// ✅ Acceptable
for (let i = 0; i < items.length; i++) { }
for (let j = 0; j < rows; j++) {
  for (let k = 0; k < cols; k++) { }
}

const dx = Math.cos(angle);
const dy = Math.sin(angle);
const dt = deltaTime;
```

### ❌ Inconsistent Abbreviations
```typescript
// ❌ Bad
let playerPosX = 0;
let playerYCoordinate = 0;
let health = 100;

// ✅ Good
let playerPosition = { x: 0, y: 0 };
let playerHealthPoints = 100;
```

## Testing Naming

### Test Files
```typescript
// ✅ Good
GameEngine.test.ts
CollisionDetection.spec.ts
GridComponent.svelte.test.ts

// Describe test suites with behavior
describe('CollisionSystem', () => {
  describe('when entities overlap', () => {
    it('should detect collision', () => { });
  });

  describe('when entities do not overlap', () => {
    it('should not detect collision', () => { });
  });
});
```

### Test Variables
```typescript
// ✅ Good
describe('GameEngine', () => {
  let gameEngine: GameEngine;
  let mockEntity: Entity;

  beforeEach(() => {
    gameEngine = new GameEngine();
    mockEntity = createMockEntity();
  });

  it('should update game state', () => {
    const initialState = gameEngine.getState();
    gameEngine.update(1000); // 1000ms delta
    const newState = gameEngine.getState();

    expect(newState.timestamp).toBe(initialState.timestamp + 1000);
  });
});
```

## Lint Staged Configuration

The project uses lint-staged to enforce naming conventions before commits. Configuration is in `.lintstagedrc`.

## ESLint Rules

The following ESLint rules enforce naming conventions:
- `@typescript-eslint/naming-convention` - Enforce naming conventions
- `camelcase` - Enforce camelcase for identifiers
- `prefer-const` - Encourage const for constants
- `no-var` - Disallow var declarations

## References

- [TypeScript Naming Conventions](https://typescript-eslint.io/rules/naming-convention/)
- [Google JavaScript Style Guide - Naming](https://google.github.io/styleguide/jsguide.html#naming)
- [Clean Code - Meaningful Names](https://www.informit.com/articles/article.aspx?p=1389356)
