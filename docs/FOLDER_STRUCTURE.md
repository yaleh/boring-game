# Folder Structure Convention

## Overview
This document defines the standardized folder structure for the Svelte web puzzle game project. This structure promotes modularity, maintainability, and scalability.

## Root Directory Structure

```
/home/yale/work/boring-game
├── .husky/                    # Git hooks
│   ├── pre-commit
│   └── commit-msg
├── .github/                   # GitHub workflows
│   └── workflows/
├── docs/                      # Project documentation
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── CODE_REVIEW_CHECKLIST.md
│   ├── CONVENTIONAL_COMMITS.md
│   ├── NAMING_CONVENTIONS.md
│   ├── FOLDER_STRUCTURE.md
│   ├── DEVELOPMENT_STANDARDS.md
│   └── TYPESCRIPT_STRICT.md
├── scripts/                   # Build and utility scripts
│   ├── benchmark.js
│   └── build-analyzer.js
├── src/                       # Source code
│   ├── main.ts               # Application entry point
│   ├── App.svelte            # Root component
│   ├── components/           # Svelte components
│   ├── engine/               # Game engine core
│   ├── animation/            # Animation system
│   ├── persistence/          # Data persistence
│   ├── stores/               # Svelte stores
│   ├── routes/               # SvelteKit routes (if used)
│   ├── test/                 # Test utilities
│   └── types/                # Shared type definitions
├── tests/                     # End-to-end and integration tests
│   ├── e2e/
│   └── integration/
├── public/                    # Static assets
│   ├── favicon.ico
│   └── images/
├── dist/                      # Build output (generated)
├── coverage/                  # Test coverage reports (generated)
├── .eslintrc.cjs              # ESLint configuration
├── .prettierrc                # Prettier configuration
├── .lintstagedrc              # Lint-staged configuration
├── package.json
├── tsconfig.json              # TypeScript configuration
├── tsconfig.base.json         # Base TypeScript config
├── vite.config.ts             # Vite bundler configuration
├── svelte.config.js           # Svelte compiler configuration
└── vitest.config.ts           # Vitest test runner configuration
```

## Detailed Folder Structure

### `/src` - Source Code Root

The `src` directory contains all application source code organized by feature and architectural layers.

```
src/
├── main.ts                    # Application bootstrap
├── App.svelte                 # Root component
├── app.d.ts                   # App-level type definitions
├── vite-env.d.ts             # Vite environment types
├── components/                # UI Components (Svelte)
├── engine/                    # Game Engine (Core Logic)
├── animation/                 # Animation System
├── persistence/               # Data Persistence
├── stores/                    # State Management
├── routes/                    # Routing (if SvelteKit)
├── test/                      # Test utilities and helpers
└── types/                     # Shared type definitions
```

### `/src/components` - Svelte Components

All UI components using Svelte framework. Organized by feature/domain.

```
components/
├── ui/                        # Reusable UI components
│   ├── Button/
│   │   ├── Button.svelte
│   │   ├── Button.test.ts
│   │   └── index.ts
│   ├── Modal/
│   └── Input/
├── game/                      # Game-specific components
│   ├── Grid/
│   │   ├── Grid.svelte
│   │   ├── Grid.test.ts
│   │   └── index.ts
│   ├── PuzzlePiece/
│   │   ├── PuzzlePiece.svelte
│   │   ├── PuzzlePiece.test.ts
│   │   └── index.ts
│   └── HUD/
│       ├── ScoreDisplay.svelte
│       ├── LevelIndicator.svelte
│       └── GameTimer.svelte
└── layout/                    # Layout components
    ├── Header.svelte
    ├── Footer.svelte
    └── Sidebar.svelte
```

**Component Structure Rules:**
- Each component has its own directory
- Directory named with PascalCase (component name)
- Contains `.svelte` file, test file, and `index.ts` for exports
- Tests colocated with components
- Index file re-exports public API

### `/src/engine` - Game Engine

Core game logic, systems, and entity management. Organized by ECS (Entity-Component-System) pattern.

