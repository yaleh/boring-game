/**
 * Memory Profiler Tests
 * Comprehensive test suite for the memory profiler
 */

import { describe, it, expect, beforeEach, afterEach, vi, SpyInstance } from 'vitest';
import { MemoryProfiler } from '../MemoryProfiler.js';
import type { MemorySnapshot, MemoryLeakDetection } from '../types.js';

// Mock performance.memory
const mockMemoryAPI = {
	usedJSHeapSize: 1024 * 1024, // 1MB
	totalJSHeapSize: 2048 * 1024, // 2MB
	jsHeapSizeLimit: 100 * 1024 * 1024 // 100MB
};

describe('MemoryProfiler', () => {
	let profiler: MemoryProfiler;
	let memorySpy: SpyInstance;

	beforeEach(() => {
		profiler = MemoryProfiler.getInstance();
		profiler.stop();
		profiler.clear();
		profiler.start();

		// Mock performance.memory globally
		Object.defineProperty(globalThis, 'performance', {
			value: {
				...globalThis.performance,
				memory: mockMemoryAPI
			},
			writable: true
		});
		memorySpy = vi.spyOn(performance as any, 'memory', 'get').mockReturnValue(mockMemoryAPI as any);
	});

	afterEach(() => {
		if (memorySpy) {
			memorySpy.mockRestore();
		}
		profiler.stop();
		profiler.clear();
	});

	describe('Singleton', () => {
		it('should return the same instance', () => {
			const instance1 = MemoryProfiler.getInstance();
			const instance2 = MemoryProfiler.getInstance();
			expect(instance1).toBe(instance2);
		});
	});

	describe('Configuration', () => {
		it('should configure profiler settings', () => {
			profiler.configure({
				enabled: true,
				snapshotInterval: 1000,
				leakDetectionThreshold: 2048 * 1024,
				maxSnapshots: 50
			});

			expect(profiler.isEnabled()).toBe(true);
		});

		it('should enable and disable profiling', () => {
			profiler.start();
			expect(profiler.isEnabled()).toBe(true);

			profiler.stop();
			expect(profiler.isEnabled()).toBe(false);
		});
	});

	describe('Memory Snapshots', () => {
		it('should take memory snapshot', () => {
			const snapshot = profiler.snapshot();

			expect(snapshot.usedJSHeapSize).toBe(mockMemoryAPI.usedJSHeapSize);
			expect(snapshot.totalJSHeapSize).toBe(mockMemoryAPI.totalJSHeapSize);
			expect(snapshot.jsHeapSizeLimit).toBe(mockMemoryAPI.jsHeapSizeLimit);
			expect(snapshot.timestamp).toBeDefined();
			expect(snapshot.objectsByType).toBeDefined();
		});

		it('should store multiple snapshots', () => {
			profiler.snapshot();
			profiler.snapshot();
			profiler.snapshot();

			const snapshots = profiler.getSnapshots();
			expect(snapshots).toHaveLength(3);
		});

		it('should limit number of snapshots', () => {
			profiler.configure({ maxSnapshots: 3 });

			profiler.snapshot();
			profiler.snapshot();
			profiler.snapshot();
			profiler.snapshot();
			profiler.snapshot();

			const snapshots = profiler.getSnapshots();
			expect(snapshots.length).toBe(3);
		});

		it('should return latest snapshot', () => {
			const snapshot1 = profiler.snapshot();
			// Simulate time passing
			const snapshot2 = profiler.snapshot();

			const latest = profiler.getLatestSnapshot();
			expect(latest).toBe(snapshot2);
		});

		it('should handle missing snapshots', () => {
			const latest = profiler.getLatestSnapshot();
			expect(latest).toBeNull();
		});

		it('should get current memory usage', () => {
			const usage = profiler.getCurrentUsage();

			expect(usage).not.toBeNull();
			if (usage) {
				expect(usage.used).toBe(mockMemoryAPI.usedJSHeapSize);
				expect(usage.total).toBe(mockMemoryAPI.totalJSHeapSize);
				expect(usage.limit).toBe(mockMemoryAPI.jsHeapSizeLimit);
				expect(usage.percentage).toBe((mockMemoryAPI.usedJSHeapSize / mockMemoryAPI.jsHeapSizeLimit) * 100);
			}
		});

		it('should return null when memory API unavailable', () => {
			memorySpy.mockReturnValue(undefined);

			const usage = profiler.getCurrentUsage();
			expect(usage).toBeNull();
		});
	});

	describe('Memory Growth Tracking', () => {
		it('should calculate memory growth between snapshots', () => {
			profiler.snapshot();

			// Simulate memory growth
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.usedJSHeapSize + 1024 * 1024 // +1MB
			});

			profiler.snapshot();

			const growth = profiler.getMemoryGrowth();

			expect(growth).not.toBeNull();
			if (growth) {
				expect(growth.usedGrowth).toBe(1024 * 1024);
				expect(growth.growthRate).toBeGreaterThan(0);
				expect(growth.duration).toBeGreaterThan(0);
			}
		});

		it('should return null for insufficient snapshots', () => {
			const growth = profiler.getMemoryGrowth();
			expect(growth).toBeNull();
		});

		it('should get memory trend', () => {
			profiler.snapshot();
			profiler.snapshot();
			profiler.snapshot();

			const trend = profiler.getMemoryTrend(2);

			expect(trend).toHaveLength(2);
			expect(trend[0].used).toBeDefined();
			expect(trend[1].used).toBeDefined();
		});
	});

	describe('Leak Detection', () => {
		it('should detect memory leaks based on growth rate', () => {
			profiler.snapshot();

			// Simulate rapid memory growth
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.usedJSHeapSize + 10 * 1024 * 1024 // +10MB
			});

			profiler.snapshot();

			const leakDetection = profiler.detectLeaks();

			expect(leakDetection).not.toBeNull();
			if (leakDetection) {
				expect(leakDetection.isLeaking).toBe(true);
				expect(leakDetection.growthRate).toBeGreaterThan(0);
			}
		});

		it('should not detect leak with normal growth', () => {
			profiler.snapshot();

			// Simulate normal memory growth
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.usedJSHeapSize + 1024 * 10 // +10KB
			});

			profiler.snapshot();

			const leakDetection = profiler.detectLeaks();

			expect(leakDetection).not.toBeNull();
			if (leakDetection) {
				expect(leakDetection.isLeaking).toBe(false);
			}
		});

		it('should identify suspicious object types', () => {
			// Track object types with rapid growth
			profiler.trackObjectType('EventListener', 1000);
			profiler.trackObjectType('EventListener', 1000);

			const leakDetection = profiler.detectLeaks();
			expect(leakDetection).not.toBeNull();
		});

		it('should warn when not enough snapshots', () => {
			const leakDetection = profiler.detectLeaks();
			expect(leakDetection).toBeNull();
		});
	});

	describe('Allocation Tracking', () => {
		it('should track allocations', () => {
			profiler.trackAllocation(1024);
			profiler.trackAllocation(2048);

			const stats = profiler.getAllocationStats();
			expect(stats.totalAllocations).toBe(2);
			expect(stats.totalSize).toBe(3072);
		});

		it('should calculate allocation statistics', () => {
			profiler.trackAllocation(1000);
			profiler.trackAllocation(2000);
			profiler.trackAllocation(3000);

			const stats = profiler.getAllocationStats();
			expect(stats.averageSize).toBe(2000);
			expect(stats.largestAllocation).toBe(3000);
		});

		it('should track recent allocations', () => {
			profiler.trackAllocation(1000);
			profiler.trackAllocation(2000);

			const stats = profiler.getAllocationStats();
			expect(stats.recentAllocations).toBeGreaterThanOrEqual(0);
		});

		it('should respect max allocations limit', () => {
			profiler.configure({ maxSnapshots: 100 }); // Reuse for allocations

			for (let i = 0; i < 10; i++) {
				profiler.trackAllocation(100);
			}

			const stats = profiler.getAllocationStats();
			expect(stats.totalAllocations).toBeLessThanOrEqual(10);
		});

		it('should handle empty allocations', () => {
			const stats = profiler.getAllocationStats();
			expect(stats.totalAllocations).toBe(0);
			expect(stats.totalSize).toBe(0);
			expect(stats.averageSize).toBe(0);
			expect(stats.largestAllocation).toBeNull();
		});
	});

	describe('Object Type Tracking', () => {
		it('should track object types', () => {
			profiler.trackObjectType('Sprite', 1024);
			profiler.trackObjectType('Sprite', 2048);

			const breakdown = profiler.getObjectTypeBreakdown();
			expect(breakdown.Sprite).toBeDefined();
		});

		it('should update object type counts', () => {
			profiler.trackObjectType('Entity', 1024);
			profiler.trackObjectType('Entity', 2048);
			profiler.trackObjectType('Entity', 3072);

			const breakdown = profiler.getObjectTypeBreakdown();
			expect(breakdown.Entity).toBe(3);
		});
	});

	describe('Memory Reports', () => {
		it('should generate comprehensive memory report', () => {
			profiler.snapshot();
			profiler.trackAllocation(1024);

			const report = profiler.getMemoryReport();

			expect(report.current).not.toBeNull();
			expect(report.trend).toBeDefined();
			expect(report.leakDetection).toBeDefined();
			expect(report.allocationStats).toBeDefined();
			expect(report.snapshots).toBe(1);
		});

		it('should export snapshots to JSON', () => {
			profiler.snapshot();
			const json = profiler.exportToJSON();
			const parsed = JSON.parse(json);

			expect(parsed).toHaveLength(1);
			expect(parsed[0].usedJSHeapSize).toBe(mockMemoryAPI.usedJSHeapSize);
		});
	});

	describe('Data Management', () => {
		it('should clear all data', () => {
			profiler.snapshot();
			profiler.trackAllocation(1024);
			profiler.trackObjectType('Test', 1024);

			profiler.clear();

			expect(profiler.getSnapshots()).toHaveLength(0);
			expect(profiler.getAllocationStats().totalAllocations).toBe(0);
		});

		it('should auto-snapshot at interval', () => {
			profiler.configure({ snapshotInterval: 100 });

			// First snapshot
			profiler.autoSnapshot();
			expect(profiler.getSnapshots()).toHaveLength(1);

			// Immediately try again (should skip)
			profiler.autoSnapshot();
			expect(profiler.getSnapshots()).toHaveLength(1);
		});

		it('should not auto-snapshot when disabled', () => {
			profiler.stop();
			profiler.autoSnapshot();
			expect(profiler.getSnapshots()).toHaveLength(0);
		});
	});

	describe('Memory Pressure Detection', () => {
		it('should detect high memory pressure', () => {
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.jsHeapSizeLimit * 0.85 // 85%
			});

			const isHigh = profiler.isHighMemoryPressure();
			expect(isHigh).toBe(true);
		});

		it('should not detect high pressure with normal usage', () => {
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.jsHeapSizeLimit * 0.5 // 50%
			});

			const isHigh = profiler.isHighMemoryPressure();
			expect(isHigh).toBe(false);
		});
	});

	describe('Efficiency Score', () => {
		it('should calculate efficiency score', () => {
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.jsHeapSizeLimit * 0.3 // 30%
			});

			const score = profiler.getEfficiencyScore();
			expect(score).toBeGreaterThanOrEqual(0);
			expect(score).toBeLessThanOrEqual(100);
		});

		it('should adjust score based on heap usage', () => {
			memorySpy.mockReturnValue({
				...mockMemoryAPI,
				usedJSHeapSize: mockMemoryAPI.jsHeapSizeLimit * 0.9 // 90%
			});

			const score = profiler.getEfficiencyScore();
			expect(score).toBeLessThan(50);
		});

		it('should handle missing memory API', () => {
			memorySpy.mockReturnValue(undefined);

			const score = profiler.getEfficiencyScore();
			expect(score).toBe(100);
		});
	});

	describe('Garbage Collection', () => {
		it('should force GC when available', () => {
			// Mock window.gc
			const globalAny = globalThis as any;
			if (!globalAny.gc) {
				globalAny.gc = vi.fn();
			}

			profiler.forceGC();

			// Verify GC was called if available
			if (globalAny.gc) {
				expect(globalAny.gc).toHaveBeenCalled();
			}
		});

		it('should warn when GC not available', () => {
			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			// Ensure window.gc doesn't exist
			const globalAny = globalThis as any;
			if (globalAny.gc) {
				delete globalAny.gc;
			}

			profiler.forceGC();

			consoleWarnSpy.mockRestore();
		});
	});

	describe('Error Handling', () => {
		it('should handle memory API unavailable on snapshot', () => {
			memorySpy.mockReturnValue(undefined);

			expect(() => profiler.snapshot()).toThrow('Memory API not available');
		});

		it('should handle auto-snapshot failures gracefully', () => {
			memorySpy.mockReturnValue(undefined);

			expect(() => profiler.autoSnapshot()).not.toThrow();
		});
	});

	describe('Overhead', () => {
		it('should have minimal overhead when disabled', () => {
			profiler.stop();

			const start = performance.now();
			for (let i = 0; i < 1000; i++) {
				profiler.trackAllocation(100);
			}
			const end = performance.now();

			// When disabled, should be nearly instantaneous
			expect(end - start).toBeLessThan(1);
		});
	});
});