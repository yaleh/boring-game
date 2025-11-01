/**
 * Memory Profiler
 * Memory usage tracking and leak detection
 */

import type {
	MemorySnapshot,
	MemoryLeakDetection
} from './types.js';
import { Logger } from './Logger.js';

export class MemoryProfiler {
	private static instance: MemoryProfiler;
	private logger: Logger;
	private enabled = false;

	// Memory tracking
	private snapshots: MemorySnapshot[] = [];
	private maxSnapshots = 100;
	private snapshotInterval: number;
	private lastSnapshotTime = 0;

	// Leak detection
	private leakDetectionThreshold: number; // bytes per second
	private suspiciousGrowthRate: number; // bytes per second
	private objectTypeTracking = new Map<string, { count: number; size: number; timestamp: number }>();

	// Allocation tracking
	private allocations: { size: number; timestamp: number; stack?: string }[] = [];
	private maxAllocations = 1000;

	private constructor() {
		this.logger = Logger.getInstance();
		this.snapshotInterval = 5000; // 5 seconds
		this.leakDetectionThreshold = 1024 * 1024; // 1MB per second
		this.suspiciousGrowthRate = 512 * 1024; // 512KB per second
	}

	static getInstance(): MemoryProfiler {
		if (!MemoryProfiler.instance) {
			MemoryProfiler.instance = new MemoryProfiler();
		}
		return MemoryProfiler.instance;
	}

	/**
	 * Configure memory profiler
	 */
	configure(config: {
		enabled?: boolean;
		snapshotInterval?: number;
		leakDetectionThreshold?: number;
		trackAllocations?: boolean;
		maxSnapshots?: number;
	}): void {
		if (config.enabled !== undefined) this.enabled = config.enabled;
		if (config.snapshotInterval !== undefined) this.snapshotInterval = config.snapshotInterval;
		if (config.leakDetectionThreshold !== undefined) this.leakDetectionThreshold = config.leakDetectionThreshold;
		if (config.maxSnapshots !== undefined) this.maxSnapshots = config.maxSnapshots;
	}

	/**
	 * Start profiling
	 */
	start(): void {
		this.enabled = true;
		this.logger.debug('MemoryProfiler', 'Memory profiler started');
	}

	/**
	 * Stop profiling
	 */
	stop(): void {
		this.enabled = false;
		this.logger.debug('MemoryProfiler', 'Memory profiler stopped');
	}

	/**
	 * Check if profiler is enabled
	 */
	isEnabled(): boolean {
		return this.enabled;
	}

	/**
	 * Take a memory snapshot
	 */
	snapshot(): MemorySnapshot {
		const memInfo = (performance as any).memory;

		if (!memInfo) {
			this.logger.warn('MemoryProfiler', 'Memory API not available');
			throw new Error('Memory API not available in this environment');
		}

		const snapshot: MemorySnapshot = {
			timestamp: Date.now(),
			usedJSHeapSize: memInfo.usedJSHeapSize,
			totalJSHeapSize: memInfo.totalJSHeapSize,
			jsHeapSizeLimit: memInfo.jsHeapSizeLimit,
			objectsByType: this.getObjectTypeBreakdown()
		};

		this.snapshots.push(snapshot);

		if (this.snapshots.length > this.maxSnapshots) {
			this.snapshots.shift();
		}

		this.logger.trace('MemoryProfiler', `Snapshot: ${(snapshot.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`);

		return snapshot;
	}

	/**
	 * Get current memory usage
	 */
	getCurrentUsage(): {
		used: number;
		total: number;
		limit: number;
		percentage: number;
	} | null {
		const memInfo = (performance as any).memory;

		if (!memInfo) {
			return null;
		}

		return {
			used: memInfo.usedJSHeapSize,
			total: memInfo.totalJSHeapSize,
			limit: memInfo.jsHeapSizeLimit,
			percentage: (memInfo.usedJSHeapSize / memInfo.jsHeapSizeLimit) * 100
		};
	}

	/**
	 * Get all snapshots
	 */
	getSnapshots(): MemorySnapshot[] {
		return [...this.snapshots];
	}

	/**
	 * Get latest snapshot
	 */
	getLatestSnapshot(): MemorySnapshot | null {
		return this.snapshots.length > 0 ? this.snapshots[this.snapshots.length - 1] : null;
	}

