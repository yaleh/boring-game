/**
 * Performance Profiler
 * Low-overhead performance tracking and bottleneck detection
 */

import { MetricType } from './types.js';
import type {
	ProfilerConfig,
	MetricData,
	PerformanceBottleneck
} from './types.js';
import { Logger } from './Logger.js';

export class PerformanceProfiler {
	private static instance: PerformanceProfiler;
	private config: ProfilerConfig;
	private logger: Logger;
	private enabled = false;

	// Metrics storage
	private metrics: Map<string, MetricData[]> = new Map();
	private activeTimers: Map<string, { start: number; tags?: Record<string, string | number> }> = new Map();
	private counters: Map<string, { value: number; tags?: Record<string, string | number> }> = new Map();
	private gauges: Map<string, { value: number; tags?: Record<string, string | number> }> = new Map();

	// Sampling
	private sampleInterval: number;
	private lastSampleTime = 0;
	private overheadAccumulator = 0;
	private totalOverhead = 0;

	// Historical data for trend analysis
	private history: Map<string, MetricData[]> = new Map();
	private maxHistorySamples = 1000;

	// Bottleneck detection
	private bottlenecks: PerformanceBottleneck[] = [];
	private systemDurations: Map<string, { total: number; count: number; lastUpdate: number }> = new Map();

	private constructor() {
		this.logger = Logger.getInstance();
		this.config = {
			enabled: true,
			sampleRate: 60, // 60 samples per second
			maxSamples: 10000,
			overheadThreshold: 1.0, // 1% overhead threshold
			trackMemory: true,
			trackGC: false
		};

		this.sampleInterval = 1000 / this.config.sampleRate;
	}

	static getInstance(): PerformanceProfiler {
		if (!PerformanceProfiler.instance) {
			PerformanceProfiler.instance = new PerformanceProfiler();
		}
		return PerformanceProfiler.instance;
	}

	/**
	 * Configure profiler
	 */
	configure(config: Partial<ProfilerConfig>): void {
		const start = this.logger.isEnabled() ? performance.now() : 0;

		this.config = { ...this.config, ...config };

		if (this.config.sampleRate > 0) {
			this.sampleInterval = 1000 / this.config.sampleRate;
		}

		if (start > 0) {
			const overhead = performance.now() - start;
			this.totalOverhead += overhead;
		}
	}

	/**
	 * Start profiling
	 */
	start(): void {
		this.enabled = true;
		this.logger.debug('Profiler', 'Performance profiler started');
	}

	/**
	 * Stop profiling
	 */
	stop(): void {
		this.enabled = false;
		this.activeTimers.clear();
		this.logger.debug('Profiler', 'Performance profiler stopped');
	}

	/**
	 * Check if profiler is enabled
	 */
	isEnabled(): boolean {
		return this.enabled && this.config.enabled;
	}

	/**
	 * Increment a counter
	 */
	incrementCounter(name: string, value = 1, tags?: Record<string, string | number>): void {
		if (!this.isEnabled()) return;

		const start = this.measureOverhead();
		const counter = this.counters.get(name) || { value: 0 };
		counter.value += value;
		counter.tags = tags;
		this.counters.set(name, counter);

		this.recordMetric(name, MetricType.COUNTER, counter.value, tags);
		this.measureOverheadEnd(start);
	}

	/**
	 * Set a gauge value
	 */
	setGauge(name: string, value: number, tags?: Record<string, string | number>): void {
		if (!this.isEnabled()) return;

		const start = this.measureOverhead();
		this.gauges.set(name, { value, tags });
		this.recordMetric(name, MetricType.GAUGE, value, tags);
		this.measureOverheadEnd(start);
	}

	/**
	 * Start a timer
	 */
	startTimer(name: string, tags?: Record<string, string | number>): void {
		if (!this.isEnabled()) return;

		const start = this.measureOverhead();
		this.activeTimers.set(name, { start: performance.now(), tags });
		this.measureOverheadEnd(start);
	}

	/**
	 * End a timer and record duration
	 */
	endTimer(name: string): number | null {
		if (!this.isEnabled()) return null;

		const start = this.measureOverhead();

		const timer = this.activeTimers.get(name);
		if (!timer) {
			this.logger.warn('Profiler', `No active timer found for: ${name}`);
			return null;
		}

		const duration = performance.now() - timer.start;
		this.activeTimers.delete(name);

		this.recordMetric(name, MetricType.TIMER, duration, timer.tags);
		this.measureOverheadEnd(start);

		return duration;
	}

