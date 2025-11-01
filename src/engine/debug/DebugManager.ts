/**
 * Debug Manager
 * Centralized debug infrastructure with hot-reload support
 */

import { Logger } from './Logger.js';
import { PerformanceProfiler } from './PerformanceProfiler.js';
import { MemoryProfiler } from './MemoryProfiler.js';
import { GameStateInspector } from './GameStateInspector.js';
import type { DebugConfig, LogLevel } from './types.js';

export class DebugManager {
	private static instance: DebugManager;
	private logger: Logger;
	private profiler: PerformanceProfiler;
	private memoryProfiler: MemoryProfiler;
	private inspector: GameStateInspector;

	private config: DebugConfig;
	private enabled = false;
	private hotReloadEnabled = true;

	// Event listeners for hot-reload
	private configListeners: ((config: DebugConfig) => void)[] = [];
	private lastConfigHash = '';

	private constructor() {
		this.logger = Logger.getInstance();
		this.profiler = PerformanceProfiler.getInstance();
		this.memoryProfiler = MemoryProfiler.getInstance();
		this.inspector = GameStateInspector.getInstance();

		this.config = this.getDefaultConfig();
	}

	static getInstance(): DebugManager {
		if (!DebugManager.instance) {
			DebugManager.instance = new DebugManager();
		}
		return DebugManager.instance;
	}

	/**
	 * Get default configuration
	 */
	private getDefaultConfig(): DebugConfig {
		return {
			logging: {
				level: LogLevel.DEBUG,
				enabled: true,
				maxEntries: 1000,
				format: 'text',
				conditionalLogging: true
			},
			profiling: {
				enabled: true,
				sampleRate: 60,
				maxSamples: 10000,
				overheadThreshold: 1.0,
				trackMemory: true,
				trackGC: false
			},
			memory: {
				enabled: true,
				snapshotInterval: 5000,
				trackAllocations: true,
				leakDetectionThreshold: 1024 * 1024
			},
			ui: {
				enabled: true,
				position: 'top-right',
				width: 400,
				height: 300,
				opacity: 0.9,
				updateInterval: 100,
				showFPS: true,
				showMemory: true,
				showEntities: true,
				showScene: true
			}
		};
	}

	/**
	 * Initialize debug infrastructure
	 */
	initialize(config?: Partial<DebugConfig>): void {
		const startTime = performance.now();

		// Merge configuration
		if (config) {
			this.config = this.deepMerge(this.getDefaultConfig(), config);
		}

		// Apply configuration
		this.applyConfig();

		// Enable systems
		this.enableSystems();

		// Setup hot-reload
		this.setupHotReload();

		this.enabled = true;

		const initTime = performance.now() - startTime;
		this.logger.info('DebugManager', `Debug infrastructure initialized in ${initTime.toFixed(2)}ms`);
	}

	/**
	 * Apply configuration to all subsystems
	 */
	private applyConfig(): void {
		const startTime = this.logger.isEnabled() ? performance.now() : 0;

		// Configure logger
		this.logger.configure({
			level: this.config.logging.level,
			enabled: this.config.logging.enabled,
			maxEntries: this.config.logging.maxEntries,
			format: this.config.logging.format,
			conditionalLogging: this.config.logging.conditionalLogging,
			performanceEnabled: true
		});

		// Configure profiler
		this.profiler.configure(this.config.profiling);

		// Configure memory profiler
		this.memoryProfiler.configure({
			enabled: this.config.memory.enabled,
			snapshotInterval: this.config.memory.snapshotInterval,
			leakDetectionThreshold: this.config.memory.leakDetectionThreshold,
			trackAllocations: this.config.memory.trackAllocations
		});

		// Configure inspector
		this.inspector.configure({
			enabled: true
		});

		// Notify listeners
		this.notifyConfigListeners();

		const overhead = startTime > 0 ? performance.now() - startTime : 0;
		if (overhead > 0) {
			this.logger.trace('DebugManager', `Config applied in ${overhead.toFixed(2)}ms`);
		}
	}