	/**
	 * Get memory growth between two snapshots
	 */
	getMemoryGrowth(fromSnapshot?: MemorySnapshot, toSnapshot?: MemorySnapshot): {
		usedGrowth: number;
		totalGrowth: number;
		growthRate: number; // bytes per second
		duration: number; // seconds
	} | null {
		const start = fromSnapshot || (this.snapshots.length > 0 ? this.snapshots[0] : null);
		const end = toSnapshot || (this.snapshots.length > 0 ? this.snapshots[this.snapshots.length - 1] : null);

		if (!start || !end) {
			return null;
		}

		const duration = (end.timestamp - start.timestamp) / 1000;
		const usedGrowth = end.usedJSHeapSize - start.usedJSHeapSize;
		const totalGrowth = end.totalJSHeapSize - start.totalJSHeapSize;
		const growthRate = duration > 0 ? usedGrowth / duration : 0;

		return {
			usedGrowth,
			totalGrowth,
			growthRate,
			duration
		};
	}

	/**
	 * Detect memory leaks
	 */
	detectLeaks(): MemoryLeakDetection | null {
		if (this.snapshots.length < 2) {
			this.logger.warn('MemoryProfiler', 'Not enough snapshots for leak detection');
			return null;
		}

		const growth = this.getMemoryGrowth();
		if (!growth) {
			return null;
		}

		const isLeaking = growth.growthRate > this.leakDetectionThreshold;
		const suspiciousTypes = this.detectSuspiciousObjectTypes();

		const latest = this.getLatestSnapshot();
		if (!latest) return null;

		this.logger.debug('MemoryProfiler', `Leak detection: ${isLeaking ? 'LEAK DETECTED' : 'No leak'} (${growth.growthRate.toFixed(2)} bytes/sec)`);

		return {
			isLeaking,
			growthRate: growth.growthRate,
			suspiciousTypes,
			snapshot: latest
		};
	}

	/**
	 * Track allocation
	 */
	trackAllocation(size: number, stack?: string): void {
		if (!this.enabled) return;

		const allocation = {
			size,
			timestamp: Date.now(),
			stack
		};

		this.allocations.push(allocation);

		if (this.allocations.length > this.maxAllocations) {
			this.allocations.shift();
		}

		this.logger.trace('MemoryProfiler', `Allocation tracked: ${size} bytes`);
	}

	/**
	 * Get allocation statistics
	 */
	getAllocationStats(): {
		totalAllocations: number;
		totalSize: number;
		averageSize: number;
		recentAllocations: number;
		largestAllocation: number | null;
	} {
		if (this.allocations.length === 0) {
			return {
				totalAllocations: 0,
				totalSize: 0,
				averageSize: 0,
				recentAllocations: 0,
				largestAllocation: null
			};
		}

		const totalSize = this.allocations.reduce((sum, a) => sum + a.size, 0);
		const largestAllocation = Math.max(...this.allocations.map(a => a.size));

		// Recent allocations (last 1 second)
		const now = Date.now();
		const recentAllocations = this.allocations.filter(
			a => now - a.timestamp < 1000
		).length;

		return {
			totalAllocations: this.allocations.length,
			totalSize,
			averageSize: totalSize / this.allocations.length,
			recentAllocations,
			largestAllocation
		};
	}

	/**
	 * Get memory usage trend
	 */
	getMemoryTrend(limit = 10): {
		timestamp: number;
		used: number;
		total: number;
		percentage: number;
	}[] {
		const snapshots = this.snapshots.slice(-limit);

		return snapshots.map(s => ({
			timestamp: s.timestamp,
			used: s.usedJSHeapSize,
			total: s.totalJSHeapSize,
			percentage: (s.usedJSHeapSize / s.jsHeapSizeLimit) * 100
		}));
	}

	/**
	 * Get object type breakdown
	 */
	getObjectTypeBreakdown(): Record<string, number> {
		// This is a simplified implementation
		// In a real scenario, you'd use performance.memory.objectTypes if available
		// or implement heap traversal

		const types: Record<string, number> = {
			objects: 0,
			arrays: 0,
			strings: 0,
			functions: 0
		};

		// Track what we can observe
		this.objectTypeTracking.forEach((value, type) => {
			types[type] = value.count;
		});

		return types;
	}

