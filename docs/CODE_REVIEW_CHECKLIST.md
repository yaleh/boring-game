# Code Review Checklist - Architecture Concerns

## Overview
This checklist ensures all code changes maintain architectural integrity, follow established patterns, and contribute to a maintainable, scalable game codebase.

## Pre-Review Preparation

### Author Checklist
- [ ] Code compiles without errors
- [ ] All tests pass locally
- [ ] ESLint passes with 0 warnings
- [ ] Prettier formatting applied
- [ ] TypeScript strict checks pass (`noEmit`)
- [ ] Commit message follows Conventional Commits format
- [ ] Self-review completed using this checklist

## Architecture Review

### 🏗️ System Design

#### Dependency Flow
- [ ] **No circular dependencies** - Engine doesn't depend on components
- [ ] **Dependency direction** - Flow is: Components → Engine → Animation/Persistence
- [ ] **Interface segregation** - Modules depend on abstractions, not concrete implementations
- [ ] **Dependency injection** - External dependencies injected, not hardcoded

```typescript
// ❌ Bad - Hardcoded dependency
class GridComponent {
  private storage = new LocalStorage();

  save() {
    this.storage.setItem('grid', this.data);
  }
}

// ✅ Good - Injected dependency
class GridComponent {
  constructor(private storage: StorageInterface) {}

  save() {
    this.storage.setItem('grid', this.data);
  }
}
```

#### Separation of Concerns
- [ ] **UI/Logic separation** - Svelte components render only, logic in services
- [ ] **State management** - Game state in stores, not components
- [ ] **Side effects** - Isolated to services/effects, not pure functions
- [ ] **Configuration** - All config in dedicated files, not hardcoded

#### Layer Architecture
- [ ] **Presentation Layer** (Components) - Only rendering and user interaction
- [ ] **Business Logic Layer** (Engine) - Game rules, mechanics, calculations
- [ ] **Data Layer** (Persistence) - Storage and retrieval
- [ ] **Cross-cutting** (Animation) - Not tied to specific layers

### 🎮 Game-Specific Patterns

#### Entity Component System (ECS)
- [ ] **Entity** - Unique ID container, no logic
- [ ] **Component** - Data only, no behavior
- [ ] **System** - Processes entities with specific components

```typescript
// ❌ Bad - Entity with logic
class Entity {
  update() { /* Logic here */ }
}

// ✅ Good - Data container
interface Entity {
  id: string;
  position: Position;
  velocity: Velocity;
}
```

#### Game Loop
- [ ] **Update method** - Pure function, no side effects
- [ ] **Delta time** - Properly calculated and used
- [ ] **Frame independence** - Physics/animation based on delta time
- [ ] **State consistency** - No mid-frame state mutations

#### Resource Management
- [ ] **Memory leaks** - No dangling event listeners
- [ ] **Resource disposal** - Textures, sounds properly disposed
- [ ] **Object pooling** - Frequent objects reused (bullets, particles)
- [ ] **Cache strategy** - Expensive operations cached appropriately

### 📦 Code Organization

#### Module Structure
- [ ] **Single responsibility** - Each module has one clear purpose
- [ ] **Public API** - Clear interfaces for module consumers
- [ ] **Internal implementation** - Private methods prefixed with underscore
- [ ] **Re-export pattern** - Clean public API surface

```typescript
// ✅ Good - Public API in index.ts
export { EntityManager } from './EntityManager';
export { System } from './System';
export type { Entity, EntityId } from './types';

// Internal exports remain in their files
```

#### File Organization
- [ ] **Co-location** - Related files (component, test, types) together
- [ ] **Barrel files** - `index.ts` for clean imports
- [ ] **Path aliases** - Using `@/` prefix for absolute imports
- [ ] **No magic paths** - All imports from standard locations

### 🔍 Type Safety

#### TypeScript Usage
- [ ] **No `any`** - All types explicitly defined
- [ ] **No `as any`** - Proper typing throughout
- [ ] **Union types** - Prefer unions over loose typing
- [ ] **Generic constraints** - Types properly constrained

```typescript
// ❌ Bad
interface GameConfig {
  settings: any;
}

// ✅ Good
interface GameConfig {
  settings: Record<string, GameSetting>;
}
```

#### Type Definitions
- [ ] **Domain types** - Game-specific types well-defined
- [ ] **API types** - External data structures typed
- [ ] **Utility types** - Reusable type helpers
- [ ] **Type guards** - Runtime type checking where needed

### 🎨 Code Quality

#### Complexity
- [ ] **Cyclomatic complexity** - Functions < 15 complexity
- [ ] **Cognitive complexity** - Easy to understand at first glance
- [ ] **Function length** - Functions < 50 lines
- [ ] **Class size** - Classes < 300 lines
- [ ] **File size** - Files < 500 lines

#### Naming
- [ ] **Descriptive names** - Names explain intent
- [ ] **Consistent naming** - Same concept = same name throughout
- [ ] **No abbreviations** - Avoid unclear shortened names
- [ ] **Domain terms** - Uses established game development terminology

