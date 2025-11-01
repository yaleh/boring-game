# ADR-009: Performance Monitoring - Web Vitals & Lighthouse CI

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need a performance monitoring system that:
- Tracks Core Web Vitals
- Monitors bundle size
- Measures animation performance
- Tracks memory usage
- Provides regression detection
- Integrates with CI/CD
- Provides actionable insights

## Decision

We will implement a **comprehensive performance monitoring system**:

```
┌─────────────────────────────────────┐
│     Performance Monitoring          │
├─────────────────────────────────────┤
│  Real-time Metrics                  │
│  ├── Web Vitals Tracking            │
│  ├── Animation Performance          │
│  ├── Memory Usage                   │
│  └── Error Tracking                 │
├─────────────────────────────────────┤
│  CI Integration                     │
│  ├── Lighthouse CI                  │
│  ├── Bundle Analysis                │
│  ├── Performance Budgets            │
│  └── Regression Detection           │
├─────────────────────────────────────┤
│  Developer Tools                    │
│  ├── Performance Dashboard          │
│  ├── Performance Monitor Component  │
│  ├── Web Vitals Reporter            │
│  └── Bundle Size Checker            │
└─────────────────────────────────────┘
```

### Performance Budgets
- **Lighthouse Performance:** > 90
- **First Contentful Paint (FCP):** < 1.5s
- **Largest Contentful Paint (LCP):** < 2.5s
- **Cumulative Layout Shift (CLS):** < 0.1
- **First Input Delay (FID):** < 100ms
- **Bundle Size:** < 500KB gzipped
- **Memory Usage:** < 50MB

## Rationale

### Why Web Vitals?

1. **User-Centric Metrics** (Score: 5/5)
   - Based on real user experience
   - Google ranking factor
   - Measurable outcomes
   - Industry standard

2. **Actionable Insights** (Score: 5/5)
   - Clear thresholds
   - Specific optimization guidance
   - Automated reporting
   - Regression detection

3. **CI Integration** (Score: 5/5)
   - Lighthouse CI support
   - Automated checks
   - Budget enforcement
   - Continuous monitoring

### Tool Selection

#### Web Vitals Library
**Why Web Vitals?**
- Official Google library
- Accurate measurements
- Real user monitoring
- Easy integration

**Implementation:**
```typescript
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric: Metric) {
  // Send to analytics service
  console.log(metric);
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

#### Lighthouse CI
**Why Lighthouse CI?**
- Automated auditing
- Performance budgets
- GitHub integration
- Historical tracking

**Configuration:**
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
        "categories:seo": ["error", { "minScore": 0.9 }],
        "categories:pwa": ["warn", { "minScore": 0.8 }]
      }
    },
    "upload": {
      "target": "temporary-public-storage"
    }
  }
}
```

## Implementation

### Performance Monitor Component

```typescript
// src/performance/PerformanceMonitor.ts
import { getCLS, getFID, getFCP, getLCP, getTTFB, Metric } from 'web-vitals';

export class PerformanceMonitor {
  private metrics: Map<string, number> = new Map();
  private listeners: Array<(metric: PerformanceMetric) => void> = [];

  constructor() {
    this.initializeWebVitals();
  }

  private initializeWebVitals(): void {
    getCLS(this.handleMetric);
    getFID(this.handleMetric);
    getFCP(this.handleMetric);
    getLCP(this.handleMetric);
    getTTFB(this.handleMetric);
  }

  private handleMetric = (metric: Metric): void => {
    this.metrics.set(metric.name, metric.value);
    this.notifyListeners(metric);
  };

  subscribe(listener: (metric: PerformanceMetric) => void): void {
    this.listeners.push(listener);
  }

  private notifyListeners(metric: PerformanceMetric): void {
    this.listeners.forEach((listener) => listener(metric));
  }

  getMetric(name: string): number | undefined {
    return this.metrics.get(name);
  }

  getAllMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }

  shouldAlert(metric: string): boolean {
    const thresholds: Record<string, number> = {
      FCP: 1500,
      LCP: 2500,
      CLS: 0.1,
      FID: 100,
      TTFB: 600
    };

    const value = this.metrics.get(metric);
    return value ? value > thresholds[metric] : false;
  }
}
```