	/**
	 * Track object type
	 */
	trackObjectType(type: string, size: number): void {
		const existing = this.objectTypeTracking.get(type);
		if (existing) {
			existing.count++;
			existing.size += size;
			existing.timestamp = Date.now();
		} else {
			this.objectTypeTracking.set(type, {
				count: 1,
				size,
				timestamp: Date.now()
			});
		}
	}

	/**
	 * Detect suspicious object types (rapidly increasing)
	 */
	private detectSuspiciousObjectTypes(): string[] {
		const suspicious: string[] = [];

		this.objectTypeTracking.forEach((value, type) => {
			const growth = this.calculateObjectTypeGrowth(type);
			if (growth > 100) { // More than 100 objects per second
				suspicious.push(type);
			}
		});

		return suspicious;
	}

	/**
	 * Calculate object type growth rate
	 */
	private calculateObjectTypeGrowth(type: string): number {
		const now = Date.now();
		const oneSecondAgo = now - 1000;

		// Get previous snapshot (simplified)
		const current = this.objectTypeTracking.get(type);
		if (!current) return 0;

		// This is a simplified calculation
		// In a real implementation, you'd track historical data per type
		return current.count / ((now - current.timestamp) / 1000);
	}

	/**
	 * Get memory report
	 */
	getMemoryReport(): {
		current: {
			used: number;
			total: number;
			limit: number;
			percentage: number;
		} | null;
		trend: {
			timestamp: number;
			used: number;
			total: number;
			percentage: number;
		}[];
		leakDetection: MemoryLeakDetection | null;
		allocationStats: ReturnType<MemoryProfiler['getAllocationStats']>;
		snapshots: number;
	} {
		return {
			current: this.getCurrentUsage(),
			trend: this.getMemoryTrend(),
			leakDetection: this.detectLeaks(),
			allocationStats: this.getAllocationStats(),
			snapshots: this.snapshots.length
		};
	}

	/**
	 * Export snapshots to JSON
	 */
	exportToJSON(): string {
		return JSON.stringify(this.snapshots, null, 2);
	}

	/**
	 * Clear all data
	 */
	clear(): void {
		this.snapshots = [];
		this.allocations = [];
		this.objectTypeTracking.clear();
		this.logger.debug('MemoryProfiler', 'All memory profiling data cleared');
	}

	/**
	 * Force garbage collection (if available)
	 */
	forceGC(): void {
		if (typeof window !== 'undefined' && 'gc' in window) {
			(window as any).gc();
			this.logger.debug('MemoryProfiler', 'Garbage collection forced');
		} else {
			this.logger.warn('MemoryProfiler', 'Garbage collection not available');
		}
	}

	/**
	 * Check if memory pressure is high
	 */
	isHighMemoryPressure(): boolean {
		const usage = this.getCurrentUsage();
		if (!usage) return false;

		// Consider high pressure if using more than 80% of heap
		return usage.percentage > 80;
	}

	/**
	 * Get memory efficiency score (0-100)
	 */
	getEfficiencyScore(): number {
		const usage = this.getCurrentUsage();
		if (!usage) return 100;

		// Score based on:
		// - Heap usage percentage (lower is better)
		// - Growth rate (stable is better)
		// - Allocation pattern (controlled is better)

		const heapScore = Math.max(0, 100 - usage.percentage);

		let growthScore = 100;
		const leak = this.detectLeaks();
		if (leak && leak.growthRate > 0) {
			growthScore = Math.max(0, 100 - (leak.growthRate / 1024 / 1024) * 100);
		}

		const allocationStats = this.getAllocationStats();
		let allocationScore = 100;
		if (allocationStats.averageSize > 1024 * 1024) { // > 1MB average
			allocationScore = Math.max(0, 100 - allocationStats.averageSize / 1024 / 1024);
		}

		return Math.round((heapScore * 0.5 + growthScore * 0.3 + allocationScore * 0.2));
	}

	/**
	 * Automatically take snapshot at interval
	 */
	autoSnapshot(): void {
		if (!this.enabled) return;

		const now = performance.now();
		if (now - this.lastSnapshotTime < this.snapshotInterval) {
			return;
		}

		this.lastSnapshotTime = now;

		try {
			this.snapshot();
		} catch (err) {
			this.logger.error('MemoryProfiler', 'Failed to take snapshot', err as Error);
		}
	}
}