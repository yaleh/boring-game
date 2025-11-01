# Troubleshooting Guide

**Version:** 1.0
**Last Updated:** 2025-10-31

## Table of Contents

1. [Common Issues](#common-issues)
2. [Build Problems](#build-problems)
3. [Runtime Errors](#runtime-errors)
4. [Performance Issues](#performance-issues)
5. [Development Environment](#development-environment)
6. [Testing Issues](#testing-issues)
7. [Debugging Techniques](#debugging-techniques)

---

## Common Issues

### 1. Dev Server Won't Start

**Symptoms:**
```
Error: Port 5173 is already in use
```

**Solutions:**

#### Check if port is in use
```bash
# Mac/Linux
lsof -i :5173

# Windows
netstat -ano | findstr :5173
```

#### Kill process using port
```bash
# Mac/Linux
kill -9 <PID>

# Windows
taskkill /PID <PID> /F
```

#### Use different port
```bash
npm run dev -- --port 3000
```

#### Check for zombie processes
```bash
ps aux | grep vite
killall node
npm run dev
```

---

### 2. Module Not Found Errors

**Symptoms:**
```
Cannot resolve module '@engine/core/GameEngine'
```

**Solutions:**

#### Check TypeScript path mapping
```json
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"],
      "@engine/*": ["src/engine/*"]
    }
  }
}
```

#### Check Vite alias configuration
```typescript
// vite.config.ts
export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@engine': resolve(__dirname, 'src/engine')
    }
  }
});
```

#### Clear TypeScript cache
```bash
rm -rf node_modules/.cache
```

#### Restart TypeScript server
In VS Code:
1. Open Command Palette (`Ctrl/Cmd + Shift + P`)
2. Run "TypeScript: Restart TS Server"

---

### 3. Hot Module Replacement Not Working

**Symptoms:**
Changes to files don't trigger auto-reload

**Solutions:**

#### Check HMR configuration
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [
    svelte({
      hot: true
    })
  ],
  server: {
    hmr: {
      port: 24678
    }
  }
});
```

#### Disable browser cache
```bash
# Chrome DevTools
# 1. Open DevTools
# 2. Right-click refresh button
# 3. Select "Empty Cache and Hard Reload"
```

#### Check for syntax errors
```bash
# Check console for errors
npm run dev
```

---

### 4. TypeScript Compilation Errors

**Symptoms:**
```
Type 'unknown' is not assignable to type 'GameState'
```

**Solutions:**

#### Add type guards
```typescript
// Before
function processData(data: unknown): void {
  console.log(data.moves); // Error!
}

// After
function processData(data: unknown): void {
  if (isGameState(data)) {
    console.log(data.moves); // OK!
  }
}

function isGameState(obj: unknown): obj is GameState {
  return obj !== null &&
    typeof obj === 'object' &&
    'moves' in obj &&
    typeof obj.moves === 'number';
}
```

#### Use type assertions (when sure)
```typescript
// Only use when you know the type
const state = data as GameState;
```

#### Disable noImplicitAny
```json
// tsconfig.json
{
  "compilerOptions": {
    "noImplicitAny": false
  }
}
```

---

## Build Problems

### 1. Build Fails with Out of Memory

**Symptoms:**
```
FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed
```

**Solutions:**

#### Increase Node.js memory limit
```bash
NODE_OPTIONS="--max-old-space-size=4096" npm run build
```

#### Build with incremental compilation
```bash
npm run build -- --mode development
```

#### Clear build cache
```bash
rm -rf dist
rm -rf node_modules/.cache
npm run build
```

---

### 2. Bundle Size Too Large

**Symptoms:**
```
Bundle size 2.5MB exceeds 500KB budget
```

**Solutions:**

#### Analyze bundle
```bash
npm run analyze
```

#### Check for large dependencies
```bash
# Check bundle analyzer output
# Look for:
# - moment.js (use date-fns instead)
# - lodash (use specific imports)
# - Full library imports (use tree shaking)
```

#### Fix tree shaking
```typescript
// Bad
import * as _ from 'lodash';
_.chunk([1, 2, 3], 2);

// Good
import { chunk } from 'lodash/chunk';
chunk([1, 2, 3], 2);
```

#### Use code splitting
```typescript
// Lazy load routes
const Game = () => import('./routes/Game.svelte');
```

---

### 3. Tree Shaking Not Working

**Symptoms:**
Unused code included in bundle

**Solutions:**

#### Check ES module imports
```typescript
// Bad: CommonJS syntax
const { chunk } = require('lodash');

// Good: ES modules
import { chunk } from 'lodash/chunk';
```

#### Configure Rollup
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      treeshake: {
        moduleSideEffects: false,
        propertyReadSideEffects: false
      }
    }
  }
});
```

---

### 4. CSS Not Extracting

**Symptoms:**
Styles not applied in production build

**Solutions:**

#### Check CSS extraction config
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    cssCodeSplit: true,
    cssMinify: true
  }
});
```

#### Ensure styles are in component
```svelte
<!-- Good -->
<style>
  .component { color: red; }
</style>

<!-- Bad: Inline styles -->
<div style="color: red;"></div>
```

---

## Runtime Errors

### 1. Game State Not Updating

**Symptoms:**
UI doesn't reflect state changes

**Solutions:**

#### Check store subscription
```typescript
// Ensure you're subscribing to changes
const unsubscribe = gameStore.subscribe((state) => {
  console.log('State changed:', state);
  // Update UI
});

// Clean up
onDestroy(() => {
  unsubscribe();
});
```

#### Check for mutations
```typescript
// Bad: Mutating state
gameStore.update((state) => {
  state.moves++; // This won't trigger updates!
  return state;
});

// Good: Immutable updates
gameStore.update((state) => ({
  ...state,
  moves: state.moves + 1
}));
```

#### Check derived stores
```typescript
// Ensure derived stores are properly defined
const canUndo = derived(
  gameStore,
  ($game) => $game.moveHistory.length > 0
);
```

---

### 2. Persistence Not Saving

**Symptoms:**
Game state not persisting across sessions

**Solutions:**

#### Check storage availability
```typescript
if (typeof localStorage === 'undefined') {
  console.warn('localStorage not available');
  return;
}
```

#### Handle quota exceeded
```typescript
try {
  await manager.saveGameState(state);
} catch (error) {
  if (error.name === 'QuotaExceededError') {
    // Clear old data
    await manager.clear();
    await manager.saveGameState(state);
  }
}
```

#### Check schema version
```typescript
// Ensure versions match
const currentVersion = 1;
const data = await manager.loadGameState();
if (data.schemaVersion !== currentVersion) {
  // Migrate data
  const migrated = await migrate(data);
  await manager.saveGameState(migrated);
}
```

---

### 3. Animation Stuttering

**Symptoms:**
Janky animations, dropped frames

**Solutions:**

#### Use requestAnimationFrame
```typescript
function animate() {
  requestAnimationFrame(animate);
  update();
}
```

#### Use CSS transforms
```css
/* Good: GPU-accelerated */
.tile {
  transform: translate3d(0, 0, 0);
}

/* Bad: Causes layout */
.tile {
  left: 100px;
  top: 100px;
}
```

#### Check animation budget
```typescript
// 60fps = 16.67ms per frame
const frameStart = performance.now();
performAnimation();
const frameTime = performance.now() - frameStart;

if (frameTime > 16.67) {
  console.warn(`Frame took ${frameTime}ms (budget: 16.67ms)`);
}
```

---

### 4. Event Listeners Not Firing

**Symptoms:**
Click handlers, custom events not working

**Solutions:**

#### Check event propagation
```typescript
function handleClick(event: MouseEvent) {
  event.stopPropagation(); // Check if this is needed
  // ...
}
```

#### Ensure proper event binding
```svelte
<!-- Good -->
<Button on:click={handleClick}>Play</Button>

<!-- Bad: Incorrect syntax -->
<Button onClick={handleClick}>Play</Button>
```

#### Check event emitter setup
```typescript
// Ensure listeners are added
engine.eventEmitter.on('game:move', (state) => {
  console.log('Move event received');
});

// Check if events are being emitted
engine.eventEmitter.emit('game:move', state);
```

---

## Performance Issues

### 1. High CPU Usage

**Symptoms:**
Browser tab uses 50%+ CPU

**Solutions:**

#### Profile to find hotspots
```typescript
console.time('operation');
performOperation();
console.timeEnd('operation');
```

#### Use Chrome DevTools Performance tab
1. Open DevTools (F12)
2. Go to Performance tab
3. Record while performing action
4. Analyze flame chart

#### Throttle expensive operations
```typescript
function throttle(func, limit) {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  }
}
```

---

### 2. Memory Leaks

**Symptoms:**
Memory usage grows over time, tab becomes slow

**Solutions:**

#### Clean up event listeners
```svelte
<script>
  import { onMount, onDestroy } from 'svelte';

  let listener;

  onMount(() => {
    listener = (e) => console.log(e);
    window.addEventListener('resize', listener);
  });

  onDestroy(() => {
    window.removeEventListener('resize', listener);
  });
</script>
```

#### Clear timers
```svelte
<script>
  import { onMount, onDestroy } from 'svelte';

  let interval;

  onMount(() => {
    interval = setInterval(() => {
      // Update
    }, 100);
  });

  onDestroy(() => {
    clearInterval(interval);
  });
</script>
```

#### Check for global references
```typescript
// Bad: Prevents garbage collection
window.gameState = state;

// Good: Use local references
const gameState = createState();
```

---

### 3. Poor Lighthouse Scores

**Symptoms:**
Lighthouse performance score < 90

**Solutions:**

#### Check for render-blocking resources
```html
<!-- Good: Async loading -->
<script src="analytics.js" async></script>

<!-- Bad: Blocking script -->
<script src="analytics.js"></script>
```

#### Optimize images
```html
<!-- Good: Compressed and sized -->
<img src="image.webp" width="400" height="300" loading="lazy">

<!-- Bad: Large image -->
<img src="image.jpg">
```

#### Minimize JavaScript
```typescript
// Remove console.logs in production
// Use code splitting
// Remove unused code
```

---

## Development Environment

### 1. VS Code Svelte Extension Not Working

**Symptoms:**
No syntax highlighting, errors not shown

**Solutions:**

#### Reinstall extension
```bash
# Uninstall and reinstall
code --disable-extensions
```

#### Check VS Code settings
```json
// .vscode/settings.json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "svelte.enable-ts-plugin": true
}
```

#### Restart TypeScript server
1. Command Palette (`Ctrl/Cmd + Shift + P`)
2. "TypeScript: Restart TS Server"

---

### 2. ESLint Not Working

**Symptoms:**
No linting errors shown

**Solutions:**

#### Check ESLint configuration
```bash
npx eslint --print-config src/file.ts
```

#### Reinstall dependencies
```bash
rm -rf node_modules
npm install
```

#### Check file associations
```json
// .vscode/settings.json
{
  "eslint.validate": [
    "javascript",
    "svelte"
  ]
}
```

---

### 3. Prettier Not Formatting

**Symptoms:**
Code not auto-formatting on save

**Solutions:**

#### Check Prettier configuration
```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100
}
```

#### Configure VS Code
```json
// .vscode/settings.json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode"
}
```

#### Format manually
```bash
npm run format
```

---

### 4. Git Issues

**Symptoms:**
Pre-commit hooks not running

**Solutions:**

#### Reinstall Husky
```bash
npm run prepare
```

#### Check Husky installation
```bash
ls -la .husky
```

#### Run hooks manually
```bash
npx lint-staged
```

---

## Testing Issues

### 1. Tests Failing Intermittently

**Symptoms:**
Tests pass sometimes, fail other times

**Solutions:**

#### Fix test isolation
```typescript
// Ensure each test is independent
beforeEach(() => {
  // Reset state
});

