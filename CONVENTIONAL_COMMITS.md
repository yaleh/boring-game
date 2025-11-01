# Conventional Commits Specification

## Overview
This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification for standardizing commit messages. This ensures clear commit history, automated changelog generation, and semantic versioning.

## Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

## Commit Types

### feat
A new feature for the game.

**Examples:**
- `feat(engine): add collision detection system`
- `feat(animation): implement tweening for sprite movements`
- `feat(components): create new puzzle piece component`

### fix
A bug fix for the game.

**Examples:**
- `fix(engine): resolve memory leak in entity pool`
- `fix(animation): fix sprite position calculation bug`
- `fix(components): correct grid rendering issue`

### docs
Documentation only changes.

**Examples:**
- `docs(readme): update installation instructions`
- `docs(api): add JSDoc to game engine methods`
- `docs(contributing): add coding standards guide`

### style
Changes that don't affect code meaning (formatting, whitespace, etc.).

**Examples:**
- `style(engine): format code with Prettier`
- `style(components): fix indentation in Svelte files`

### refactor
A code change that neither fixes a bug nor adds a feature.

**Examples:**
- `refactor(engine): simplify entity update loop`
- `refactor(animation): extract common tween functions`
- `refactor(stores): reorganize game state structure`

### perf
A code change that improves performance.

**Examples:**
- `perf(engine): optimize collision detection with spatial partitioning`
- `perf(rendering): add canvas caching for static elements`

### test
Adding missing tests or correcting existing tests.

**Examples:**
- `test(engine): add unit tests for collision detection`
- `test(animation): add integration tests for animation system`

### chore
Changes to build process, tooling, or auxiliary tools.

**Examples:**
- `chore(deps): update TypeScript to 5.0`
- `chore(ci): add test automation workflow`
- `chore(build): update Vite configuration`

### ci
Changes to CI configuration files and scripts.

**Examples:**
- `ci(github): add build workflow`
- `ci(tests): configure test environment`

### build
Changes that affect the build system or dependencies.

**Examples:**
- `build(vite): add new bundler plugin`
- `build(deps): upgrade Svelte to v4`

### revert
Reverts a previous commit.

**Example:**
- `revert: feat(engine): add collision detection`
- (This reverts commit abc123...)

## Scopes

Scopes should reflect the project architecture:

- **engine**: Game engine and core logic
- **animation**: Animation and tweening system
- **persistence**: Data storage and retrieval
- **components**: Svelte components
- **stores**: State management (Svelte stores)
- **ui**: User interface elements
- **physics**: Physics calculations
- **audio**: Sound system
- **input**: Input handling
- **render**: Rendering system
- **test**: Testing infrastructure
- **docs**: Documentation
- **build**: Build system
- **deps**: Dependencies

## Best Practices

### Write Imperative Messages
```
✅ feat(engine): add collision detection
❌ feat(engine): added collision detection
❌ feat(engine): adding collision detection
```

### Keep Subject Line Under 50 Characters
```
✅ feat(engine): add collision detection system
✅ fix(animation): resolve sprite rendering issue
❌ feat(engine): added a comprehensive collision detection system for better gameplay experience
```

### Use Sentence Case for Body
```
✅ Add collision detection system to engine.

This implementation uses spatial partitioning to improve
performance in complex game scenarios.

Closes #123
```

### Explain "What" and "Why", Not "How"
```
✅ refactor(engine): simplify entity update loop

The previous implementation was difficult to maintain
and understand. This refactor improves readability.

❌ refactor: change update loop from for to while
```

## Examples

### Feature
```
feat(engine): implement A* pathfinding algorithm

- Add pathfinding node structure
- Implement heuristic calculation
- Support dynamic obstacle avoidance

Closes #45
```

### Bug Fix
```
fix(animation): resolve sprite position inconsistency

Sprite positions were incorrectly calculated when object
scale was not 1.0, causing visual glitches.

Fixes #67
```

### Refactor
```
refactor(animation): extract reusable tween functions

This refactor moves common tweening logic into a shared
utility module, reducing code duplication by 30%.
```

### Breaking Change
```
refactor(engine)!: remove deprecated entity API

The old entity API has been replaced with a more type-safe
alternative. Update code to use EntityV2.

BREAKING CHANGE: Entity.create() is now EntityV2.create()
```

## Commit Message Validation

Commit messages are automatically validated by Husky pre-commit hooks. To bypass checks for special commits (merges, etc.), use:

```bash
git commit --no-verify -m "merge: branch feature/game-loop"
```

## Resources

- [Conventional Commits Specification](https://www.conventionalcommits.org/)
- [Semantic Versioning](https://semver.org/)
- [Keep a Changelog](https://keepachangelog.com/)
