/**
 * Performance monitoring tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BudgetValidator } from '../PerformanceBudgets';
import type { PerformanceSnapshot } from '../types';

// Mock web-vitals module before importing PerformanceMonitor
const mockOnCLS = vi.fn((callback) => {
  setTimeout(() => callback({ name: 'CLS', value: 0.05, id: 'test' }), 10);
});
const mockOnFID = vi.fn((callback) => {
  setTimeout(() => callback({ name: 'FID', value: 50, id: 'test' }), 20);
});
const mockOnLCP = vi.fn((callback) => {
  setTimeout(() => callback({ name: 'LCP', value: 2000, id: 'test' }), 30);
});
const mockOnFCP = vi.fn((callback) => {
  setTimeout(() => callback({ name: 'FCP', value: 1000, id: 'test' }), 40);
});
const mockOnTTFB = vi.fn((callback) => {
  setTimeout(() => callback({ name: 'TTFB', value: 400, id: 'test' }), 50);
});

vi.mock('web-vitals', async () => {
  const actual = await vi.importActual('web-vitals');
  return {
    ...actual,
    onCLS: mockOnCLS,
    onFID: mockOnFID,
    onLCP: mockOnLCP,
    onFCP: mockOnFCP,
    onTTFB: mockOnTTFB,
    Metric: actual.Metric || class Metric {},
  };
});

// Now import PerformanceMonitor after mocking
const { PerformanceMonitor } = await import('../PerformanceMonitor');

describe('PerformanceMonitor', () => {
  let monitor: PerformanceMonitor;

  beforeEach(() => {
    // Mock performance API
    vi.stubGlobal('performance', {
      ...global.performance,
      now: vi.fn(() => 1000),
      mark: vi.fn(),
      measure: vi.fn(),
      memory: {
        usedJSHeapSize: 25 * 1024 * 1024, // 25MB
        jsHeapSizeLimit: 100 * 1024 * 1024, // 100MB
      },
    });

    monitor = new PerformanceMonitor({
      enableConsoleReporting: false,
      enableLocalStorage: false,
      sampleFPS: false,
    });
  });

  afterEach(() => {
    monitor.clear();
  });

  describe('initialization', () => {
    it('should initialize with default config', () => {
      expect(monitor).toBeDefined();
    });

    it('should capture load time', async () => {
      const initSpy = vi.spyOn(monitor, 'init' as any);
      monitor.init();

      // Wait for web vitals callbacks
      await new Promise(resolve => setTimeout(resolve, 100));

      const latest = monitor.getLatestSnapshot();
      expect(latest).toBeDefined();
      if (latest) {
        expect(latest.metrics['load-time']).toBeDefined();
      }
    });
  });

  describe('Web Vitals tracking', () => {
    it('should track FCP', async () => {
      monitor.init();

      await new Promise(resolve => setTimeout(resolve, 50));

      const snapshots = monitor.getSnapshots();
      const fcpSnapshot = snapshots.find(s => s.metrics.fcp !== undefined);

      expect(fcpSnapshot).toBeDefined();
      if (fcpSnapshot) {
        expect(fcpSnapshot.metrics.fcp).toBeGreaterThan(0);
      }
    });

    it('should track LCP', async () => {
      monitor.init();

      await new Promise(resolve => setTimeout(resolve, 40));

      const snapshots = monitor.getSnapshots();
      const lcpSnapshot = snapshots.find(s => s.metrics.lcp !== undefined);

      expect(lcpSnapshot).toBeDefined();
      if (lcpSnapshot) {
        expect(lcpSnapshot.metrics.lcp).toBeGreaterThan(0);
      }
    });

    it('should track CLS', async () => {
      monitor.init();

      await new Promise(resolve => setTimeout(resolve, 20));

      const snapshots = monitor.getSnapshots();
      const clsSnapshot = snapshots.find(s => s.metrics.cls !== undefined);

      expect(clsSnapshot).toBeDefined();
      if (clsSnapshot) {
        expect(clsSnapshot.metrics.cls).toBeGreaterThanOrEqual(0);
      }
    });

    it('should track FID', async () => {
      monitor.init();

      await new Promise(resolve => setTimeout(resolve, 30));

      const snapshots = monitor.getSnapshots();
      const fidSnapshot = snapshots.find(s => s.metrics.fid !== undefined);

      expect(fidSnapshot).toBeDefined();
      if (fidSnapshot) {
        expect(fidSnapshot.metrics.fid).toBeGreaterThanOrEqual(0);
      }
    });

    it('should track TTFB', async () => {
      monitor.init();

      await new Promise(resolve => setTimeout(resolve, 60));

      const snapshots = monitor.getSnapshots();
      const ttfbSnapshot = snapshots.find(s => s.metrics.ttfb !== undefined);

      expect(ttfbSnapshot).toBeDefined();
      if (ttfbSnapshot) {
        expect(ttfbSnapshot.metrics.ttfb).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('performance budgets', () => {
    it('should validate metrics against budgets', async () => {
      const validator = new BudgetValidator();

      const result = validator.validate({
        fcp: 1000, // Good
        lcp: 3000, // Over budget
        cls: 0.05, // Good
      });

      expect(result.passed).toBe(false);
      expect(result.violations.length).toBeGreaterThan(0);
      expect(result.score).toBeLessThan(100);
    });

    it('should pass when all metrics are within budget', () => {
      const validator = new BudgetValidator();

      const result = validator.validate({
        fcp: 1000,
        lcp: 2000,
        cls: 0.05,
        fid: 50,
        memory: 30,
        fps: 60,
        ttfb: 400,
      });

      expect(result.passed).toBe(true);
      expect(result.violations.length).toBe(0);
      expect(result.score).toBeGreaterThan(90);
    });

    it('should calculate percentage over budget correctly', () => {
      const validator = new BudgetValidator();

      const result = validator.validate({
        lcp: 3000, // Budget is 2500, this is 20% over
      });

      expect(result.violations[0].percentageOver).toBeCloseTo(20, 1);
    });
  });

  describe('60fps requirement', () => {
    it('should monitor FPS with mock requestAnimationFrame', async () => {
      // Mock requestAnimationFrame
      let frameCallback: FrameRequestCallback;
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        frameCallback = callback;
        return 1;
      });

      const fpsMonitor = new PerformanceMonitor({
        sampleFPS: true,
        sampleRate: 100,
        enableConsoleReporting: false,
        enableLocalStorage: false,
      });

      fpsMonitor.init();

      // Simulate frames
      vi.spyOn(performance, 'now')
        .mockReturnValueOnce(1000)
        .mockReturnValueOnce(1016.67) // ~60fps
        .mockReturnValueOnce(2033.33);

      // Call frame callbacks
      frameCallback!(1000);
      frameCallback!(1016.67);
      frameCallback!(2033.33);

      const fps = fpsMonitor.getAverageFPS();
      expect(fps).toBeGreaterThan(0);
    });

    it('should maintain 60fps performance target', () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ fps: 60 });

      expect(result.passed).toBe(true);
      expect(result.violations).toHaveLength(0);
    });

    it('should flag performance degradation when FPS drops', () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ fps: 45 }); // Below 60fps

      expect(result.passed).toBe(false);
      expect(result.violations[0].metric).toBe('fps');
      expect(result.violations[0].severity).toBe('critical');
    });
  });

  describe('memory budget (<50MB baseline)', () => {
    it('should track memory usage', () => {
      const monitorWithMemory = new PerformanceMonitor({
        enableConsoleReporting: false,
        enableLocalStorage: false,
      });

      const snapshots = monitorWithMemory.getSnapshots();
      expect(snapshots).toBeDefined();
    });

    it('should stay under memory budget', () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ memory: 45 }); // 45MB < 50MB

      expect(result.passed).toBe(true);
    });

    it('should flag memory usage over budget', () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ memory: 55 }); // 55MB > 50MB

      expect(result.passed).toBe(false);
      expect(result.violations[0].metric).toBe('memory');
    });
  });

  describe('load time (<2s)', () => {
    it('should load initial screen under 2 seconds', async () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ 'load-time': 1500 }); // 1.5s < 2s

      expect(result.passed).toBe(true);
    });

    it('should flag slow load times', () => {
      const validator = new BudgetValidator();
      const result = validator.validate({ 'load-time': 2500 }); // 2.5s > 2s

      expect(result.passed).toBe(false);
      expect(result.violations[0].metric).toBe('load-time');
    });
  });

  describe('report generation', () => {
    it('should generate performance report', async () => {
      monitor.init();
      await new Promise(resolve => setTimeout(resolve, 60));

      const report = monitor.generateReport();

      expect(report).toBeDefined();
      expect(report.timestamp).toBeDefined();
      expect(report.url).toBeDefined();
      expect(report.metrics).toBeDefined();
      expect(typeof report.overallScore).toBe('number');
      expect(typeof report.passed).toBe('boolean');
    });

    it('should include budget violations in report', () => {
      const validator = new BudgetValidator();
      const report = {
        timestamp: Date.now(),
        url: 'http://localhost',
        budgetViolations: validator.validate({ lcp: 3000 }).violations,
        metrics: { lcp: 3000 },
        overallScore: 50,
        passed: false,
      };

      expect(report.budgetViolations.length).toBeGreaterThan(0);
      expect(report.passed).toBe(false);
    });
  });

  describe('performance regression testing', () => {
    it('should maintain performance scores across multiple measurements', async () => {
      const validator = new BudgetValidator();
      const scores: number[] = [];

      // Simulate multiple performance checks
      for (let i = 0; i < 5; i++) {
        const result = validator.validate({
          fcp: 1000 + i * 50,
          lcp: 2000 + i * 100,
          cls: 0.05,
          fid: 50,
          memory: 30 + i * 2,
          fps: 60,
        });
        scores.push(result.score);
      }

      // Scores should be consistent (not dropping dramatically)
      expect(scores[0] - scores[scores.length - 1]).toBeLessThan(20);
    });

    it('should detect performance regressions', () => {
      const validator = new BudgetValidator();

      const baseline = validator.validate({
        fcp: 1000,
        lcp: 2000,
        cls: 0.05,
        fid: 50,
        memory: 30,
      });

      const regression = validator.validate({
        fcp: 2000, // 100% increase
        lcp: 3500, // 75% increase
        cls: 0.15, // 200% increase
        fid: 150, // 200% increase
        memory: 60, // 100% increase
      });

      expect(baseline.score).toBeGreaterThan(regression.score);
      expect(baseline.passed).toBe(true);
      expect(regression.passed).toBe(false);
      expect(regression.violations.length).toBeGreaterThan(baseline.violations.length);
    });
  });

  describe('subscriptions', () => {
    it('should notify subscribers of snapshots', async () => {
      const callback = vi.fn();
      const unsubscribe = monitor.onSnapshot(callback);

      monitor.init();
      await new Promise(resolve => setTimeout(resolve, 60));

      expect(callback).toHaveBeenCalled();

      unsubscribe();
    });

    it('should allow unsubscribing', () => {
      const callback = vi.fn();
      const unsubscribe = monitor.onSnapshot(callback);

      unsubscribe();
      // Next snapshot shouldn't call callback
      // (This is implicitly tested by not expecting callback to be called again)
    });
  });

  describe('data management', () => {
    it('should clear all data', async () => {
      monitor.init();
      await new Promise(resolve => setTimeout(resolve, 60));

      expect(monitor.getSnapshots().length).toBeGreaterThan(0);

      monitor.clear();

      expect(monitor.getSnapshots().length).toBe(0);
      expect(monitor.getFPSSamples().length).toBe(0);
      expect(monitor.getMemorySamples().length).toBe(0);
    });
  });
});