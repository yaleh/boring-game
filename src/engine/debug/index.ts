/**
 * Debug Infrastructure
 * Central export point for all debug-related modules
 */

// Core types
export type {
	LogLevel,
	LogEntry,
	MetricType,
	MetricData,
	ProfilerConfig,
	MemorySnapshot,
	MemoryLeakDetection,
	DebugUIConfig,
	GameStateData,
	PerformanceBottleneck,
	DebugEvent,
	DebugEventType,
	DebugConfig
} from './types.js';

// Core classes
export { Logger } from './Logger.js';
export { PerformanceProfiler, setFrameTime } from './PerformanceProfiler.js';
export { MemoryProfiler } from './MemoryProfiler.js';
export { GameStateInspector } from './GameStateInspector.js';
export { DebugManager } from './DebugManager.js';

// Svelte components
export { default as DebugUI } from './DebugUI.svelte';

// Version
export const DEBUG_VERSION = '2.8.0';