### Performance Dashboard

```svelte
<!-- src/performance/PerformanceDashboard.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PerformanceMonitor } from './PerformanceMonitor';

  let monitor: PerformanceMonitor;
  let metrics: Record<string, number> = {};

  onMount(() => {
    monitor = new PerformanceMonitor();

    monitor.subscribe((metric) => {
      metrics = { ...metrics, [metric.name]: metric.value };
    });

    // Update UI every second
    const interval = setInterval(() => {
      metrics = monitor.getAllMetrics();
    }, 1000);

    return () => clearInterval(interval);
  });

  $: performanceScore = calculatePerformanceScore(metrics);

  function calculatePerformanceScore(m: Record<string, number>): number {
    // Calculate weighted score
    const lcp = normalize(m.LCP, 2500);
    const fid = normalize(m.FID, 100);
    const cls = normalizeCLS(m.CLS, 0.1);

    return Math.round((lcp + fid + cls) / 3 * 100);
  }

  function normalize(value: number, threshold: number): number {
    return Math.max(0, 1 - (value / threshold));
  }

  function normalizeCLS(value: number, threshold: number): number {
    return Math.max(0, 1 - (value / threshold));
  }
</script>

<div class="performance-dashboard">
  <h2>Performance Metrics</h2>

  <div class="score-card" class:good={performanceScore >= 90}>
    <h3>Performance Score</h3>
    <div class="score">{performanceScore}</div>
  </div>

  <div class="metrics-grid">
    <div class="metric-card">
      <h4>FCP</h4>
      <p class="value">{metrics.FCP?.toFixed(0) || 0}ms</p>
      <span class="threshold">Target: < 1500ms</span>
    </div>

    <div class="metric-card">
      <h4>LCP</h4>
      <p class="value">{metrics.LCP?.toFixed(0) || 0}ms</p>
      <span class="threshold">Target: < 2500ms</span>
    </div>

    <div class="metric-card">
      <h4>CLS</h4>
      <p class="value">{metrics.CLS?.toFixed(3) || 0}</p>
      <span class="threshold">Target: < 0.1</span>
    </div>

    <div class="metric-card">
      <h4>FID</h4>
      <p class="value">{metrics.FID?.toFixed(0) || 0}ms</p>
      <span class="threshold">Target: < 100ms</span>
    </div>
  </div>
</div>

<style>
  .performance-dashboard {
    padding: 20px;
    background: white;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .score-card {
    text-align: center;
    padding: 20px;
    background: #f5f5f5;
    border-radius: 8px;
  }

  .score-card.good {
    background: #e6f7e6;
  }

  .score {
    font-size: 48px;
    font-weight: bold;
  }

  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 16px;
    margin-top: 20px;
  }

  .metric-card {
    padding: 16px;
    background: #f9f9f9;
    border-radius: 8px;
  }

  .value {
    font-size: 24px;
    font-weight: bold;
    margin: 8px 0;
  }

  .threshold {
    font-size: 12px;
    color: #666;
  }
</style>
```

### Bundle Size Monitoring

```typescript
// src/build/BundleAnalyzer.ts
import analyzer from 'rollup-plugin-analyzer';

export function createBundleAnalyzer() {
  return analyzer({
    summaryOnly: true,
    removeAnalyzeImports: true,
    showDetails: false
  });
}

// Usage in vite.config.ts
export default defineConfig(({ mode }) => {
  const isAnalyze = mode === 'analyze';

  return {
    plugins: [
      ...(isAnalyze ? [createBundleAnalyzer()] : [])
    ]
  };
});
```

### Performance Budgets