afterEach(() => {
  // Clean up
});
```

#### Use fake timers
```typescript
// Control time in tests
vi.useFakeTimers();

test('timer works', () => {
  const callback = vi.fn();
  setTimeout(callback, 1000);
  vi.advanceTimersByTime(1000);
  expect(callback).toHaveBeenCalled();
});

vi.useRealTimers();
```

#### Mock async operations
```typescript
// Mock fetch
global.fetch = vi.fn();
```

---

### 2. Component Tests Failing

**Symptoms:**
Cannot mount components in tests

**Solutions:**

#### Check test setup
```typescript
// src/test/setup.ts
import '@testing-library/jest-dom';

// Configure Testing Library
```

#### Use proper async tests
```typescript
test('component renders', async () => {
  render(Component, { props: { ... } });
  await waitFor(() => {
    expect(screen.getByText('Expected')).toBeInTheDocument();
  });
});
```

#### Mock external dependencies
```typescript
vi.mock('@stores/gameStore', () => ({
  gameStore: {
    subscribe: vi.fn(),
    update: vi.fn()
  }
}));
```

---

### 3. Coverage Reports Inaccurate

**Symptoms:**
Coverage doesn't match actual test coverage

**Solutions:**

#### Run tests with coverage
```bash
npm run test:coverage
```

#### Check threshold configuration
```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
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