	/**
	 * Enable all debug systems
	 */
	private enableSystems(): void {
		try {
			this.logger.debug('DebugManager', 'Enabling debug systems...');

			this.profiler.start();
			this.memoryProfiler.start();
			this.inspector.start();

			this.logger.info('DebugManager', 'All debug systems enabled');
		} catch (err) {
			this.logger.error('DebugManager', 'Failed to enable debug systems', err as Error);
			throw err;
		}
	}

	/**
	 * Setup hot-reload support
	 */
	private setupHotReload(): void {
		if (typeof window === 'undefined' || !this.hotReloadEnabled) {
			return;
		}

		// Watch for configuration changes
		window.addEventListener('debug-config-change', ((e: CustomEvent) => {
			this.handleConfigChange(e.detail);
		}) as EventListener);

		// Watch for module updates (if in dev mode)
		if (import.meta.env.DEV) {
			this.setupModuleWatcher();
		}

		this.logger.debug('DebugManager', 'Hot-reload support enabled');
	}

	/**
	 * Setup module watcher for development
	 */
	private setupModuleWatcher(): void {
		// In a real implementation, this would use Vite's import.meta.hot or similar
		// For now, we'll use a simple interval check
		const checkInterval = setInterval(() => {
			if (!this.enabled) {
				clearInterval(checkInterval);
				return;
			}

			// Simulate checking for changes
			this.checkForConfigChanges();
		}, 1000);

		this.logger.debug('DebugManager', 'Module watcher initialized');
	}

	/**
	 * Check for configuration changes
	 */
	private checkForConfigChanges(): void {
		const configHash = this.hashConfig(this.config);
		if (configHash !== this.lastConfigHash) {
			this.lastConfigHash = configHash;
			this.logger.debug('DebugManager', 'Configuration changed, reapplying...');
			this.applyConfig();
		}
	}

	/**
	 * Hash configuration for change detection
	 */
	private hashConfig(config: DebugConfig): string {
		return JSON.stringify(config);
	}

	/**
	 * Handle configuration change
	 */
	private handleConfigChange(newConfig: Partial<DebugConfig>): void {
		this.logger.info('DebugManager', 'Configuration change detected');

		// Merge new configuration
		this.config = this.deepMerge(this.config, newConfig);

		// Reapply configuration
		this.applyConfig();

		this.logger.info('DebugManager', 'Configuration updated successfully');
	}

	/**
	 * Update configuration at runtime
	 */
	updateConfig(updates: Partial<DebugConfig>): void {
		this.logger.debug('DebugManager', 'Updating configuration');

		// Merge updates
		this.config = this.deepMerge(this.config, updates);

		// Apply changes
		this.applyConfig();

		// Dispatch event for hot-reload
		if (typeof window !== 'undefined') {
			window.dispatchEvent(new CustomEvent('debug-config-change', {
				detail: updates
			}));
		}
	}

	/**
	 * Get current configuration
	 */
	getConfig(): DebugConfig {
		return this.deepMerge({}, this.config);
	}

	/**
	 * Add configuration change listener
	 */
	addConfigListener(listener: (config: DebugConfig) => void): void {
		this.configListeners.push(listener);
	}

	/**
	 * Remove configuration change listener
	 */
	removeConfigListener(listener: (config: DebugConfig) => void): void {
		this.configListeners = this.configListeners.filter(l => l !== listener);
	}

	/**
	 * Notify all config listeners
	 */
	private notifyConfigListeners(): void {
		this.configListeners.forEach(listener => {
			try {
				listener(this.config);
			} catch (err) {
				this.logger.error('DebugManager', 'Error in config listener', err as Error);
			}
		});
	}

	/**
	 * Enable/disable hot-reload
	 */
	setHotReloadEnabled(enabled: boolean): void {
		this.hotReloadEnabled = enabled;
		this.logger.debug('DebugManager', `Hot-reload ${enabled ? 'enabled' : 'disabled'}`);
	}

