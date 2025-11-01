<!--
  Performance Monitoring Dashboard Component
  Displays real-time performance metrics and budget violations
-->

<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { performanceMonitor } from './PerformanceMonitor';
  import { BudgetValidator } from './PerformanceBudgets';
  import type { PerformanceSnapshot, PerformanceReport } from './types';

  export let showDetails = true;

  let snapshots: PerformanceSnapshot[] = [];
  let report: PerformanceReport | null = null;
  let averageFPS = 0;
  let averageMemory = 0;
  let isVisible = false;
  let intervalId: number;

  const budgetValidator = new BudgetValidator();

  onMount(() => {
    // Subscribe to performance updates
    const unsubscribe = performanceMonitor.onSnapshot((snapshot) => {
      snapshots = [...snapshots, snapshot].slice(-20); // Keep last 20 snapshots
    });

    // Update report every second
    intervalId = setInterval(() => {
      try {
        report = performanceMonitor.generateReport();
        averageFPS = performanceMonitor.getAverageFPS();
        averageMemory = performanceMonitor.getAverageMemory();
      } catch (error) {
        // Ignore errors if no data yet
      }
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(intervalId);
    };
  });

  onDestroy(() => {
    if (intervalId) {
      clearInterval(intervalId);
    }
  });

  function formatMetric(value: number, unit: string): string {
    if (value === undefined || value === null) return 'N/A';
    return BudgetValidator.formatValue(value, unit);
  }

  function getMetricStatus(metric: string, value: number): 'good' | 'warning' | 'critical' {
    const budget = budgetValidator.getBudget(metric);
    if (!budget) return 'good';

    if (budget.criticalThreshold && value >= budget.criticalThreshold) {
      return 'critical';
    }
    if (budget.warningThreshold && value >= budget.warningThreshold) {
      return 'warning';
    }
    return 'good';
  }

  function toggleDashboard() {
    isVisible = !isVisible;
  }

  function clearData() {
    performanceMonitor.clear();
    snapshots = [];
    report = null;
  }
</script>

<style>
  .performance-dashboard {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 9999;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  }

  .dashboard-toggle {
    background: #2d3748;
    color: white;
    border: none;
    border-radius: 8px;
    padding: 12px 20px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    transition: all 0.2s;
  }

  .dashboard-toggle:hover {
    background: #1a202c;
    transform: translateY(-1px);
    box-shadow: 0 6px 8px rgba(0, 0, 0, 0.15);
  }

  .dashboard-toggle:active {
    transform: translateY(0);
  }

  .dashboard-content {
    margin-top: 12px;
    background: white;
    border-radius: 12px;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
    overflow: hidden;
    min-width: 320px;
    max-width: 480px;
  }

  .dashboard-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 16px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .dashboard-header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
  }

  .close-btn {
    background: rgba(255, 255, 255, 0.2);
    border: none;
    color: white;
    width: 24px;
    height: 24px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
  }

  .close-btn:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  .dashboard-body {
    padding: 20px;
    max-height: 500px;
    overflow-y: auto;
  }

  .score-card {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border-radius: 8px;
    padding: 20px;
    text-align: center;
    margin-bottom: 20px;
  }

  .score-value {
    font-size: 48px;
    font-weight: 700;
    margin: 0;
    line-height: 1;
  }

  .score-label {
    font-size: 14px;
    opacity: 0.9;
    margin-top: 8px;
  }

  .metrics-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 20px;
  }

  .metric-card {
    background: #f7fafc;
    border-radius: 8px;
    padding: 12px;
  }

  .metric-card.warning {
    background: #fffaf0;
    border-left: 4px solid #f6ad55;
  }

  .metric-card.critical {
    background: #fff5f5;
    border-left: 4px solid #fc8181;
  }

  .metric-card.good {
    background: #f0fff4;
    border-left: 4px solid #68d391;
  }

  .metric-label {
    font-size: 12px;
    color: #718096;
    margin-bottom: 4px;
    font-weight: 600;
    text-transform: uppercase;
  }

  .metric-value {
    font-size: 20px;
    font-weight: 700;
    color: #2d3748;
  }

  .metric-unit {
    font-size: 14px;
    color: #a0aec0;
    margin-left: 4px;
  }

  .violations-section {
    margin-top: 20px;
  }

  .section-title {
    font-size: 14px;
    font-weight: 600;
    color: #2d3748;
    margin-bottom: 12px;
    text-transform: uppercase;
  }

  .violation-item {
    background: #fff5f5;
    border-left: 4px solid #fc8181;
    padding: 12px;
    border-radius: 4px;
    margin-bottom: 8px;
  }

  .violation-severity {
    font-size: 12px;
    font-weight: 600;
    color: #c53030;
    text-transform: uppercase;
    margin-bottom: 4px;
  }

  .violation-text {
    font-size: 14px;
    color: #742a2a;
  }

  .actions {
    display: flex;
    gap: 8px;
    margin-top: 16px;
  }

  .action-btn {
    flex: 1;
    background: #edf2f7;
    border: none;
    border-radius: 6px;
    padding: 8px 12px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
    color: #2d3748;
    transition: background 0.2s;
  }

  .action-btn:hover {
    background: #e2e8f0;
  }

  .action-btn.danger {
    background: #fed7d7;
    color: #c53030;
  }

  .action-btn.danger:hover {
    background: #feb2b2;
  }