#### Clear coverage cache
```bash
rm -rf coverage
npm run test:coverage
```

---

## Debugging Techniques

### 1. Console Debugging

```typescript
// Debug variables
console.log('State:', state);
console.table(arrayData);
console.group('Game Flow');
console.log('Step 1');
console.log('Step 2');
console.groupEnd();

// Debug with context
console.log('%c Debug message', 'color: blue; font-size: 20px');

// Trace execution
console.trace('Called from here');
```

---

### 2. Browser DevTools

#### Console
- Use `console.log`, `console.error`, `console.warn`
- Use `debugger` to pause execution
- Inspect variables in Sources tab

#### Network
- Check if resources load correctly
- Monitor API calls
- Check response times

#### Performance
- Record performance while performing action
- Identify slow functions
- Check for memory leaks

#### Application
- Check localStorage/sessionStorage
- Inspect cookies
- Check service workers

---

### 3. Source Maps

```typescript
// Enable source maps in development
export default defineConfig({
  build: {
    sourcemap: true
  },
  server: {
    sourcemap: true
  }
});
```

This allows you to debug the original TypeScript/Svelte code in the browser.

---

### 4. Reactivity Debugging

```svelte
<script>
  // Debug reactive statements
  $: console.log('Reactive update:', value);

  // Debug derived stores
  const derived = derived(store, ($store) => {
    console.log('Derived update:', $store);
    return $store.value * 2;
  });
</script>
```