```typescript
// src/performance/PerformanceBudgets.ts
export const PERFORMANCE_BUDGETS = {
  // Web Vitals
  FCP: 1500, // milliseconds
  LCP: 2500, // milliseconds
  CLS: 0.1, // unitless
  FID: 100, // milliseconds

  // Bundle sizes
  TOTAL_BUNDLE: 500 * 1024, // 500KB
  JS_BUNDLE: 400 * 1024, // 400KB
  CSS_BUNDLE: 100 * 1024, // 100KB

  // Runtime performance
  ANIMATION_FRAME_TIME: 16.67, // 60fps in ms
  MAX_MEMORY: 50 * 1024 * 1024, // 50MB

  // Lighthouse scores
  PERFORMANCE_SCORE: 0.9,
  ACCESSIBILITY_SCORE: 0.9,
  BEST_PRACTICES_SCORE: 0.9,
  SEO_SCORE: 0.9
} as const;

export function checkBudget(name: string, value: number): boolean {
  const budget = PERFORMANCE_BUDGETS[name as keyof typeof PERFORMANCE_BUDGETS];
  return budget ? value <= budget : true;
}
```

## CI Integration

### GitHub Actions

```yaml
# .github/workflows/performance.yml
name: Performance

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lighthouse:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Run Lighthouse CI
        run: |
          npm install -g @lhci/cli@0.12.x
          lhci autorun

      - name: Upload results
        uses: actions/upload-artifact@v3
        with:
          name: lighthouse-results
          path: .lighthouseci/
```

### Performance Regression Testing

```typescript
// tests/performance/performance.spec.ts
import { test, expect } from 'vitest';
import { build } from 'vite';
import { getGzipSize } from '../../scripts/get-bundle-size';

test('should meet performance budgets', async () => {
  // Test bundle size
  const { output } = await build();
  const jsBundle = output.find((o) => o.type === 'chunk');
  const size = getGzipSize(jsBundle.code);

  expect(size).toBeLessThan(PERFORMANCE_BUDGETS.TOTAL_BUNDLE);

  // Test Web Vitals in production
  const page = await browser.newPage();
  await page.goto('http://localhost:4173');

  const metrics = await page.evaluate(() => {
    return new Promise((resolve) => {
      new PerformanceObserver((list) => {
        resolve(list.getEntries()[0]);
      }).observe({ entryTypes: ['largest-contentful-paint'] });
    });
  });

  expect(metrics.LCP).toBeLessThan(PERFORMANCE_BUDGETS.LCP);
});
```

## Monitoring Dashboard

### Real-time Metrics

```typescript
class PerformanceDashboard {
  private monitor: PerformanceMonitor;
  private alertThreshold = 0.8;

  constructor() {
    this.monitor = new PerformanceMonitor();
    this.setupAlerts();
  }

  private setupAlerts(): void {
    this.monitor.subscribe((metric) => {
      if (metric.value > PERFORMANCE_BUDGETS[metric.name as keyof typeof PERFORMANCE_BUDGETS]) {
        console.warn(`Performance budget exceeded: ${metric.name} = ${metric.value}`);
        this.notifyTeam(metric);
      }
    });
  }

  private notifyTeam(metric: PerformanceMetric): void {
    // Send to monitoring service
    console.error('Performance alert:', metric);
  }

  getMetrics(): PerformanceMetrics {
    return {
      vitals: this.monitor.getAllMetrics(),
      budgets: PERFORMANCE_BUDGETS,
      status: this.getBudgetStatus()
    };
  }

  private getBudgetStatus(): BudgetStatus {
    const metrics = this.monitor.getAllMetrics();
    return {
      FCP: checkBudget('FCP', metrics.FCP || 0),
      LCP: checkBudget('LCP', metrics.LCP || 0),
      CLS: checkBudget('CLS', metrics.CLS || 0),
      FID: checkBudget('FID', metrics.FID || 0)
    };
  }
}
```

## Status

**Accepted** - Implementation complete in Stage 3.3

## Review Date

End of Phase 2

## References

- [Performance Optimization Guide](../PERFORMANCE_OPTIMIZATION.md)
- [Lighthouse CI Config](../lighthouserc.json)
- [Web Vitals Documentation](https://web.dev/vitals/)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
