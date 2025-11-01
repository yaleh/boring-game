/**
 * Core performance monitoring module with Web Vitals integration
 */

import { onCLS, onFID, onLCP, onFCP, onTTFB, Metric } from 'web-vitals';
import type {
  PerformanceSnapshot,
  PerformanceReport,
  FPSSample,
  MemoryUsage,
  PerformanceMonitorConfig,
} from './types';
import { BudgetValidator, DEFAULT_PERFORMANCE_BUDGETS } from './PerformanceBudgets';

export class PerformanceMonitor {
  private config: PerformanceMonitorConfig;
  private budgetValidator: BudgetValidator;
  private snapshots: PerformanceSnapshot[] = [];
  private fpsSamples: FPSSample[] = [];
  private memorySamples: MemoryUsage[] = [];
  private isInitialized = false;
  private loadStartTime: number;
  private onSnapshotCallbacks: ((snapshot: PerformanceSnapshot) => void)[] = [];

  constructor(
    config: Partial<PerformanceMonitorConfig> = {},
    budgets = DEFAULT_PERFORMANCE_BUDGETS
  ) {
    this.config = {
      captureThresholds: true,
      enableConsoleReporting: true,
      enableLocalStorage: true,
      sampleFPS: true,
      sampleRate: 100, // 10 samples per second
      alertOnThreshold: false,
      ...config,
    };
    this.budgetValidator = new BudgetValidator(budgets);
    this.loadStartTime = performance.now();
  }

  /**
   * Initialize performance monitoring
   */
  init(): void {
    if (this.isInitialized) {
      console.warn('PerformanceMonitor already initialized');
      return;
    }

    this.isInitialized = true;
    this.captureLoadTime();
    this.initWebVitals();
    this.initMemoryMonitoring();

    if (this.config.sampleFPS) {
      this.initFPSMonitoring();
    }

    if (this.config.enableLocalStorage) {
      this.loadSnapshotsFromStorage();
    }

    this.log('PerformanceMonitor initialized');
  }

  /**
   * Capture load time
   */
  private captureLoadTime(): void {
    const loadTime = performance.now() - this.loadStartTime;

    window.addEventListener('load', () => {
      const snapshot: PerformanceSnapshot = {
        timestamp: Date.now(),
        metrics: {
          'load-time': loadTime,
        },
        url: window.location.href,
        userAgent: navigator.userAgent,
      };

      this.addSnapshot(snapshot);
    });
  }

  /**
   * Initialize Web Vitals monitoring
   */
  private initWebVitals(): void {
    // First Contentful Paint
    onFCP((metric: Metric) => {
      this.recordMetric('fcp', metric.value);
    });

    // Largest Contentful Paint
    onLCP((metric: Metric) => {
      this.recordMetric('lcp', metric.value);
    });

    // Cumulative Layout Shift
    onCLS((metric: Metric) => {
      this.recordMetric('cls', metric.value);
    });

    // First Input Delay
    onFID((metric: Metric) => {
      this.recordMetric('fid', metric.value);
    });

    // Time to First Byte (using Navigation API)
    onTTFB((metric: Metric) => {
      this.recordMetric('ttfb', metric.value);
    });
  }

  /**
   * Record a metric and create snapshot
   */
  private recordMetric(name: string, value: number): void {
    const snapshot: PerformanceSnapshot = {
      timestamp: Date.now(),
      metrics: { [name]: value },
      url: window.location.href,
      userAgent: navigator.userAgent,
    };

    this.addSnapshot(snapshot);

    if (this.config.alertOnThreshold) {
      this.checkThreshold(name, value);
    }

    this.log(`Performance metric captured: ${name} = ${value}`);
  }

  /**
   * Initialize FPS monitoring
   */
  private initFPSMonitoring(): void {
    let lastTime = performance.now();
    let frameCount = 0;

    const measureFPS = () => {
      const now = performance.now();
      frameCount++;

      if (now - lastTime >= 1000) {
        const fps = (frameCount * 1000) / (now - lastTime);
        this.recordFPS(fps, now - lastTime);

        frameCount = 0;
        lastTime = now;
      }

      if (this.config.sampleFPS) {
        requestAnimationFrame(measureFPS);
      }
    };

    requestAnimationFrame(measureFPS);
  }

  /**
   * Record FPS measurement
   */
  private recordFPS(fps: number, frameTime: number): void {
    const sample: FPSSample = {
      timestamp: performance.now(),
      fps,
      frameTime,
    };

    this.fpsSamples.push(sample);

    // Keep only last 100 samples
    if (this.fpsSamples.length > 100) {
      this.fpsSamples.shift();
    }

    // Record average FPS every 5 seconds
    if (this.fpsSamples.length % 5 === 0) {
      const avgFPS = this.getAverageFPS();
      const snapshot: PerformanceSnapshot = {
        timestamp: Date.now(),
        metrics: { fps: avgFPS },
        url: window.location.href,
        userAgent: navigator.userAgent,
      };
      this.addSnapshot(snapshot);
    }
  }

