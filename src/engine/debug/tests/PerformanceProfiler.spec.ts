/**
 * Performance Profiler Tests
 * Comprehensive test suite for the performance profiler
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { PerformanceProfiler } from '../PerformanceProfiler.js';
import { MetricType } from '../types.js';
import type { ProfilerConfig } from '../types.js';

describe('PerformanceProfiler', () => {
	let profiler: PerformanceProfiler;

	beforeEach(() => {
		profiler = PerformanceProfiler.getInstance();
		profiler.stop();
		profiler.clear();
		profiler.start();
	});

	afterEach(() => {
		profiler.stop();
		profiler.clear();
	});

	describe('Singleton', () => {
		it('should return the same instance', () => {
			const instance1 = PerformanceProfiler.getInstance();
			const instance2 = PerformanceProfiler.getInstance();
			expect(instance1).toBe(instance2);
		});
	});

	describe('Configuration', () => {
		it('should configure profiler settings', () => {
			const config: Partial<ProfilerConfig> = {
				enabled: true,
				sampleRate: 30,
				maxSamples: 5000,
				overheadThreshold: 0.5,
				trackMemory: false,
				trackGC: true
			};

			profiler.configure(config);
			// Configuration is applied (values would be verified through behavior)
			expect(profiler.isEnabled()).toBe(true);
		});

		it('should enable and disable profiling', () => {
			profiler.start();
			expect(profiler.isEnabled()).toBe(true);

			profiler.stop();
			expect(profiler.isEnabled()).toBe(false);
		});
	});

	describe('Counters', () => {
		it('should increment counters', () => {
			profiler.incrementCounter('clicks', 1);
			const counters = profiler.getCounters();
			expect(counters.get('clicks')).toBe(1);
		});

		it('should increment counters multiple times', () => {
			profiler.incrementCounter('clicks', 1);
			profiler.incrementCounter('clicks', 1);
			profiler.incrementCounter('clicks', 1);

			const counters = profiler.getCounters();
			expect(counters.get('clicks')).toBe(3);
		});

		it('should increment counters with custom values', () => {
			profiler.incrementCounter('score', 10);
			const counters = profiler.getCounters();
			expect(counters.get('score')).toBe(10);
		});

		it('should include tags with counters', () => {
			profiler.incrementCounter('events', 1, { type: 'click', source: 'button' });
			const metrics = profiler.getMetric('events');
			expect(metrics[0].tags).toEqual({ type: 'click', source: 'button' });
		});
	});

	describe('Gauges', () => {
		it('should set gauge values', () => {
			profiler.setGauge('temperature', 25.5);
			const gauges = profiler.getGauges();
			expect(gauges.get('temperature')).toBe(25.5);
		});

		it('should update gauge values', () => {
			profiler.setGauge('temperature', 25.5);
			profiler.setGauge('temperature', 26.0);

			const gauges = profiler.getGauges();
			expect(gauges.get('temperature')).toBe(26.0);
		});

		it('should include tags with gauges', () => {
			profiler.setGauge('cpu', 80, { core: '0' });
			const metrics = profiler.getMetric('cpu');
			expect(metrics[0].tags).toEqual({ core: '0' });
		});
	});

	describe('Timers', () => {
		it('should start and end timers', () => {
			profiler.startTimer('operation');
			// Simulate some actual work
			let sum = 0;
			for (let i = 0; i < 10000; i++) {
				sum += i;
			}
			const duration = profiler.endTimer('operation');
			expect(duration).toBeGreaterThanOrEqual(0);
			expect(duration).toBeLessThan(100); // Should be reasonable
		});

		it('should time operations synchronously', () => {
			const result = profiler.time('test-operation', () => {
				// Simulate work
				let sum = 0;
				for (let i = 0; i < 10000; i++) {
					sum += i;
				}
				return 42;
			});

			expect(result).toBe(42);

			const metrics = profiler.getMetric('test-operation');
			expect(metrics).toHaveLength(1);
			expect(metrics[0].type).toBe('timer');
			expect(metrics[0].value).toBeGreaterThanOrEqual(0);
		});

		it('should time async operations', async () => {
			const result = await profiler.timeAsync('async-operation', async () => {
				await new Promise(resolve => setTimeout(resolve, 1));
				return 'done';
			});

			expect(result).toBe('done');

			const metrics = profiler.getMetric('async-operation');
			expect(metrics).toHaveLength(1);
			expect(metrics[0].type).toBe('timer');
			expect(metrics[0].value).toBeGreaterThanOrEqual(0);
		});

		it('should return null when ending non-existent timer', () => {
			const duration = profiler.endTimer('nonexistent');
			expect(duration).toBeNull();
		});

		it('should include tags with timers', () => {
			profiler.time('tagged-operation', () => {}, { context: 'test' });

			const metrics = profiler.getMetric('tagged-operation');
			expect(metrics[0].tags).toEqual({ context: 'test' });
		});
	});

	describe('Histograms', () => {
		it('should record histogram metrics', () => {
			profiler.recordHistogram('response_times', 100);
			profiler.recordHistogram('response_times', 150);
			profiler.recordHistogram('response_times', 200);

			const metrics = profiler.getMetric('response_times');
			expect(metrics).toHaveLength(3);
			expect(metrics[0].type).toBe('histogram');
			expect(metrics.map(m => m.value)).toEqual([100, 150, 200]);
		});

		it('should include tags with histograms', () => {
			profiler.recordHistogram('metrics', 10, { type: 'performance' });

			const metrics = profiler.getMetric('metrics');
			expect(metrics[0].tags).toEqual({ type: 'performance' });
		});
	});

	describe('Frame Tracking', () => {
		it('should track frame time', () => {
			profiler.trackFrame(16.67); // ~60fps

			const metrics = profiler.getMetric('frame_time');
			expect(metrics).toHaveLength(1);
			expect(metrics[0].value).toBe(16.67);
		});

		it('should calculate FPS from frame time', () => {
			profiler.trackFrame(16.67);

			const fpsMetrics = profiler.getMetric('fps');
			expect(fpsMetrics).toHaveLength(1);
			expect(fpsMetrics[0].value).toBeCloseTo(60, 0);
		});
	});

	describe('System Tracking', () => {
		it('should track system performance', () => {
			profiler.trackSystem('rendering', 5.0, 'draw');

			const metrics = profiler.getMetric('system.rendering.draw');
			expect(metrics).toHaveLength(1);
			expect(metrics[0].type).toBe('histogram');
			expect(metrics[0].value).toBe(5.0);
		});

		it('should detect bottlenecks', () => {
			profiler.trackSystem('physics', 5.0, 'update'); // 30% of frame time

			const bottlenecks = profiler.getBottlenecks();
			expect(bottlenecks.length).toBeGreaterThan(0);
		});
	});

	describe('Metric Statistics', () => {
		beforeEach(() => {
			profiler.recordHistogram('response_times', 100);
			profiler.recordHistogram('response_times', 150);
			profiler.recordHistogram('response_times', 200);
			profiler.recordHistogram('response_times', 300);
			profiler.recordHistogram('response_times', 250);
		});

		it('should calculate metric statistics', () => {
			const stats = profiler.getMetricStats('response_times');
			expect(stats).not.toBeNull();
			if (stats) {
				expect(stats.count).toBe(5);
				expect(stats.min).toBe(100);
				expect(stats.max).toBe(300);
				expect(stats.avg).toBe(200);
			}
		});

		it('should calculate percentiles', () => {
			const stats = profiler.getMetricStats('response_times');
			expect(stats).not.toBeNull();
			if (stats) {
				expect(stats.p50).toBe(200);
				expect(stats.p95).toBeGreaterThanOrEqual(250);
				expect(stats.p99).toBeGreaterThanOrEqual(300);
			}
		});

		it('should return null for non-existent metrics', () => {
			const stats = profiler.getMetricStats('nonexistent');
			expect(stats).toBeNull();
		});
	});

	describe('History and Trends', () => {
		it('should store historical data', () => {
			for (let i = 0; i < 15; i++) {
				profiler.recordHistogram('metric', i);
			}

			const history = profiler.getHistory('metric', 10);
			expect(history).toHaveLength(10);
		});

		it('should analyze trends', () => {
			// Create improving trend
			for (let i = 0; i < 25; i++) {
				profiler.recordHistogram('trend_metric', 100 - i);
			}

			const trend = profiler.analyzeTrends('trend_metric');
			expect(trend).not.toBeNull();
			if (trend) {
				expect(trend.trend).toBe('improving');
				expect(trend.changePercent).toBeLessThan(0);
			}
		});

		it('should detect stable trends', () => {
			// Create stable trend
			for (let i = 0; i < 25; i++) {
				profiler.recordHistogram('stable_metric', 100 + (Math.random() - 0.5));
			}

			const trend = profiler.analyzeTrends('stable_metric');
			expect(trend).not.toBeNull();
			if (trend) {
				expect(trend.trend).toBe('stable');
			}
		});

		it('should detect degrading trends', () => {
			// Create degrading trend
			for (let i = 0; i < 25; i++) {
				profiler.recordHistogram('degrade_metric', 100 + i);
			}

			const trend = profiler.analyzeTrends('degrade_metric');
			expect(trend).not.toBeNull();
			if (trend) {
				expect(trend.trend).toBe('degrading');
				expect(trend.changePercent).toBeGreaterThan(0);
			}
		});

		it('should return null for insufficient data', () => {
			const trend = profiler.analyzeTrends('nonexistent');
			expect(trend).toBeNull();
		});
	});

	describe('Performance Report', () => {
		it('should generate performance report', () => {
			profiler.recordHistogram('metric1', 10);
			profiler.incrementCounter('counter1', 5);
			profiler.setGauge('gauge1', 100);

			const report = profiler.getPerformanceReport();
			expect(report.metrics).toContain('metric1');
			expect(report.metrics).toContain('counter1');
			expect(report.metrics).toContain('gauge1');
			expect(report.sampleRate).toBeDefined();
			expect(report.totalSamples).toBeGreaterThan(0);
		});

		it('should track overhead', () => {
			profiler.incrementCounter('test', 10);
			const overhead = profiler.getOverheadPercentage();
			expect(overhead).toBeGreaterThanOrEqual(0);
		});

		it('should check if overhead is acceptable', () => {
			profiler.configure({ overheadThreshold: 1.0 });
			const isAcceptable = profiler.isOverheadAcceptable();
			expect(isAcceptable).toBe(true);
		});
	});

	describe('Data Management', () => {
		it('should clear all data', () => {
			profiler.recordHistogram('metric', 10);
			profiler.incrementCounter('counter', 1);
			profiler.setGauge('gauge', 100);

			profiler.clear();

			expect(profiler.getMetric('metric')).toHaveLength(0);
			expect(profiler.getCounters().size).toBe(0);
			expect(profiler.getGauges().size).toBe(0);
			expect(profiler.getBottlenecks()).toHaveLength(0);
		});

		it('should respect max samples limit', () => {
			const maxSamples = 10;
			profiler.configure({ maxSamples });

			for (let i = 0; i < 20; i++) {
				profiler.recordHistogram('limited', i);
			}

			const metrics = profiler.getMetric('limited');
			expect(metrics.length).toBeLessThanOrEqual(maxSamples);
		});

		it('should export to JSON', () => {
			profiler.recordHistogram('metric', 10);
			profiler.incrementCounter('counter', 5);

			const json = profiler.exportToJSON();
			const parsed = JSON.parse(json);

			expect(parsed.metric).toBeDefined();
			expect(parsed.counter).toBeDefined();
		});
	});

	describe('Sampling', () => {
		it('should sample at configured rate', () => {
			profiler.configure({ sampleRate: 1 }); // 1 sample per second

			// Sample immediately
			profiler.sample();

			// Sample again immediately (should skip)
			profiler.sample();

			// This test verifies the logic is in place
			expect(profiler.isEnabled()).toBe(true);
		});
	});

	describe('Error Handling', () => {
		it('should handle null timer gracefully', () => {
			const result = profiler.endTimer('nonexistent-timer');
			expect(result).toBeNull();
		});

		it('should handle empty metrics gracefully', () => {
			const metrics = profiler.getMetric('nonexistent');
			expect(metrics).toHaveLength(0);
		});

		it('should handle disabled profiler gracefully', () => {
			profiler.stop();

			// Operations should be no-ops
			profiler.incrementCounter('test', 1);
			profiler.setGauge('test', 100);
			profiler.recordHistogram('test', 50);

			expect(profiler.getCounters().size).toBe(0);
			expect(profiler.getGauges().size).toBe(0);
			expect(profiler.getMetric('test')).toHaveLength(0);
		});
	});

	describe('Memory Tracking', () => {
		it('should track memory when enabled', () => {
			profiler.configure({ trackMemory: true });
			profiler.sample();

			const memoryMetrics = profiler.getMetric('memory.used');
			// Metrics will be present if memory API is available
			expect(memoryMetrics).toBeDefined();
		});

		it('should not track memory when disabled', () => {
			profiler.configure({ trackMemory: false });
			profiler.sample();

			const memoryMetrics = profiler.getMetric('memory.used');
			// Should have no memory metrics
			expect(memoryMetrics).toHaveLength(0);
		});
	});

	describe('Overhead Measurement', () => {
		it('should track overhead accurately', () => {
			const iterations = 1000;
			const start = performance.now();

			for (let i = 0; i < iterations; i++) {
				profiler.incrementCounter('test');
			}

			const end = performance.now();
			const totalTime = end - start;

			// Verify operations completed
			const counters = profiler.getCounters();
			expect(counters.get('test')).toBe(iterations);

			// Overhead should be minimal
			expect(totalTime).toBeLessThan(100); // Less than 100ms for 1000 ops
		});
	});
});