/**
 * Performance Monitoring Module - Main Entry Point
 *
 * This module provides comprehensive performance monitoring capabilities including:
 * - Web Vitals tracking (FCP, LCP, CLS, FID, TTFB)
 * - Performance budget validation
 * - FPS monitoring
 * - Memory usage tracking
 * - Performance regression testing
 * - Real-time performance dashboard
 *
 * @example
 * ```typescript
 * import { performanceMonitor } from '@/performance';
 *
 * // Initialize performance monitoring
 * performanceMonitor.init();
 *
 * // Subscribe to performance updates
 * const unsubscribe = performanceMonitor.onSnapshot((snapshot) => {
 *   console.log('Performance snapshot:', snapshot);
 * });
 *
 * // Generate performance report
 * const report = performanceMonitor.generateReport();
 * console.log('Performance score:', report.overallScore);
 * ```
 */

export { PerformanceMonitor, performanceMonitor } from './PerformanceMonitor';
export { BudgetValidator, DEFAULT_PERFORMANCE_BUDGETS, THRESHOLDS } from './PerformanceBudgets';
export type {
  PerformanceBudget,
  PerformanceThresholds,
  PerformanceSnapshot,
  PerformanceReport,
  BudgetViolation,
  FPSSample,
  MemoryUsage,
  PerformanceMetricName,
  PerformanceMonitorConfig,
} from './types';

// Export the dashboard component for use in Svelte apps
export { default as PerformanceDashboard } from './PerformanceDashboard.svelte';