```typescript
// ❌ Bad
let p1, p2;
function mov(obj: GameEntity, dx: number, dy: number) {}

// ✅ Good
let playerEntity, enemyEntity;
function moveEntity(entity: Entity, deltaX: number, deltaY: number) {}
```

#### Comments and Documentation
- [ ] **JSDoc** - Public API documented
- [ ] **Why not what** - Explains reasoning, not implementation
- [ ] **Complex algorithms** - Well-documented
- [ ] **Trade-offs** - Documented in larger changes

### 🧪 Testing

#### Test Coverage
- [ ] **Unit tests** - All business logic tested
- [ ] **Integration tests** - System interactions tested
- [ ] **Critical paths** - Game-winning/losing scenarios covered
- [ ] **Edge cases** - Boundary conditions tested

#### Test Quality
- [ ] **AAA pattern** - Arrange, Act, Assert structure
- [ ] **Descriptive names** - Test names explain scenario
- [ ] **No test logic** - Tests are simple, declarative
- [ ] **Isolated** - Tests don't depend on each other

```typescript
// ✅ Good
describe('CollisionSystem', () => {
  it('should detect collision between overlapping entities', () => {
    const entityA = createEntity({ x: 0, y: 0, width: 10, height: 10 });
    const entityB = createEntity({ x: 5, y: 5, width: 10, height: 10 });
    const system = new CollisionSystem();

    const collisions = system.detect([entityA, entityB]);

    expect(collisions).toHaveLength(1);
    expect(collisions[0]).toEqual({ entityA, entityB });
  });
});
```

### ⚡ Performance

#### Game Performance
- [ ] **No unnecessary allocations** - Reuse objects where possible
- [ ] **Avoid deep copying** - Pass references when safe
- [ ] **Efficient algorithms** - O(n) over O(n²) where applicable
- [ ] **Caching** - Memoize expensive calculations

#### Memory
- [ ] **No memory leaks** - All event listeners removed
- [ ] **Proper disposal** - Resources cleaned up
- [ ] **Weak references** - Used for caches/maps
- [ ] **Garbage collection** - Minimize GC pressure

### 🔐 Security

#### Input Validation
- [ ] **User input** - All user data validated
- [ ] **External data** - API responses typed and validated
- [ ] **Range checks** - Values within expected bounds
- [ ] **Type guards** - Runtime checks for external data

#### Safe Operations
- [ ] **No eval** - No dynamic code execution
- [ ] **No innerHTML** - Safe DOM manipulation
- [ ] **Sanitization** - Data sanitized before use
- [ ] **Error handling** - Errors don't leak sensitive info

### 📱 Browser Compatibility

#### Standards
- [ ] **ES2020+ features** - Modern JavaScript features
- [ ] **Web APIs** - Browser APIs used are well-supported
- [ ] **Polyfills** - Any missing functionality has polyfills
- [ ] **Graceful degradation** - Works on older browsers

### 🔄 Refactoring Considerations

#### Extensibility
- [ ] **Open/Closed** - Open for extension, closed for modification
- [ ] **Plugin architecture** - Game systems support plugins
- [ ] **Event system** - Loosely coupled via events
- [ ] **Configuration-driven** - Behavior via config, not code

#### Maintainability
- [ ] **DRY** - No duplicate code
- [ ] **Consistent patterns** - Similar code uses similar patterns
- [ ] **Predictable structure** - Code organization follows conventions
- [ ] **Easy to test** - Code testable in isolation

## Review Workflow

### For Reviewers
1. **Understand the change** - Read PR description and context
2. **Check architecture first** - Before nitpicking style
3. **Ask questions** - Don't assume; seek clarification
4. **Be constructive** - Suggest improvements, explain reasoning
5. **Approve when ready** - All checklist items addressed

### For Authors
1. **Self-review** - Use this checklist before requesting review
2. **Provide context** - Explain rationale for architectural decisions
3. **Respond promptly** - Address feedback quickly
4. **Learn from feedback** - Understand and internalize suggestions
5. **Update checklist** - Note items that need attention in future

## Escalation

### Must-Fix Issues
- Architectural violations
- Security vulnerabilities
- Performance regressions
- Breaking TypeScript strict checks
- Failing tests

### Discussion Topics
- Alternative architectural patterns
- Performance optimization strategies
- Refactoring opportunities
- Test coverage gaps

### Nice-to-Have
- Style improvements
- Naming consistency
- Documentation additions
- Minor optimizations

## Resources

- [Clean Architecture](https://8thlight.com/blog/uncle-bob/2012/08/13/the-clean-architecture.html)
- [Game Programming Patterns](https://gameprogrammingpatterns.com/)
- [SOLID Principles](https://en.wikipedia.org/wiki/SOLID)
- [TypeScript Deep Dive - Strict Mode](https://basarat.gitbook.io/typescript/intro-1/strict)