```
engine/
├── core/                      # Core engine systems
│   ├── Entity.ts
│   ├── Component.ts
│   ├── System.ts
│   └── EntityManager.ts
├── systems/                   # Game systems
│   ├── CollisionSystem.ts
│   ├── MovementSystem.ts
│   ├── RenderSystem.ts
│   └── GameLoop.ts
├── physics/                   # Physics calculations
│   ├── CollisionDetector.ts
│   ├── SpatialGrid.ts
│   └── PhysicsMath.ts
├── ai/                        # AI and logic
│   ├── Pathfinding.ts
│   ├── BehaviorTree.ts
│   └── StateMachine.ts
├── config/                    # Engine configuration
│   ├── engine.config.ts
│   └── physics.config.ts
├── types/                     # Engine-specific types
│   ├── entity.types.ts
│   ├── component.types.ts
│   └── system.types.ts
└── README.md                  # Engine documentation
```

**Engine Rules:**
- No dependencies on components or UI
- Pure TypeScript, no Svelte-specific code
- Systems are stateless, Entities are data
- All exports from index files in subdirectories

### `/src/animation` - Animation System

Handles all game animations, transitions, and visual effects.

```
animation/
├── core/                      # Animation core
│   ├── AnimationManager.ts
│   ├── Tween.ts
│   └── Timeline.ts
├── easings/                   # Easing functions
│   ├── Linear.ts
│   ├── Quadratic.ts
│   ├── Cubic.ts
│   └── index.ts
├── sprites/                   # Sprite animations
│   ├── SpriteSheet.ts
│   ├── FrameSequence.ts
│   └── AnimationPlayer.ts
├── transitions/               # UI/State transitions
│   ├── FadeTransition.ts
│   ├── SlideTransition.ts
│   └── CrossFadeTransition.ts
└── types/
    ├── animation.types.ts
    └── easing.types.ts
```

### `/src/persistence` - Data Persistence

Game state storage, saving/loading, data migration.

```
persistence/
├── PersistenceManager.ts       # Main persistence orchestrator
├── strategies/                 # Storage strategies
│   ├── LocalStorageStrategy.ts
│   ├── IndexedDBStrategy.ts
│   └── MemoryStrategy.ts
├── migrations/                 # Schema migrations
│   ├── 001_initial_schema.ts
│   ├── 002_add_metadata.ts
│   └── index.ts
├── serializers/               # Data serialization
│   ├── JSONSerializer.ts
│   └── BinarySerializer.ts
├── CrossTabSync.ts            # Cross-tab synchronization
├── SchemaVersionManager.ts    # Schema versioning
├── types.ts                   # Persistence types
├── index.ts                   # Public API
└── README.md                  # Documentation
```

### `/src/stores` - State Management

Svelte stores for application state.

```
stores/
├── game/                      # Game state stores
│   ├── gameState.ts
│   ├── playerState.ts
│   └── levelState.ts
├── ui/                        # UI state stores
│   ├── uiState.ts
│   ├── modalState.ts
│   └── settingsState.ts
├── persistence/               # Persistence state
│   ├── saveGameStore.ts
│   └── loadGameStore.ts
├── derived/                   # Derived/computed stores
│   ├── scoreDerived.ts
│   └── gameProgressDerived.ts
└── index.ts                   # Store exports
```

**Store Naming:**
- `*State.ts` - Writable stores
- `*Derived.ts` - Derived stores
- `$` suffix convention documented in NAMING_CONVENTIONS.md

### `/src/routes` - Routing

SvelteKit or similar routing structure (if used).

```
routes/
├── +layout.svelte             # Root layout
├── +layout.ts                 # Layout load function
├── +page.svelte               # Home page
├── +page.ts                   # Page load function
├── game/                      # Game route
│   ├── +page.svelte
│   └── +page.ts
└── settings/
    ├── +page.svelte
    └── +page.ts
```

### `/src/test` - Test Utilities

Shared test utilities, mocks, and helpers.

```
test/
├── fixtures/                  # Test fixtures
│   ├── mockEntities.ts
│   ├── sampleGameData.ts
│   └── mockStores.ts
├── utils/                     # Test utilities
│   ├── testHelpers.ts
│   ├── assertHelpers.ts
│   └── renderHelpers.ts
├── mocks/                     # Mock implementations
│   ├── mockApi.ts
│   └── mockPersistence.ts
└── setup.ts                   # Test setup (Vitest)
```

### `/src/types` - Shared Types

Application-wide type definitions.

```
types/
├── game.types.ts              # Game-specific types
├── entity.types.ts            # Entity/Component types
├── animation.types.ts         # Animation types
├── persistence.types.ts       # Persistence types
├── api.types.ts               # API types
└── index.ts                   # Type exports
```