	/**
	 * Time an operation
	 */
	time<T>(name: string, operation: () => T, tags?: Record<string, string | number>): T {
		this.startTimer(name, tags);

		try {
			const result = operation();
			return result;
		} finally {
			this.endTimer(name);
		}
	}

	/**
	 * Time an async operation
	 */
	async timeAsync<T>(name: string, operation: () => Promise<T>, tags?: Record<string, string | number>): Promise<T> {
		this.startTimer(name, tags);

		try {
			const result = await operation();
			return result;
		} finally {
			this.endTimer(name);
		}
	}

	/**
	 * Record a histogram metric
	 */
	recordHistogram(name: string, value: number, tags?: Record<string, string | number>): void {
		if (!this.isEnabled()) return;

		const start = this.measureOverhead();
		this.recordMetric(name, MetricType.HISTOGRAM, value, tags);
		this.measureOverheadEnd(start);
	}

	/**
	 * Record a metric
	 */
	private recordMetric(name: string, type: MetricType, value: number, tags?: Record<string, string | number>): void {
		const metric: MetricData = {
			name,
			type,
			value,
			timestamp: performance.now(),
			tags
		};

		// Add to current metrics
		if (!this.metrics.has(name)) {
			this.metrics.set(name, []);
		}
		const metrics = this.metrics.get(name)!;
		metrics.push(metric);

		// Trim if needed
		if (metrics.length > this.config.maxSamples) {
			metrics.shift();
		}

		// Add to history
		if (!this.history.has(name)) {
			this.history.set(name, []);
		}
		const history = this.history.get(name)!;
		history.push(metric);

		if (history.length > this.maxHistorySamples) {
			history.shift();
		}
	}

	/**
	 * Get metric by name
	 */
	getMetric(name: string): MetricData[] {
		return this.metrics.get(name) || [];
	}

	/**
	 * Get all metrics
	 */
	getAllMetrics(): Map<string, MetricData[]> {
		return new Map(this.metrics);
	}

	/**
	 * Get current counter values
	 */
	getCounters(): Map<string, number> {
		const result = new Map<string, number>();
		this.counters.forEach((value, key) => {
			result.set(key, value.value);
		});
		return result;
	}

	/**
	 * Get current gauge values
	 */
	getGauges(): Map<string, number> {
		const result = new Map<string, number>();
		this.gauges.forEach((value, key) => {
			result.set(key, value.value);
		});
		return result;
	}

	/**
	 * Get metric statistics
	 */
	getMetricStats(name: string): {
		count: number;
		min: number;
		max: number;
		avg: number;
		latest: number;
		p50: number;
		p95: number;
		p99: number;
	} | null {
		const metrics = this.metrics.get(name);
		if (!metrics || metrics.length === 0) {
			return null;
		}

		const values = metrics.map(m => m.value);
		const sorted = [...values].sort((a, b) => a - b);

		return {
			count: values.length,
			min: sorted[0],
			max: sorted[sorted.length - 1],
			avg: values.reduce((a, b) => a + b, 0) / values.length,
			latest: values[values.length - 1],
			p50: this.percentile(sorted, 0.50),
			p95: this.percentile(sorted, 0.95),
			p99: this.percentile(sorted, 0.99)
		};
	}

	/**
	 * Track frame time
	 */
	trackFrame(frameTime: number): void {
		if (!this.isEnabled()) return;

		this.recordMetric('frame_time', MetricType.GAUGE, frameTime);
		this.setGauge('fps', 1000 / frameTime);
	}

	/**
	 * Track system performance
	 */
	trackSystem(system: string, duration: number, operation: string): void {
		if (!this.isEnabled()) return;

		const key = `${system}:${operation}`;
		const data = this.systemDurations.get(key) || { total: 0, count: 0, lastUpdate: 0 };
		data.total += duration;
		data.count += 1;
		data.lastUpdate = performance.now();
		this.systemDurations.set(key, data);

		this.recordHistogram(`system.${system}.${operation}`, duration);

		// Check for bottlenecks
		const percentage = (duration / frameTime) * 100;
		if (percentage > 10) {
			// System taking more than 10% of frame time
			this.detectBottleneck(system, operation, duration, percentage);
		}
	}