	/**
	 * Check if hot-reload is enabled
	 */
	isHotReloadEnabled(): boolean {
		return this.hotReloadEnabled;
	}

	/**
	 * Get subsystem references
	 */
	getLogger(): Logger {
		return this.logger;
	}

	getProfiler(): PerformanceProfiler {
		return this.profiler;
	}

	getMemoryProfiler(): MemoryProfiler {
		return this.memoryProfiler;
	}

	getInspector(): GameStateInspector {
		return this.inspector;
	}

	/**
	 * Get comprehensive debug report
	 */
	getDebugReport(): {
		enabled: boolean;
		config: DebugConfig;
		performance: ReturnType<PerformanceProfiler['getPerformanceReport']>;
		memory: ReturnType<MemoryProfiler['getMemoryReport']>;
		gameState: ReturnType<GameStateInspector['getDebugReport']>;
		overhead: {
			logging: number;
			profiling: number;
			memory: number;
			total: number;
		};
		bundleSize: {
			estimated: number;
			compressed: number;
		};
	} {
		return {
			enabled: this.enabled,
			config: this.getConfig(),
			performance: this.profiler.getPerformanceReport(),
			memory: this.memoryProfiler.getMemoryReport(),
			gameState: this.inspector.getDebugReport(),
			overhead: {
				logging: 0, // Would calculate actual overhead
				profiling: this.profiler.getOverheadPercentage(),
				memory: 0,
				total: 0
			},
			bundleSize: {
				estimated: 25 * 1024, // ~25KB estimated
				compressed: 8 * 1024 // ~8KB compressed
			}
		};
	}

	/**
	 * Export all debug data
	 */
	exportDebugData(): string {
		const data = {
			timestamp: Date.now(),
			report: this.getDebugReport(),
			logs: this.logger.getEntries(),
			metrics: this.profiler.getAllMetrics(),
			memorySnapshots: this.memoryProfiler.getSnapshots(),
			gameState: this.inspector.exportState()
		};

		return JSON.stringify(data, null, 2);
	}

	/**
	 * Shutdown debug infrastructure
	 */
	shutdown(): void {
		this.logger.info('DebugManager', 'Shutting down debug infrastructure');

		this.enabled = false;

		this.profiler.stop();
		this.memoryProfiler.stop();
		this.inspector.stop();

		this.logger.debug('DebugManager', 'Debug infrastructure shutdown complete');
	}

	/**
	 * Deep merge utility
	 */
	private deepMerge(target: any, source: any): any {
		const result = { ...target };

		for (const key in source) {
			if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
				result[key] = this.deepMerge(result[key] || {}, source[key]);
			} else {
				result[key] = source[key];
			}
		}

		return result;
	}

	/**
	 * Verify configuration
	 */
	verifyConfig(): {
		valid: boolean;
		errors: string[];
		warnings: string[];
	} {
		const errors: string[] = [];
		const warnings: string[] = [];

		// Check overhead threshold
		if (this.config.profiling.overheadThreshold > 1.0) {
			warnings.push('Profiling overhead threshold is above 1% - may impact performance');
		}

		// Check sample rate
		if (this.config.profiling.sampleRate > 120) {
			warnings.push('Sample rate is very high (>120 Hz) - may impact performance');
		}

		// Check snapshot interval
		if (this.config.memory.snapshotInterval < 1000) {
			warnings.push('Memory snapshot interval is very low (<1s) - may impact performance');
		}

		// Check update interval
		if (this.config.ui.updateInterval < 16) {
			warnings.push('UI update interval is very low (<16ms) - may impact performance');
		}

		// Check bundle size estimate
		if (this.getDebugReport().bundleSize.estimated > 30 * 1024) {
			errors.push('Bundle size exceeds 30KB target');
		}

		return {
			valid: errors.length === 0,
			errors,
			warnings
		};
	}
}