## Directory Naming Rules

### General Rules
1. **Lowercase kebab-case** for directories: `animation-system` not `AnimationSystem`
2. **Plural nouns** for directories containing multiple items: `components`, `systems`, `types`
3. **Singular nouns** for directories representing single concepts: `engine`, `animation`
4. **Descriptive names** that clearly indicate purpose

### File Naming Rules
- **TypeScript/Svelte files**: PascalCase for components, camelCase for utilities
- **Test files**: Same name as implementation + `.test.ts` or `.spec.ts`
- **Configuration files**: Lowercase with dots (`.eslintrc.cjs`, `vite.config.ts`)

## Path Aliases

Configured in `tsconfig.json`:

```typescript
{
  "compilerOptions": {
    "paths": {
      "@/*": ["src/*"],              // General imports
      "@engine/*": ["src/engine/*"],   // Engine imports
      "@animation/*": ["src/animation/*"], // Animation imports
      "@persistence/*": ["src/persistence/*"], // Persistence imports
      "@components/*": ["src/components/*"], // Component imports
      "@stores/*": ["src/stores/*"],    // Store imports
      "@types/*": ["src/types/*"]       // Type imports
    }
  }
}
```

## Import Conventions

### Use Path Aliases
```typescript
// ✅ Good
import { Entity } from '@engine/core/entity';
import { GameState } from '@stores/game/gameState';
import type { GameConfig } from '@types/game.types';

// ❌ Bad
import { Entity } from '../../engine/core/entity';
import { GameState } from '../../../stores/game/gameState';
```

### Index File Exports
```typescript
// ✅ Good - /src/engine/core/index.ts
export { Entity } from './Entity';
export { Component } from './Component';
export { EntityManager } from './EntityManager';

// Usage
import { Entity, Component } from '@engine/core';
```

## File Organization Principles

### 1. Co-location
Files that change together live together:
- Component + tests + stories (if applicable)
- System + related utilities + tests
- Type definitions with implementations

### 2. Layer Separation
Maintain clean separation between layers:
```
Components (UI)
    ↓ (use)
Stores (State)
    ↓ (use)
Engine (Logic)
    ↓ (use)
Persistence (Storage)
```

### 3. Public vs Private
Use `index.ts` for public API, keep internals private:
```
system/
├── internalFile.ts       # Private
├── alsoInternal.ts       # Private
└── index.ts              # Public exports
```

### 4. Feature Organization
Organize by feature/domain, not by type:
```
// ❌ Bad
src/
  ├── components/
  ├── stores/
  ├── engines/
  └── types/

// ✅ Good
src/
  ├── game/               # Game feature
  │   ├── components/
  │   ├── stores/
  │   └── engine/
  └── settings/           # Settings feature
      ├── components/
      └── stores/
```

## Build Output Structure

```
dist/
├── assets/               # Bundled assets (hash in filename)
│   ├── index-[hash].js
│   ├── index-[hash].css
│   └── images/
├── index.html            # Entry HTML
└── manifest.json         # PWA manifest (if applicable)
```

## Documentation Structure

Place documentation files in `/docs`:
- Architecture decisions
- API documentation
- Coding standards
- Contributing guidelines

Document complex modules with README.md in their directory.

## Gitignore Patterns

Ensure these are ignored:
```
# Generated
dist/
coverage/
build/
*.local

# IDE
.vscode/
.idea/
*.swp

# OS
.DS_Store
Thumbs.db

# Cache
.svelte-kit/
.node_repl_history
```

## Migration Guide

When restructuring existing code:
1. Create new structure alongside old
2. Migrate files incrementally
3. Update imports and path aliases
4. Run tests at each step
5. Remove old structure when migration complete

## Benefits

This structure provides:
- **Clear separation of concerns**
- **Easy navigation** - find files by purpose
- **Scalability** - add features without clutter
- **Testability** - colocated tests
- **Maintainability** - consistent organization
- **Team onboarding** - predictable structure

## References

- [Svelte Project Structure](https://kit.svelte.dev/docs/project-structure)
- [Modern TypeScript Project Structure](https://www.tsmean.com/articles/typescript/project-structure)
- [Scalable Code Architecture](https://khalilstemmler.com/articles/software-design-architecture/scalable-code-architecture/)