---

### 5. Performance Debugging

```typescript
// Mark performance points
performance.mark('start-operation');
performOperation();
performance.mark('end-operation');
performance.measure('operation', 'start-operation', 'end-operation');

const measure = performance.getEntriesByName('operation')[0];
console.log(`Operation took ${measure.duration}ms`);
```

---

## Getting Help

### Self-Service Steps

1. **Check this guide** - Most common issues documented
2. **Check console errors** - Browser and terminal
3. **Review logs** - Build output, test output
4. **Search documentation** - ADRs, API reference
5. **Run diagnostics** - `npm run doctor` (if available)

### Report Issues

When reporting an issue, include:

1. **Error message** - Full error text
2. **Steps to reproduce** - Exact steps
3. **Expected behavior** - What should happen
4. **Actual behavior** - What actually happened
5. **Environment**:
   - Node version (`node --version`)
   - OS
   - Browser
6. **Logs** - Relevant console output

### Useful Commands

```bash
# Health check
npm doctor

# Clean install
rm -rf node_modules package-lock.json
npm install

# Clear all caches
npm run clean

# Rebuild everything
npm run rebuild

# Check dependencies
npm audit
npm outdated

# Check TypeScript
npm run type-check

# Lint code
npm run lint

# Test everything
npm test
npm run test:e2e
npm run test:coverage

# Build and analyze
npm run build
npm run analyze
```

---

## Prevention Tips

1. **Keep dependencies updated**
   ```bash
   npm update
   ```

2. **Run checks before committing**
   ```bash
   npm run lint
   npm run type-check
   npm test
   ```

3. **Follow the development workflow**
   - Don't skip tests
   - Review your own code first
   - Use linters and formatters

4. **Document your changes**
   - Update ADRs when changing architecture
   - Comment complex logic
   - Write meaningful commit messages

5. **Monitor performance**
   - Use Lighthouse regularly
   - Check bundle size before merging
   - Profile when adding features

---

**Last Updated:** 2025-10-31
**Version:** 1.0
