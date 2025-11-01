<script lang="ts">
	/**
	 * Debug UI Component
	 * Real-time performance metrics and game state visualization
	 */

	import { onMount, onDestroy } from 'svelte';
	import { Logger } from './Logger.js';
	import { PerformanceProfiler } from './PerformanceProfiler.js';
	import { MemoryProfiler } from './MemoryProfiler.js';
	import type { DebugUIConfig, GameStateData, LogEntry } from './types.js';

	// Configuration
	export let config: DebugUIConfig = {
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
	};

	// State
	let visible = config.enabled;
	let activeTab: 'metrics' | 'logs' | 'entities' | 'scene' = 'metrics';
	let fps = 0;
	let frameTime = 0;
	let memoryUsage = { used: 0, total: 0, percentage: 0 };
	let entityCount = 0;
	let activeSystems: string[] = [];
	let currentScene = '';
	let bottlenecks: any[] = [];
	let logs: LogEntry[] = [];
	let performanceReport: any = {};
	let memoryReport: any = {};

	// References to profilers
	const logger = Logger.getInstance();
	const profiler = PerformanceProfiler.getInstance();
	const memoryProfiler = MemoryProfiler.getInstance();

	// Update interval
	let updateIntervalId: number;

	onMount(() => {
		// Start profilers
		if (!profiler.isEnabled()) profiler.start();
		if (!memoryProfiler.isEnabled()) memoryProfiler.start();

		// Subscribe to log events
		logger.addListener((entry: LogEntry) => {
			if (entry.level >= 3) { // WARN or ERROR
				logs = [entry, ...logs].slice(0, 50);
			}
		});

		// Start update loop
		startUpdateLoop();

		// Register hotkey
		registerHotkey();

		logger.debug('DebugUI', 'Debug UI mounted');
	});

	onDestroy(() => {
		stopUpdateLoop();
		logger.debug('DebugUI', 'Debug UI unmounted');
	});

	function startUpdateLoop() {
		updateMetrics();
		updateIntervalId = setInterval(updateMetrics, config.updateInterval);
	}

	function stopUpdateLoop() {
		if (updateIntervalId) {
			clearInterval(updateIntervalId);
		}
	}

	function updateMetrics() {
		// Update performance metrics
		const fpsMetric = profiler.getMetric('fps');
		if (fpsMetric.length > 0) {
			fps = Math.round(fpsMetric[fpsMetric.length - 1].value);
		}

		const frameTimeMetric = profiler.getMetric('frame_time');
		if (frameTimeMetric.length > 0) {
			frameTime = frameTimeMetric[frameTimeMetric.length - 1].value;
		}

		// Update memory metrics
		const memory = memoryProfiler.getCurrentUsage();
		if (memory) {
			memoryUsage = {
				used: Math.round(memory.used / 1024 / 1024),
				total: Math.round(memory.total / 1024 / 1024),
				percentage: Math.round(memory.percentage)
			};
		}

		// Update bottlenecks
		bottlenecks = profiler.getBottlenecks();

		// Update performance report
		performanceReport = profiler.getPerformanceReport();

		// Update memory report
		memoryReport = memoryProfiler.getMemoryReport();

		// Simulate entity count (would come from actual game state)
		// In real implementation, this would be injected
		// entityCount = gameState.entityManager.getEntityCount();
	}

	function toggleVisibility() {
		visible = !visible;
		logger.debug('DebugUI', `Debug UI ${visible ? 'shown' : 'hidden'}`);
	}

	function registerHotkey() {
		if (typeof window !== 'undefined') {
			window.addEventListener('keydown', (e) => {
				// Ctrl+Shift+D to toggle debug UI
				if (e.ctrlKey && e.shiftKey && e.key === 'D') {
					e.preventDefault();
					toggleVisibility();
				}
			});
		}
	}

	function clearLogs() {
		logs = [];
		logger.debug('DebugUI', 'Logs cleared');
	}

	function exportLogs() {
		const json = logger.exportToJSON();
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `debug-logs-${Date.now()}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	function exportMetrics() {
		const report = {
			timestamp: Date.now(),
			performance: performanceReport,
			memory: memoryReport
		};
		const json = JSON.stringify(report, null, 2);
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `debug-metrics-${Date.now()}.json`;
		a.click();
		URL.revokeObjectURL(url);
	}

	$: positionStyle = getPositionStyle(config.position);

	function getPositionStyle(position: string): string {
		switch (position) {
			case 'top-left':
				return 'top: 10px; left: 10px;';
			case 'top-right':
				return 'top: 10px; right: 10px;';
			case 'bottom-left':
				return 'bottom: 10px; left: 10px;';
			case 'bottom-right':
				return 'bottom: 10px; right: 10px;';
			default:
				return 'top: 10px; right: 10px;';
		}
	}

	function getLogLevelClass(levelName: string): string {
		switch (levelName) {
			case 'ERROR':
				return 'log-error';
			case 'WARN':
				return 'log-warn';
			case 'INFO':
				return 'log-info';
			case 'DEBUG':
				return 'log-debug';
			case 'TRACE':
				return 'log-trace';
			default:
				return '';
		}
	}

	function formatBytes(bytes: number): string {
		if (bytes === 0) return '0 B';
		const k = 1024;
		const sizes = ['B', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
	}
</script>

{#if visible}
	<div
		class="debug-ui"
		style="width: {config.width}px; height: {config.height}px; opacity: {config.opacity}; {positionStyle}"
	>
		<div class="debug-header">
			<h3>Debug Panel (Ctrl+Shift+D)</h3>
			<button class="close-btn" on:click={toggleVisibility}>✕</button>
		</div>

		<div class="tabs">
			<button
				class="tab"
				class:active={activeTab === 'metrics'}
				on:click={() => (activeTab = 'metrics')}
			>
				Metrics
			</button>
			<button
				class="tab"
				class:active={activeTab === 'logs'}
				on:click={() => (activeTab = 'logs')}
			>
				Logs
			</button>
			<button
				class="tab"
				class:active={activeTab === 'entities'}
				on:click={() => (activeTab = 'entities')}
			>
				Entities
			</button>
			<button
				class="tab"
				class:active={activeTab === 'scene'}
				on:click={() => (activeTab = 'scene')}
			>
				Scene
			</button>
		</div>

		<div class="debug-content">
			{#if activeTab === 'metrics'}
				<div class="metrics-panel">
					{#if config.showFPS}
						<div class="metric">
							<span class="label">FPS:</span>
							<span class="value" class:warning={fps < 50} class:error={fps < 30}>
								{fps}
							</span>
						</div>
						<div class="metric">
							<span class="label">Frame Time:</span>
							<span class="value">{frameTime.toFixed(2)}ms</span>
						</div>
					{/if}

					{#if config.showMemory}
						<div class="metric">
							<span class="label">Memory:</span>
							<span class="value">
								{memoryUsage.used}MB / {Math.round(memoryUsage.percentage)}%
							</span>
						</div>
						<div class="metric small">
							<span class="label">Total:</span>
							<span class="value">{memoryUsage.total}MB</span>
						</div>
					{/if}

					{#if performanceReport.bottlenecks && performanceReport.bottlenecks.length > 0}
						<div class="bottlenecks">
							<h4>Bottlenecks:</h4>
							{#each performanceReport.bottlenecks as bottleneck}
								<div class="bottleneck">
									<span class="system">{bottleneck.system}.{bottleneck.operation}</span>
									<span class="duration">{bottleneck.duration.toFixed(2)}ms</span>
									<span class="percentage">{bottleneck.percentage.toFixed(1)}%</span>
								</div>
							{/each}
						</div>
					{/if}

					{#if performanceReport.metrics}
						<div class="stats">
							<div class="stat">
								<span class="label">Overhead:</span>
								<span class="value">{performanceReport.overhead.toFixed(2)}%</span>
							</div>
							<div class="stat">
								<span class="label">Samples:</span>
								<span class="value">{performanceReport.totalSamples}</span>
							</div>
						</div>
					{/if}

					<div class="actions">
						<button on:click={exportMetrics}>Export Metrics</button>
					</div>
				</div>
			{:else if activeTab === 'logs'}
				<div class="logs-panel">
					<div class="log-actions">
						<button on:click={clearLogs}>Clear</button>
						<button on:click={exportLogs}>Export</button>
					</div>
					<div class="log-entries">
						{#each logs as log}
							<div class="log-entry {getLogLevelClass(log.levelName)}">
								<span class="timestamp">{new Date(log.timestamp).toLocaleTimeString()}</span>
								<span class="level">{log.levelName}</span>
								<span class="component">[{log.component}]</span>
								<span class="message">{log.message}</span>
							</div>
						{/each}
						{#if logs.length === 0}
							<div class="no-logs">No recent logs</div>
						{/if}
					</div>
				</div>
			{:else if activeTab === 'entities'}
				<div class="entities-panel">
					{#if config.showEntities}
						<div class="metric">
							<span class="label">Entity Count:</span>
							<span class="value">{entityCount}</span>
						</div>
					{/if}

					{#if activeSystems.length > 0}
						<div class="systems">
							<h4>Active Systems:</h4>
							<ul>
								{#each activeSystems as system}
									<li>{system}</li>
								{/each}
							</ul>
						</div>
					{/if}

					<div class="memory-efficiency">
						<h4>Memory Efficiency:</h4>
						{#if memoryReport.current}
							<div class="efficiency-score">
								{memoryProfiler.getEfficiencyScore()}/100
							</div>
						{/if}
					</div>
				</div>
			{:else if activeTab === 'scene'}
				<div class="scene-panel">
					{#if config.showScene}
						<div class="metric">
							<span class="label">Current Scene:</span>
							<span class="value">{currentScene}</span>
						</div>
					{/if}

					{#if memoryReport.leakDetection}
						<div class="leak-detection">
							<h4>Memory Leaks:</h4>
							{#if memoryReport.leakDetection.isLeaking}
								<div class="leak-warning">
									⚠️ Memory leak detected!
									<br />
									Rate: {formatBytes(memoryReport.leakDetection.growthRate)}/s
								</div>
							{:else}
								<div class="no-leak">✓ No leaks detected</div>
							{/if}
						</div>
					{/if}

					{#if memoryReport.trend && memoryReport.trend.length > 0}
						<div class="memory-trend">
							<h4>Memory Trend:</h4>
							<div class="trend-data">
								Latest: {formatBytes(memoryReport.trend[memoryReport.trend.length - 1].used)}
							</div>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.debug-ui {
		position: fixed;
		background: rgba(20, 20, 30, 0.95);
		color: #e0e0e0;
		font-family: 'Courier New', monospace;
		font-size: 12px;
		border: 1px solid #444;
		border-radius: 4px;
		z-index: 10000;
		display: flex;
		flex-direction: column;
		backdrop-filter: blur(4px);
		box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
	}

	.debug-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 8px 12px;
		background: rgba(0, 0, 0, 0.3);
		border-bottom: 1px solid #444;
	}

	.debug-header h3 {
		margin: 0;
		font-size: 14px;
		font-weight: bold;
		color: #00ff88;
	}

	.close-btn {
		background: transparent;
		border: none;
		color: #e0e0e0;
		font-size: 16px;
		cursor: pointer;
		padding: 0 4px;
	}

	.close-btn:hover {
		color: #ff4444;
	}

	.tabs {
		display: flex;
		background: rgba(0, 0, 0, 0.3);
		border-bottom: 1px solid #444;
	}

	.tab {
		flex: 1;
		padding: 8px;
		background: transparent;
		border: none;
		color: #aaa;
		cursor: pointer;
		font-family: inherit;
		font-size: 11px;
	}

	.tab:hover {
		background: rgba(255, 255, 255, 0.05);
		color: #fff;
	}

	.tab.active {
		background: rgba(0, 255, 136, 0.1);
		color: #00ff88;
		border-bottom: 2px solid #00ff88;
	}

	.debug-content {
		flex: 1;
		overflow: auto;
		padding: 12px;
	}

	.metrics-panel,
	.logs-panel,
	.entities-panel,
	.scene-panel {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	.metric,
	.stat {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 4px 8px;
		background: rgba(255, 255, 255, 0.05);
		border-radius: 3px;
	}

	.metric.small {
		font-size: 11px;
		padding: 2px 8px;
	}

	.metric .label,
	.stat .label {
		color: #888;
	}

	.metric .value,
	.stat .value {
		font-weight: bold;
		color: #fff;
	}

	.metric .value.warning {
		color: #ffaa00;
	}

	.metric .value.error {
		color: #ff4444;
	}

	.bottlenecks h4,
	.systems h4,
	.memory-efficiency h4,
	.leak-detection h4,
	.memory-trend h4 {
		margin: 8px 0 4px;
		font-size: 12px;
		color: #00ff88;
	}

	.bottleneck {
		display: flex;
		justify-content: space-between;
		padding: 4px 8px;
		background: rgba(255, 170, 0, 0.1);
		border-radius: 3px;
		font-size: 11px;
	}

	.bottleneck .system {
		flex: 1;
		color: #aaa;
	}

	.bottleneck .duration,
	.bottleneck .percentage {
		color: #ffaa00;
		font-weight: bold;
	}

	.actions,
	.log-actions {
		display: flex;
		gap: 8px;
		margin-top: 8px;
	}

	.actions button,
	.log-actions button {
		padding: 6px 12px;
		background: rgba(0, 255, 136, 0.2);
		border: 1px solid #00ff88;
		color: #00ff88;
		border-radius: 3px;
		cursor: pointer;
		font-family: inherit;
		font-size: 11px;
	}

	.actions button:hover,
	.log-actions button:hover {
		background: rgba(0, 255, 136, 0.3);
	}

	.log-entries {
		flex: 1;
		overflow-y: auto;
		max-height: 500px;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	.log-entry {
		padding: 4px 8px;
		background: rgba(255, 255, 255, 0.03);
		border-radius: 3px;
		font-size: 11px;
		display: flex;
		gap: 8px;
		align-items: center;
	}

	.log-entry .timestamp {
		color: #666;
		font-size: 10px;
	}

	.log-entry .level {
		font-weight: bold;
		min-width: 50px;
	}

	.log-entry .component {
		color: #888;
		min-width: 80px;
	}

	.log-entry .message {
		flex: 1;
		color: #ccc;
	}

	.log-entry.log-error {
		border-left: 3px solid #ff4444;
	}

	.log-entry.log-warn {
		border-left: 3px solid #ffaa00;
	}

	.log-entry.log-info {
		border-left: 3px solid #4488ff;
	}

	.log-entry.log-debug {
		border-left: 3px solid #8888ff;
	}

	.log-entry.log-trace {
		border-left: 3px solid #666;
	}

	.no-logs {
		text-align: center;
		color: #666;
		padding: 20px;
		font-style: italic;
	}

	.systems ul {
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.systems li {
		padding: 4px 8px;
		background: rgba(255, 255, 255, 0.05);
		margin-bottom: 2px;
		border-radius: 3px;
	}

	.efficiency-score {
		font-size: 24px;
		font-weight: bold;
		color: #00ff88;
		text-align: center;
		padding: 12px;
		background: rgba(0, 255, 136, 0.1);
		border-radius: 4px;
	}

	.leak-warning {
		padding: 8px;
		background: rgba(255, 68, 68, 0.2);
		border: 1px solid #ff4444;
		border-radius: 3px;
		color: #ff4444;
		font-weight: bold;
	}

	.no-leak {
		padding: 8px;
		background: rgba(0, 255, 136, 0.1);
		border: 1px solid #00ff88;
		border-radius: 3px;
		color: #00ff88;
		text-align: center;
	}

	.trend-data {
		padding: 8px;
		background: rgba(255, 255, 255, 0.05);
		border-radius: 3px;
		text-align: center;
	}
</style>