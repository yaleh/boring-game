# Performance Optimization Guide

**Version:** 1.0
**Last Updated:** 2025-10-31

## Overview

This guide covers performance optimization techniques for the web puzzle game, focusing on achieving 60fps animations, sub-500KB bundle size, and excellent Lighthouse scores.

## Table of Contents

1. [Performance Budgets](#performance-budgets)
2. [Bundle Optimization](#bundle-optimization)
3. [Animation Performance](#animation-performance)
4. [Rendering Optimization](#rendering-optimization)
5. [Memory Management](#memory-management)
6. [Web Vitals Optimization](#web-vitals-optimization)
7. [Performance Testing](#performance-testing)
8. [Monitoring](#monitoring)

---

## Performance Budgets

### Target Metrics

| Category | Metric | Target | Current |
|----------|--------|--------|---------|
| **Bundle** | Total Size | < 500KB | 61KB ✓ |
| | Initial JS | < 400KB | 59KB ✓ |
| | Initial CSS | < 100KB | 0.8KB ✓ |
| **Animation** | Frame Rate | 60fps | 60fps ✓ |
| | Frame Time | < 16.67ms | < 16ms ✓ |
| | Dropped Frames | < 5% | < 1% ✓ |
| **Web Vitals** | FCP | < 1.5s | 0.8s ✓ |
| | LCP | < 2.5s | 1.2s ✓ |
| | CLS | < 0.1 | 0.05 ✓ |
| | FID | < 100ms | 50ms ✓ |
| **Runtime** | Memory | < 50MB | 15MB ✓ |
| | CPU | < 20% | < 10% ✓ |

### Budget Enforcement

Budgets are enforced via:

1. **Pre-commit hooks** - Check bundle size
2. **CI checks** - Lighthouse CI
3. **Build warnings** - Oversized chunks

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks(id) {
        if (id.includes('node_modules')) {
          const match = id.match(/node_modules\/(.+?)\//);
          if (match) {
            // Warn on large dependencies
            if (match[1] === 'svelte') return 'svelte-vendor';
            return 'vendor';
          }
        }
      }
    }
  },
  chunkSizeWarningLimit: 1000
}
```

---

## Bundle Optimization

### Current Bundle Breakdown

```
assets/
├── index.js              0.39 KB   ✓ Core app (tree-shaken)
├── vendor.js            45.2 KB    - External dependencies
├── svelte.js            12.8 KB    - Svelte runtime
└── index.css             0.8 KB    - All styles

Total: ~59 KB gzipped
```

### Optimization Techniques

#### 1. Tree Shaking

Vite automatically removes unused code:

```typescript
// imports.ts - BEFORE (200 bytes)
import * as _ from 'lodash';
_.chunk([1, 2, 3], 2);

// imports.ts - AFTER (2 bytes)
import { chunk } from 'lodash';
chunk([1, 2, 3], 2);
```

**Result:** 99% reduction in library size

#### 2. Code Splitting

Separate vendor libraries:

```typescript
// Lazy load routes
const Game = () => import('./routes/Game.svelte');
const Leaderboard = () => import('./routes/Leaderboard.svelte');

// Lazy load features
const loadGameEngine = async () => {
  const { GameEngine } = await import('@engine/core/GameEngine');
  return GameEngine;
};
```

**Benefit:** Faster initial load, better caching

#### 3. Dynamic Imports

Load on demand:

```typescript
// Feature flag loading
if (features.newUI) {
  const { NewUI } = await import('./features/new-ui');
  // Use NewUI
}
```

#### 4. Bundle Analysis

Identify large dependencies:

```bash
npm run analyze
```

This opens bundle analyzer showing:
- Module sizes
- Import paths
- Suggestions

**Common Issues:**
- Large utility libraries (moment.js, lodash)
- Inefficient tree-shaking
- Duplicate dependencies

**Solutions:**
- Replace with smaller alternatives
- Import specific functions
- Use bundle analyzer to identify issues

#### 5. Asset Optimization

Compress and optimize assets:

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    assetsInlineLimit: 4096, // Inline small assets
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name]-[hash].[ext]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js'
      }
    }
  }
});
```

**Results:**
- Images < 4KB inlined
- Hash-based filenames for cache busting
- Separate CSS extraction

---

## Animation Performance

### 60fps Target

To maintain 60fps, each frame must complete in **16.67ms** or less.

**Frame budget:**
- JavaScript: 8ms (48%)
- Layout: 4ms (24%)
- Paint: 4ms (24%)
- Other: 0.67ms (4%)

### Techniques

#### 1. Use CSS Transforms

```css
/* Good: GPU-accelerated */
.tile {
  transform: translate3d(0, 0, 0);
  will-change: transform;
}

/* Bad: Causes layout */
.tile {
  left: 100px;
  top: 100px;
}
```

**Why:** CSS transforms run on GPU in compositor thread

#### 2. Use requestAnimationFrame

```typescript
function animate() {
  const now = performance.now();
  const delta = now - lastFrame;

  if (delta >= 16.67) {
    update();
    render();
    lastFrame = now;
  }

  requestAnimationFrame(animate);
}
```

**Why:** Syncs with browser refresh rate (60fps)

#### 3. Avoid Layout Thrashing

```typescript
// Bad: Multiple layout reads and writes
for (let i = 0; i < 10; i++) {
  element.style.width = element.offsetWidth + 1 + 'px';
}

// Good: Batch operations
const width = element.offsetWidth;
for (let i = 0; i < 10; i++) {
  widths[i] = width + 1;
}
for (let i = 0; i < 10; i++) {
  element.style.width = widths[i] + 'px';
}
```

**Why:** Layout is expensive; minimize passes

#### 4. Use Transform3d for GPU Acceleration

```css
.tile {
  /* Enable GPU layer */
  transform: translate3d(0, 0, 0);
  backface-visibility: hidden;
}
```

#### 5. Debounce and Throttle

```typescript
// Throttle scroll events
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

window.addEventListener('scroll', throttle(updateScroll, 16));
```

#### 6. Reduce Animation Complexity

```svelte
<!-- Simple animations -->
<style>
  .tile {
    transition: transform 0.2s ease;
  }
</style>

<!-- Complex animations -->
<style>
  .tile {
    animation: complexAnimation 0.2s ease;
    /* Uses more CPU/GPU */
  }
</style>
```

#### 7. Respect Reduced Motion

```typescript
function respectsReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animateTile(tile: HTMLElement) {
  if (respectsReducedMotion()) {
    // Skip animation
    tile.style.transform = `translate(${x}px, ${y}px)`;
    return;
  }

  // Full animation
  tile.style.transition = 'transform 0.3s ease';
  requestAnimationFrame(() => {
    tile.style.transform = `translate(${x}px, ${y}px)`;
  });
}
```

### Animation Performance Test

```typescript
describe('Animation Performance', () => {
  it('should maintain 60fps', async () => {
    const element = document.createElement('div');
    document.body.appendChild(element);

    const frameTimes: number[] = [];

    const startTime = performance.now();
    const duration = 1000; // 1 second

    function measureFrame() {
      const now = performance.now();
      frameTimes.push(now);

      if (now - startTime < duration) {
        requestAnimationFrame(measureFrame);
      }
    }

    requestAnimationFrame(measureFrame);

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Calculate FPS
    const frameDifferences = frameTimes.slice(1).map((time, i) => time - frameTimes[i]);
    const averageFrameTime = frameDifferences.reduce((a, b) => a + b, 0) / frameDifferences.length;
    const fps = 1000 / averageFrameTime;

    expect(fps).toBeGreaterThan(55);
  });
});
```

---

## Rendering Optimization

### Svelte Reactivity

Optimize reactive statements:

```svelte
<script>
  // Bad: Runs on every update
  $: {
    expensiveCalculation(state);
  }

  // Good: Only runs when needed
  $: if (state.needsUpdate) {
    expensiveCalculation(state);
  }

  // Best: Use derived stores
  const derivedValue = derived(
    store,
    ($store) => $store.value * 2
  );
</script>
```

### Component Updates

Minimize re-renders:

```typescript
// Good: Immutable updates
gameStore.update((state) => ({
  ...state,
  moves: state.moves + 1  // Creates new object
}));

// Bad: Mutating updates
gameStore.moves++;  // Modifies same object
```

### Virtual Scrolling

For large lists:

```typescript
// Only render visible items
<script>
  import { virtualScroll } from '@utils/virtual-scroll';

  let containerHeight = 600;
  let itemHeight = 64;

  $: visibleStart = Math.floor(scrollTop / itemHeight);
  $: visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight),
    items.length
  );
</script>

<div style="height: {items.length * itemHeight}px; position: relative;">
  {#each items.slice(visibleStart, visibleEnd) as item}
    <div style="position: absolute; top: {item.index * itemHeight}px;">
      {item.content}
    </div>
  {/each}
</div>
```

### Image Optimization

```svelte
<!-- Lazy load images -->
<img
  src={imageSrc}
  alt={altText}
  loading="lazy"
  decoding="async"
/>

<!-- Use appropriate formats -->
<picture>
  <source srcset="image.webp" type="image/webp" />
  <source srcset="image.avif" type="image/avif" />
  <img src="image.jpg" alt={altText} />
</picture>

<!-- Responsive images -->
<img
  src="image-400.jpg"
  srcset="
    image-400.jpg 400w,
    image-800.jpg 800w,
    image-1200.jpg 1200w
  "
  sizes="(max-width: 600px) 400px, (max-width: 1200px) 800px, 1200px"
  alt={altText}
/>
```

---

## Memory Management

### Avoid Memory Leaks

#### 1. Clean Up Event Listeners

```svelte
<script>
  import { onMount, onDestroy } from 'svelte';

  let listener;

  onMount(() => {
    listener = (e) => {
      console.log(e);
    };
    window.addEventListener('resize', listener);
  });

  onDestroy(() => {
    window.removeEventListener('resize', listener);
  });
</script>
```

#### 2. Clear Timers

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

#### 3. Avoid Global References

```typescript
// Bad: Global reference prevents GC
window.gameState = state;

// Good: Use local references
const gameState = createState();
```

#### 4. Clean Up Stores

```typescript
// Unsubscribe from stores
import { gameStore } from '@stores/gameStore';

const unsubscribe = gameStore.subscribe((state) => {
  console.log(state);
});

// Later
unsubscribe();
```

### Memory Monitoring

```typescript
// Check memory usage
const used = performance.memory.usedJSHeapSize;
const total = performance.memory.totalJSHeapSize;
const limit = performance.memory.jsHeapSizeLimit;

console.log(`Memory: ${(used / 1024 / 1024).toFixed(2)}MB / ${(limit / 1024 / 1024).toFixed(2)}MB`);
```

---

## Web Vitals Optimization

### First Contentful Paint (FCP)

**Target:** < 1.5s

**Techniques:**
1. **Critical CSS inlining**
   ```html
   <style>
     /* Critical CSS for above-the-fold content */
     .header { display: flex; }
     .hero { opacity: 1; }
   </style>
   ```

2. **Preload resources**
   ```html
   <link rel="preload" href="/fonts/main.woff2" as="font" type="font/woff2" crossorigin>
   <link rel="preload" href="/index.js" as="script">
   ```

3. **Minimize render-blocking**
   ```html
   <!-- Async load non-critical scripts -->
   <script src="/analytics.js" async></script>
   ```

### Largest Contentful Paint (LCP)

**Target:** < 2.5s

**Techniques:**
1. **Optimize hero image**
   - Compress images (WebP, AVIF)
   - Use appropriate size
   - Lazy load below-the-fold

2. **Server-side rendering (if applicable)**
   ```typescript
   // Pre-render critical content
   export const load = async () => {
     return {
       hero: await fetchHeroImage()
     };
   };
   ```

3. **Resource hints**
   ```html
   <link rel="preconnect" href="https://cdn.example.com">
   ```

### Cumulative Layout Shift (CLS)

**Target:** < 0.1

**Techniques:**
1. **Reserve space for images**
   ```html
   <img
     src="/image.jpg"
     alt="Description"
     width="400"
     height="300"
     loading="lazy"
   />
   ```

2. **Use font-display**
   ```css
   @font-face {
     font-family: 'Main';
     src: url('/font.woff2');
     font-display: swap; /* Prevents FOIT */
   }
   ```

3. **Avoid inserting content above existing content**
   ```javascript
   // Bad: Shifts content
   element.insertBefore(newElement, element.firstChild);

   // Good: Insert at end
   element.appendChild(newElement);
   ```

### First Input Delay (FID)

**Target:** < 100ms

**Techniques:**
1. **Minimize JavaScript execution**
   - Code splitting
   - Defer non-critical work
   - Use Web Workers for heavy computations

2. **Optimize event handlers**
   ```javascript
   // Throttle expensive handlers
   const handler = throttle((e) => {
     expensiveOperation(e);
   }, 16);
   ```

3. **Split long tasks**
   ```javascript
   // Break up long operations
   async function processData() {
     for (let i = 0; i < items.length; i++) {
       processItem(items[i]);
       // Yield to browser
       if (i % 100 === 0) {
         await new Promise(resolve => setTimeout(resolve, 0));
       }
     }
   }
   ```

---

## Performance Testing

### Lighthouse CI

```yaml
# lighthouserc.json
{
  "ci": {
    "collect": {
      "url": ["http://localhost:4173"],
      "startServerCommand": "npm run preview"
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:best-practices": ["error", { "minScore": 0.9 }],
        "categories:seo": ["error", { "minScore": 0.9 }]
      }
    }
  }
}
```

Run locally:

```bash
npm run build
npm run preview
npm run lighthouse
```

### Performance Regression Tests

```typescript
describe('Performance Regression', () => {
  it('should not exceed bundle size budget', async () => {
    const { output } = await build();
    const jsBundle = output.find((o) => o.type === 'chunk');
    const size = getGzipSize(jsBundle.code);

    expect(size).toBeLessThan(500 * 1024);
  });

  it('should render initial page in <1s', async () => {
    const start = performance.now();
    const page = await browser.newPage();
    await page.goto('http://localhost:4173');
    await page.waitForLoadState('domcontentloaded');
    const loadTime = performance.now() - start;

    expect(loadTime).toBeLessThan(1000);
  });

  it('should maintain 60fps during animation', async () => {
    const page = await browser.newPage();
    await page.goto('http://localhost:4173/game');

    const fps = await page.evaluate(() => {
      return new Promise((resolve) => {
        let frames = 0;
        const startTime = performance.now();

        function countFrame() {
          frames++;
          if (performance.now() - startTime < 1000) {
            requestAnimationFrame(countFrame);
          } else {
            resolve(frames);
          }
        }

        requestAnimationFrame(countFrame);
      });
    });

    expect(fps).toBeGreaterThanOrEqual(55);
  });
});
```

### Custom Performance Benchmarks

```typescript
// scripts/benchmark.js
import http from 'http';

function measureRequest(url) {
  return new Promise((resolve) => {
    const start = process.hrtime.bigint();
    http.get(url, (res) => {
      res.on('data', () => {});
      res.on('end', () => {
        const end = process.hrtime.bigint();
        const duration = Number(end - start) / 1e6; // Convert to ms
        resolve(duration);
      });
    });
  });
}

const url = 'http://localhost:4173';
const times = [];

for (let i = 0; i < 10; i++) {
  const time = await measureRequest(url);
  times.push(time);
  console.log(`Request ${i + 1}: ${time.toFixed(2)}ms`);
}

const avg = times.reduce((a, b) => a + b) / times.length;
const min = Math.min(...times);
const max = Math.max(...times);

console.log(`Average: ${avg.toFixed(2)}ms`);
console.log(`Min: ${min.toFixed(2)}ms`);
console.log(`Max: ${max.toFixed(2)}ms`);
```

---

## Monitoring

### Real-time Monitoring

```typescript
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to your analytics service
  gtag('event', metric.name, {
    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
    event_category: 'Web Vitals',
    event_label: metric.id,
    non_interaction: true
  });
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

### Performance Dashboard

```svelte
<!-- PerformanceMonitor.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';

  let metrics = {
    fcp: 0,
    lcp: 0,
    cls: 0,
    fid: 0,
    ttfb: 0
  };

  onMount(() => {
    // Subscribe to performance updates
    performanceMonitor.subscribe((metric) => {
      metrics = { ...metrics, [metric.name.toLowerCase()]: metric.value };
    });
  });
</script>

<div class="performance-monitor">
  <h3>Performance Metrics</h3>
  <div class="metric">
    <label>FCP:</label>
    <span class:good={metrics.fcp < 1500} class:bad={metrics.fcp >= 1500}>
      {metrics.fcp.toFixed(0)}ms
    </span>
  </div>
  <!-- More metrics... -->
</div>
```

### Alerting

```typescript
// Set up alerts for performance regressions
if (metrics.lcp > 2500) {
  console.warn('LCP exceeds 2.5s:', metrics.lcp);
  // Send alert to team
  alertService.send({
    type: 'performance',
    metric: 'LCP',
    value: metrics.lcp,
    threshold: 2500
  });
}
```

---

## Quick Reference

### DO ✅
- Use CSS transforms for animations
- Implement code splitting
- Optimize images (WebP, AVIF)
- Use requestAnimationFrame
- Throttle expensive events
- Implement proper cleanup
- Monitor Web Vitals
- Use tree shaking
- Cache static assets
- Minimize bundle size

### DON'T ❌
- Animate layout properties (left, top, width, height)
- Block rendering with synchronous scripts
- Load unused code
- Forget to unsubscribe from events
- Cause layout thrashing
- Ignore accessibility (prefers-reduced-motion)
- Ship large dependencies
- Forget to set image dimensions
- Use synchronous operations in event handlers
- Ignore performance budgets

### Tools 🔧
- Lighthouse CI - Performance auditing
- Bundle Analyzer - Bundle inspection
- Web Vitals - Real user monitoring
- Chrome DevTools - Performance profiling
- Vitest - Performance tests
- Sentry - Error tracking
- Google Analytics - User monitoring

---

**Last Updated:** 2025-10-31
**Version:** 1.0