  /**
   * Initialize memory monitoring
   */
  private initMemoryMonitoring(): void {
    if (!('memory' in performance)) {
      this.log('Memory API not available');
      return;
    }

    const sampleMemory = () => {
      const memInfo = (performance as any).memory;
      const sample: MemoryUsage = {
        used: memInfo.usedJSHeapSize / 1024 / 1024, // Convert to MB
        total: memInfo.jsHeapSizeLimit / 1024 / 1024, // Convert to MB
        timestamp: performance.now(),
      };

      this.memorySamples.push(sample);

      // Keep only last 50 samples
      if (this.memorySamples.length > 50) {
        this.memorySamples.shift();
      }

      // Record average memory every 10 seconds
      if (this.memorySamples.length % 10 === 0) {
        const avgMemory = this.getAverageMemory();
        const snapshot: PerformanceSnapshot = {
          timestamp: Date.now(),
          metrics: { memory: avgMemory },
          url: window.location.href,
          userAgent: navigator.userAgent,
        };
        this.addSnapshot(snapshot);
      }

      setTimeout(sampleMemory, this.config.sampleRate);
    };

    sampleMemory();
  }

  /**
   * Add snapshot and trigger callbacks
   */
  private addSnapshot(snapshot: PerformanceSnapshot): void {
    this.snapshots.push(snapshot);

    // Keep only last 100 snapshots
    if (this.snapshots.length > 100) {
      this.snapshots.shift();
    }

    if (this.config.enableLocalStorage) {
      this.saveSnapshotToStorage(snapshot);
    }

    // Trigger callbacks
    this.onSnapshotCallbacks.forEach(callback => callback(snapshot));
  }

  /**
   * Save snapshot to localStorage
   */
  private saveSnapshotToStorage(snapshot: PerformanceSnapshot): void {
    try {
      const key = 'performance-snapshots';
      const stored = localStorage.getItem(key);
      const snapshots = stored ? JSON.parse(stored) : [];

      snapshots.push(snapshot);

      // Keep only last 50
      if (snapshots.length > 50) {
        snapshots.shift();
      }

      localStorage.setItem(key, JSON.stringify(snapshots));
    } catch (error) {
      this.log('Failed to save snapshot to storage', 'error');
    }
  }

  /**
   * Load snapshots from localStorage
   */
  private loadSnapshotsFromStorage(): void {
    try {
      const key = 'performance-snapshots';
      const stored = localStorage.getItem(key);
      if (stored) {
        this.snapshots = JSON.parse(stored);
      }
    } catch (error) {
      this.log('Failed to load snapshots from storage', 'error');
    }
  }

  /**
   * Check if metric exceeds threshold
   */
  private checkThreshold(metric: string, value: number): void {
    const budget = this.budgetValidator.getBudget(metric);
    if (!budget) return;

    if (value >= budget.criticalThreshold || value >= budget.value * 1.2) {
      console.error(
        `[Performance] ${metric} critically exceeded budget: ${value.toFixed(2)} >= ${budget.value}`
      );
    } else if (value >= budget.warningThreshold || value >= budget.value * 1.1) {
      console.warn(
        `[Performance] ${metric} exceeded budget: ${value.toFixed(2)} >= ${budget.value}`
      );
    }
  }

  /**
   * Get average FPS from samples
   */
  getAverageFPS(): number {
    if (this.fpsSamples.length === 0) return 0;
    const sum = this.fpsSamples.reduce((acc, sample) => acc + sample.fps, 0);
    return sum / this.fpsSamples.length;
  }

  /**
   * Get average memory usage
   */
  getAverageMemory(): number {
    if (this.memorySamples.length === 0) return 0;
    const sum = this.memorySamples.reduce((acc, sample) => acc + sample.used, 0);
    return sum / this.memorySamples.length;
  }

  /**
   * Get latest snapshot
   */
  getLatestSnapshot(): PerformanceSnapshot | null {
    return this.snapshots.length > 0 ? this.snapshots[this.snapshots.length - 1] : null;
  }

  /**
   * Get all snapshots
   */
  getSnapshots(): PerformanceSnapshot[] {
    return [...this.snapshots];
  }

  /**
   * Get FPS samples
   */
  getFPSSamples(): FPSSample[] {
    return [...this.fpsSamples];
  }

  /**
   * Get memory samples
   */
  getMemorySamples(): MemoryUsage[] {
    return [...this.memorySamples];
  }

  /**
   * Generate performance report
   */
  generateReport(): PerformanceReport {
    const latest = this.getLatestSnapshot();
    if (!latest) {
      throw new Error('No performance data available');
    }

    const metrics: Record<string, number> = {};
    Object.entries(latest.metrics).forEach(([key, value]) => {
      if (value !== undefined) {
        metrics[key] = value;
      }
    });

    const validation = this.budgetValidator.validate(metrics);

    return {
      timestamp: Date.now(),
      url: latest.url,
      budgetViolations: validation.violations,
      metrics: latest.metrics,
      overallScore: validation.score,
      passed: validation.passed,
    };
  }

  /**
   * Subscribe to snapshot updates
   */
  onSnapshot(callback: (snapshot: PerformanceSnapshot) => void): () => void {
    this.onSnapshotCallbacks.push(callback);
    return () => {
      const index = this.onSnapshotCallbacks.indexOf(callback);
      if (index > -1) {
        this.onSnapshotCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Clear all data
   */
  clear(): void {
    this.snapshots = [];
    this.fpsSamples = [];
    this.memorySamples = [];
    localStorage.removeItem('performance-snapshots');
    this.log('Performance data cleared');
  }

  /**
   * Log message
   */
  private log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    if (!this.config.enableConsoleReporting) return;

    const logMessage = `[PerformanceMonitor] ${message}`;

    switch (level) {
      case 'warn':
        console.warn(logMessage);
        break;
      case 'error':
        console.error(logMessage);
        break;
      default:
        console.log(logMessage);
    }
  }
}

// Create singleton instance
export const performanceMonitor = new PerformanceMonitor();

// Auto-initialize when imported in browser
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => performanceMonitor.init());
  } else {
    performanceMonitor.init();
  }
}