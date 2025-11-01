/**
 * Performance metrics types and interfaces
 */

export interface PerformanceBudget {
  metric: string;
  value: number;
  unit: 'ms' | 's' | 'MB' | 'bytes' | 'fps' | 'score';
  warningThreshold?: number;
  criticalThreshold?: number;
}

export interface PerformanceThresholds {
  fcp: number; // First Contentful Paint (ms)
  lcp: number; // Largest Contentful Paint (ms)
  cls: number; // Cumulative Layout Shift
  fid: number; // First Input Delay (ms)
  memory: number; // Memory usage (MB)
  fps: number; // Frames per second
  ttfb: number; // Time to First Byte (ms)
}

export interface PerformanceSnapshot {
  timestamp: number;
  metrics: {
    fcp?: number;
    lcp?: number;
    cls?: number;
    fid?: number;
    ttfb?: number;
    memory?: number;
    fps?: number;
  };
  url: string;
  userAgent: string;
  score?: number;
}

export interface PerformanceReport {
  timestamp: number;
  url: string;
  budgetViolations: BudgetViolation[];
  metrics: PerformanceSnapshot['metrics'];
  overallScore: number;
  passed: boolean;
}

export interface BudgetViolation {
  metric: string;
  actual: number;
  budget: number;
  severity: 'warning' | 'critical';
  percentageOver: number;
}

export interface FPSSample {
  timestamp: number;
  fps: number;
  frameTime: number; // ms
}

export interface MemoryUsage {
  used: number; // MB
  total: number; // MB
  timestamp: number;
}

export type PerformanceMetricName = 'fcp' | 'lcp' | 'cls' | 'fid' | 'ttfb' | 'memory' | 'fps' | 'load-time';

export interface PerformanceMonitorConfig {
  captureThresholds: boolean;
  enableConsoleReporting: boolean;
  enableLocalStorage: boolean;
  sampleFPS: boolean;
  sampleRate: number; // ms between samples
  alertOnThreshold: boolean;
}