	/**
	 * Detect performance bottlenecks
	 */
	private detectBottleneck(
		system: string,
		operation: string,
		duration: number,
		percentage: number
	): void {
		const callsPerFrame = 1; // Simplified
		const existing = this.bottlenecks.find(
			b => b.system === system && b.operation === operation
		);

		if (existing) {
			existing.duration = duration;
			existing.percentage = percentage;
			existing.callsPerFrame = callsPerFrame;
		} else {
			this.bottlenecks.push({
				system,
				operation,
				duration,
				percentage,
				callsPerFrame,
				trend: 'stable'
			});
		}
	}

	/**
	 * Get bottlenecks
	 */
	getBottlenecks(): PerformanceBottleneck[] {
		return [...this.bottlenecks];
	}

	/**
	 * Get overhead percentage
	 */
	getOverheadPercentage(): number {
		const totalTime = this.totalOverhead;
		// Simplified calculation - in real scenario, would track actual game time
		return (totalTime / 10000) * 100; // Assuming 10 seconds of game time
	}

	/**
	 * Check if overhead is within threshold
	 */
	isOverheadAcceptable(): boolean {
		return this.getOverheadPercentage() <= this.config.overheadThreshold;
	}

	/**
	 * Get performance report
	 */
	getPerformanceReport(): {
		metrics: string[];
		bottlenecks: PerformanceBottleneck[];
		overhead: number;
		sampleRate: number;
		totalSamples: number;
	} {
		return {
			metrics: Array.from(this.metrics.keys()),
			bottlenecks: this.getBottlenecks(),
			overhead: this.getOverheadPercentage(),
			sampleRate: this.config.sampleRate,
			totalSamples: Array.from(this.metrics.values()).reduce((sum, m) => sum + m.length, 0)
		};
	}

	/**
	 * Clear all metrics
	 */
	clear(): void {
		this.metrics.clear();
		this.history.clear();
		this.counters.clear();
		this.gauges.clear();
		this.bottlenecks = [];
		this.systemDurations.clear();
	}

	/**
	 * Export metrics to JSON
	 */
	exportToJSON(): string {
		const data: Record<string, unknown> = {};
		this.metrics.forEach((value, key) => {
			data[key] = value;
		});
		return JSON.stringify(data, null, 2);
	}

	/**
	 * Measure overhead
	 */
	private measureOverhead(): number {
		return this.isEnabled() ? performance.now() : 0;
	}

	/**
	 * End overhead measurement
	 */
	private measureOverheadEnd(start: number): void {
		if (start > 0) {
			const overhead = performance.now() - start;
			this.overheadAccumulator += overhead;
			this.totalOverhead += overhead;
		}
	}

	/**
	 * Calculate percentile from sorted array
	 */
	private percentile(sorted: number[], p: number): number {
		const index = Math.ceil(sorted.length * p) - 1;
		return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
	}

	/**
	 * Sample at configured rate
	 */
	sample(): void {
		if (!this.isEnabled()) return;

		const now = performance.now();
		if (now - this.lastSampleTime < this.sampleInterval) {
			return;
		}

		this.lastSampleTime = now;

		// Sample frame rate
		if (this.config.trackMemory) {
			const memInfo = (performance as any).memory;
			if (memInfo) {
				this.setGauge('memory.used', memInfo.usedJSHeapSize);
				this.setGauge('memory.total', memInfo.totalJSHeapSize);
				this.setGauge('memory.limit', memInfo.jsHeapSizeLimit);
			}
		}
	}

	/**
	 * Get historical data for trend analysis
	 */
	getHistory(name: string, limit = 100): MetricData[] {
		const history = this.history.get(name);
		if (!history) return [];

		return history.slice(-limit);
	}

	/**
	 * Analyze trends
	 */
	analyzeTrends(name: string): {
		trend: 'improving' | 'stable' | 'degrading';
		changePercent: number;
	} | null {
		const history = this.getHistory(name, 100);
		if (history.length < 10) return null;

		const recent = history.slice(-10);
		const earlier = history.slice(-20, -10);

		const recentAvg = recent.reduce((sum, m) => sum + m.value, 0) / recent.length;
		const earlierAvg = earlier.reduce((sum, m) => sum + m.value, 0) / earlier.length;

		const changePercent = ((recentAvg - earlierAvg) / earlierAvg) * 100;

		let trend: 'improving' | 'stable' | 'degrading';
		if (changePercent < -5) trend = 'improving';
		else if (changePercent > 5) trend = 'degrading';
		else trend = 'stable';

		return { trend, changePercent };
	}
}

// Global frame time variable for bottleneck detection
let frameTime = 16.67; // Default 60fps

/**
 * Set current frame time
 */
export function setFrameTime(ft: number): void {
	frameTime = ft;
}