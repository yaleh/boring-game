/**
 * Performance budget configuration and validation
 */

import type { PerformanceBudget, PerformanceThresholds, BudgetViolation } from './types';

export const DEFAULT_PERFORMANCE_BUDGETS: PerformanceBudget[] = [
  {
    metric: 'fcp',
    value: 1500,
    unit: 'ms',
    warningThreshold: 1200,
    criticalThreshold: 1800,
  },
  {
    metric: 'lcp',
    value: 2500,
    unit: 'ms',
    warningThreshold: 2000,
    criticalThreshold: 3000,
  },
  {
    metric: 'cls',
    value: 0.1,
    unit: 'score',
    warningThreshold: 0.05,
    criticalThreshold: 0.15,
  },
  {
    metric: 'fid',
    value: 100,
    unit: 'ms',
    warningThreshold: 80,
    criticalThreshold: 150,
  },
  {
    metric: 'memory',
    value: 50,
    unit: 'MB',
    warningThreshold: 40,
    criticalThreshold: 60,
  },
  {
    metric: 'fps',
    value: 60,
    unit: 'fps',
    warningThreshold: 55,
    criticalThreshold: 45,
  },
  {
    metric: 'ttfb',
    value: 600,
    unit: 'ms',
    warningThreshold: 500,
    criticalThreshold: 800,
  },
  {
    metric: 'load-time',
    value: 2000,
    unit: 'ms',
    warningThreshold: 1500,
    criticalThreshold: 3000,
  },
];

export const THRESHOLDS: PerformanceThresholds = {
  fcp: 1500,
  lcp: 2500,
  cls: 0.1,
  fid: 100,
  memory: 50,
  fps: 60,
  ttfb: 600,
};

export class BudgetValidator {
  private budgets: Map<string, PerformanceBudget> = new Map();

  constructor(budgets: PerformanceBudget[] = DEFAULT_PERFORMANCE_BUDGETS) {
    budgets.forEach(budget => {
      this.budgets.set(budget.metric, budget);
    });
  }

  /**
   * Validate performance metrics against budgets
   */
  validate(metrics: Record<string, number>): {
    passed: boolean;
    violations: BudgetViolation[];
    score: number;
  } {
    const violations: BudgetViolation[] = [];
    let totalScore = 0;
    let metricCount = 0;

    for (const [metric, value] of Object.entries(metrics)) {
      const budget = this.budgets.get(metric);
      if (!budget) continue;

      metricCount++;
      const violation = this.checkViolation(metric, value, budget);

      if (violation) {
        violations.push(violation);
      } else {
        // Add to score (penalty for being close to budget)
        const ratio = value / budget.value;
        totalScore += Math.min(100, 100 - (ratio - 0.8) * 100);
      }
    }

    const score = metricCount > 0 ? totalScore / metricCount : 100;

    return {
      passed: violations.length === 0,
      violations,
      score,
    };
  }

  /**
   * Check if a metric violates its budget
   */
  private checkViolation(
    metric: string,
    actual: number,
    budget: PerformanceBudget
  ): BudgetViolation | null {
    let severity: 'warning' | 'critical' | null = null;
    let threshold = budget.value;

    // Check critical threshold first
    if (budget.criticalThreshold && actual >= budget.criticalThreshold) {
      severity = 'critical';
      threshold = budget.criticalThreshold;
    }
    // Then check warning threshold
    else if (budget.warningThreshold && actual >= budget.warningThreshold) {
      severity = 'warning';
      threshold = budget.warningThreshold;
    }

    if (!severity) {
      return null; // No violation
    }

    return {
      metric,
      actual,
      budget: threshold,
      severity,
      percentageOver: ((actual - threshold) / threshold) * 100,
    };
  }

  /**
   * Get budget for a specific metric
   */
  getBudget(metric: string): PerformanceBudget | undefined {
    return this.budgets.get(metric);
  }

  /**
   * Get all budgets
   */
  getAllBudgets(): PerformanceBudget[] {
    return Array.from(this.budgets.values());
  }

  /**
   * Update budget for a metric
   */
  updateBudget(metric: string, budget: PerformanceBudget): void {
    this.budgets.set(metric, budget);
  }

  /**
   * Format a metric value with its unit
   */
  static formatValue(value: number, unit: string): string {
    switch (unit) {
      case 'ms':
        return `${value.toFixed(0)}ms`;
      case 's':
        return `${(value / 1000).toFixed(2)}s`;
      case 'MB':
        return `${value.toFixed(1)}MB`;
      case 'bytes':
        return `${(value / 1024 / 1024).toFixed(2)}MB`;
      case 'fps':
        return `${value.toFixed(0)}fps`;
      case 'score':
        return value.toFixed(3);
      default:
        return value.toString();
    }
  }
}