</style>

<div class="performance-dashboard">
  <button class="dashboard-toggle" on:click={toggleDashboard}>
    {isVisible ? 'Hide' : 'Show'} Performance
  </button>

  {#if isVisible && showDetails}
    <div class="dashboard-content">
      <div class="dashboard-header">
        <h3>Performance Monitor</h3>
        <button class="close-btn" on:click={toggleDashboard}>×</button>
      </div>

      <div class="dashboard-body">
        {#if report}
          <div class="score-card">
            <p class="score-value">{Math.round(report.overallScore)}</p>
            <p class="score-label">Performance Score</p>
          </div>

          <div class="metrics-grid">
            {#if report.metrics.fcp !== undefined}
              <div class="metric-card {getMetricStatus('fcp', report.metrics.fcp)}">
                <div class="metric-label">FCP</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.fcp, 'ms')}
                  <span class="metric-unit">ms</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.lcp !== undefined}
              <div class="metric-card {getMetricStatus('lcp', report.metrics.lcp)}">
                <div class="metric-label">LCP</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.lcp, 'ms')}
                  <span class="metric-unit">ms</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.cls !== undefined}
              <div class="metric-card {getMetricStatus('cls', report.metrics.cls)}">
                <div class="metric-label">CLS</div>
                <div class="metric-value">
                  {report.metrics.cls.toFixed(3)}
                </div>
              </div>
            {/if}

            {#if report.metrics.fid !== undefined}
              <div class="metric-card {getMetricStatus('fid', report.metrics.fid)}">
                <div class="metric-label">FID</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.fid, 'ms')}
                  <span class="metric-unit">ms</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.memory !== undefined}
              <div class="metric-card {getMetricStatus('memory', report.metrics.memory)}">
                <div class="metric-label">Memory</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.memory, 'MB')}
                  <span class="metric-unit">MB</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.fps !== undefined}
              <div class="metric-card {getMetricStatus('fps', report.metrics.fps)}">
                <div class="metric-label">FPS</div>
                <div class="metric-value">
                  {Math.round(report.metrics.fps)}
                  <span class="metric-unit">fps</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.ttfb !== undefined}
              <div class="metric-card {getMetricStatus('ttfb', report.metrics.ttfb)}">
                <div class="metric-label">TTFB</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.ttfb, 'ms')}
                  <span class="metric-unit">ms</span>
                </div>
              </div>
            {/if}

            {#if report.metrics.loadTime !== undefined}
              <div class="metric-card {getMetricStatus('load-time', report.metrics.loadTime)}">
                <div class="metric-label">Load Time</div>
                <div class="metric-value">
                  {formatMetric(report.metrics.loadTime, 'ms')}
                  <span class="metric-unit">ms</span>
                </div>
              </div>
            {/if}
          </div>

          {#if report.budgetViolations.length > 0}
            <div class="violations-section">
              <div class="section-title">Budget Violations</div>
              {#each report.budgetViolations as violation}
                <div class="violation-item">
                  <div class="violation-severity">{violation.severity}</div>
                  <div class="violation-text">
                    {violation.metric.toUpperCase()}: {formatMetric(violation.actual, 'ms')} (budget: {formatMetric(violation.budget, 'ms')})
                  </div>
                </div>
              {/each}
            </div>
          {/if}

          <div class="actions">
            <button class="action-btn" on:click={() => window.location.reload()}>
              Refresh
            </button>
            <button class="action-btn danger" on:click={clearData}>
              Clear Data
            </button>
          </div>
        {:else}
          <p style="text-align: center; color: #718096; padding: 40px 0;">
            Collecting performance data...
          </p>
        {/if}
      </div>
    </div>
  {/if}
</div>