/**
 * Debug Infrastructure Types
 * Type definitions for logging, profiling, and debug UI
 */

/**
 * Log levels for the logging system
 */
export enum LogLevel {
	TRACE = 0,
	DEBUG = 1,
	INFO = 2,
	WARN = 3,
	ERROR = 4,
	NONE = 5
}

/**
 * Log entry structure
 */
export interface LogEntry {
	timestamp: number;
	level: LogLevel;
	levelName: string;
	message: string;
	data?: Record<string, unknown>;
	component?: string;
	stack?: string;
}

/**
 * Performance metric types
 */
export enum MetricType {
	COUNTER = 'counter',
	GAUGE = 'gauge',
	HISTOGRAM = 'histogram',
	TIMER = 'timer'
}

/**
 * Performance metric data point
 */
export interface MetricData {
	name: string;
	type: MetricType;
	value: number;
	timestamp: number;
	tags?: Record<string, string | number>;
}

/**
 * Performance profiler configuration
 */
export interface ProfilerConfig {
	enabled: boolean;
	sampleRate: number; // samples per second
	maxSamples: number;
	overheadThreshold: number; // maximum acceptable overhead (%)
	trackMemory: boolean;
	trackGC: boolean;
}

/**
 * Memory snapshot for leak detection
 */
export interface MemorySnapshot {
	timestamp: number;
	usedJSHeapSize: number;
	totalJSHeapSize: number;
	jsHeapSizeLimit: number;
	objectsByType: Record<string, number>;
}

/**
 * Memory leak detection result
 */
export interface MemoryLeakDetection {
	isLeaking: boolean;
	growthRate: number; // bytes per second
	suspiciousTypes: string[];
	snapshot: MemorySnapshot;
}

/**
 * Debug UI configuration
 */
export interface DebugUIConfig {
	enabled: boolean;
	position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
	width: number;
	height: number;
	opacity: number;
	updateInterval: number; // ms
	showFPS: boolean;
	showMemory: boolean;
	showEntities: boolean;
	showScene: boolean;
}

/**
 * Game state inspection data
 */
export interface GameStateData {
	entities: number;
	activeSystems: string[];
	currentScene: string;
	fps: number;
	memoryUsage: number;
	frameTime: number;
	updateTime: number;
	renderTime: number;
}

/**
 * Performance bottleneck information
 */
export interface PerformanceBottleneck {
	system: string;
	operation: string;
	duration: number;
	percentage: number;
	callsPerFrame: number;
	trend: 'improving' | 'stable' | 'degrading';
}

/**
 * Debug event types
 */
export type DebugEventType =
	| 'log'
	| 'metric'
	| 'memory-snapshot'
	| 'error'
	| 'performance-sample'
	| 'ui-toggle';

/**
 * Debug event structure
 */
export interface DebugEvent {
	type: DebugEventType;
	timestamp: number;
	data: unknown;
}

/**
 * Debug configuration bundle
 */
export interface DebugConfig {
	logging: {
		level: LogLevel;
		enabled: boolean;
		maxEntries: number;
		format: 'json' | 'text';
		conditionalLogging: boolean;
	};
	profiling: ProfilerConfig;
	memory: {
		enabled: boolean;
		snapshotInterval: number; // ms
		trackAllocations: boolean;
		leakDetectionThreshold: number; // bytes per second
	};
	ui: DebugUIConfig;
}