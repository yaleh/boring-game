/**
 * Logging System
 * Comprehensive logging with levels, formatting, and performance tracking
 */

import { LogLevel } from './types.js';
import type { LogEntry, DebugEvent } from './types.js';

export class Logger {
	private static instance: Logger;
	private logLevel: LogLevel = LogLevel.INFO;
	private enabled = true;
	private entries: LogEntry[] = [];
	private maxEntries = 1000;
	private listeners: ((entry: LogEntry) => void)[] = [];
	private format: 'json' | 'text' = 'text';
	private conditionalLogging = true;
	private performanceEnabled = true;
	private performanceMarks = new Map<string, number>();

	private constructor() {
		// Private constructor for singleton
	}

	static getInstance(): Logger {
		if (!Logger.instance) {
			Logger.instance = new Logger();
		}
		return Logger.instance;
	}

	/**
	 * Configure logger
	 */
	configure(config: {
		level?: LogLevel;
		enabled?: boolean;
		maxEntries?: number;
		format?: 'json' | 'text';
		conditionalLogging?: boolean;
		performanceEnabled?: boolean;
	}): void {
		if (config.level !== undefined) this.logLevel = config.level;
		if (config.enabled !== undefined) this.enabled = config.enabled;
		if (config.maxEntries !== undefined) this.maxEntries = config.maxEntries;
		if (config.format !== undefined) this.format = config.format;
		if (config.conditionalLogging !== undefined) this.conditionalLogging = config.conditionalLogging;
		if (config.performanceEnabled !== undefined) this.performanceEnabled = config.performanceEnabled;
	}

	/**
	 * Set log level
	 */
	setLevel(level: LogLevel): void {
		this.logLevel = level;
	}

	/**
	 * Get current log level
	 */
	getLevel(): LogLevel {
		return this.logLevel;
	}

	/**
	 * Enable/disable logging
	 */
	setEnabled(enabled: boolean): void {
		this.enabled = enabled;
	}

	/**
	 * Check if logging is enabled
	 */
	isEnabled(): boolean {
		return this.enabled;
	}

	/**
	 * Start performance measurement
	 */
	mark(label: string): void {
		if (!this.performanceEnabled) return;
		this.performanceMarks.set(label, performance.now());
	}

	/**
	 * End performance measurement and log result
	 */
	measure(label: string, message?: string): number {
		if (!this.performanceEnabled) return 0;

		const start = this.performanceMarks.get(label);
		if (!start) {
			this.warn('Logger', `No performance mark found for label: ${label}`);
			return 0;
		}

		const duration = performance.now() - start;
		this.performanceMarks.delete(label);

		this.debug('Logger', `${message || label}: ${duration.toFixed(2)}ms`);

		return duration;
	}

	/**
	 * Log at trace level
	 */
	trace(component: string, message: string, data?: Record<string, unknown>): void {
		this.log(LogLevel.TRACE, component, message, data);
	}

	/**
	 * Log at debug level
	 */
	debug(component: string, message: string, data?: Record<string, unknown>): void {
		this.log(LogLevel.DEBUG, component, message, data);
	}

	/**
	 * Log at info level
	 */
	info(component: string, message: string, data?: Record<string, unknown>): void {
		this.log(LogLevel.INFO, component, message, data);
	}

	/**
	 * Log at warn level
	 */
	warn(component: string, message: string, data?: Record<string, unknown>): void {
		this.log(LogLevel.WARN, component, message, data);
	}

	/**
	 * Log at error level
	 */
	error(component: string, message: string, error?: Error, data?: Record<string, unknown>): void {
		const errorData = {
			...data,
			error: error ? {
				name: error.name,
				message: error.message,
				stack: error.stack
			} : undefined
		};

		this.log(LogLevel.ERROR, component, message, errorData);
	}

	/**
	 * Core logging method
	 */
	private log(level: LogLevel, component: string, message: string, data?: Record<string, unknown>): void {
		// Check if logging is enabled and level is appropriate
		if (!this.enabled || level < this.logLevel) {
			return;
		}

		// Check conditional logging
		if (this.conditionalLogging && this.shouldSkipLog(level, component)) {
			return;
		}

		const entry: LogEntry = {
			timestamp: Date.now(),
			level,
			levelName: this.getLevelName(level),
			message,
			component,
			data,
			stack: level === LogLevel.ERROR ? new Error().stack : undefined
		};

		// Add to entries
		this.entries.push(entry);

		// Trim entries if needed
		if (this.entries.length > this.maxEntries) {
			this.entries.shift();
		}

		// Output to console based on format
		this.output(entry);

		// Notify listeners
		this.notifyListeners(entry);
	}

	/**
	 * Check if log should be skipped based on conditional logic
	 */
	private shouldSkipLog(level: LogLevel, component: string): boolean {
		// Example: Skip debug logs in production after certain threshold
		if (typeof window !== 'undefined' && window.location) {
			// Add conditional logic here
		}
		return false;
	}

	/**
	 * Get level name from enum
	 */
	private getLevelName(level: LogLevel): string {
		switch (level) {
			case LogLevel.TRACE:
				return 'TRACE';
			case LogLevel.DEBUG:
				return 'DEBUG';
			case LogLevel.INFO:
				return 'INFO';
			case LogLevel.WARN:
				return 'WARN';
			case LogLevel.ERROR:
				return 'ERROR';
			default:
				return 'UNKNOWN';
		}
	}

	/**
	 * Output log entry
	 */
	private output(entry: LogEntry): void {
		if (this.format === 'json') {
			console.log(JSON.stringify(entry, null, 2));
		} else {
			const timestamp = new Date(entry.timestamp).toISOString();
			const formatted = `[${timestamp}] [${entry.levelName}] [${entry.component}] ${entry.message}`;
			const consoleMethod = this.getConsoleMethod(entry.level);

			if (entry.data) {
				consoleMethod(formatted, entry.data);
			} else {
				consoleMethod(formatted);
			}
		}
	}

	/**
	 * Get appropriate console method for log level
	 */
	private getConsoleMethod(level: LogLevel): (...args: unknown[]) => void {
		switch (level) {
			case LogLevel.TRACE:
				return console.trace;
			case LogLevel.DEBUG:
				return console.debug;
			case LogLevel.INFO:
				return console.info;
			case LogLevel.WARN:
				return console.warn;
			case LogLevel.ERROR:
				return console.error;
			default:
				return console.log;
		}
	}

	/**
	 * Add listener for log entries
	 */
	addListener(listener: (entry: LogEntry) => void): void {
		this.listeners.push(listener);
	}

	/**
	 * Remove listener
	 */
	removeListener(listener: (entry: LogEntry) => void): void {
		this.listeners = this.listeners.filter(l => l !== listener);
	}

	/**
	 * Notify all listeners
	 */
	private notifyListeners(entry: LogEntry): void {
		this.listeners.forEach(listener => {
			try {
				listener(entry);
			} catch (err) {
				console.error('Error in log listener:', err);
			}
		});
	}

	/**
	 * Get all log entries
	 */
	getEntries(): LogEntry[] {
		return [...this.entries];
	}

	/**
	 * Get entries by level
	 */
	getEntriesByLevel(level: LogLevel): LogEntry[] {
		return this.entries.filter(entry => entry.level === level);
	}

	/**
	 * Get entries by component
	 */
	getEntriesByComponent(component: string): LogEntry[] {
		return this.entries.filter(entry => entry.component === component);
	}

	/**
	 * Clear all entries
	 */
	clear(): void {
		this.entries = [];
	}

	/**
	 * Get log statistics
	 */
	getStats(): {
		total: number;
		byLevel: Record<string, number>;
		byComponent: Record<string, number>;
	} {
		const stats = {
			total: this.entries.length,
			byLevel: {} as Record<string, number>,
			byComponent: {} as Record<string, number>
		};

		this.entries.forEach(entry => {
			stats.byLevel[entry.levelName] = (stats.byLevel[entry.levelName] || 0) + 1;
			stats.byComponent[entry.component] = (stats.byComponent[entry.component] || 0) + 1;
		});

		return stats;
	}

	/**
	 * Export entries to JSON
	 */
	exportToJSON(): string {
		return JSON.stringify(this.entries, null, 2);
	}

	/**
	 * Flush entries (for debugging/diagnostics)
	 */
	flush(): void {
		console.log('=== Log Flush ===');
		this.entries.forEach(entry => {
			this.output(entry);
		});
	}

	/**
	 * Create child logger with component prefix
	 */
	child(component: string): Logger {
		const child = new ChildLogger(this, component);
		return child;
	}
}

/**
 * Child logger that automatically prefixes component
 */
class ChildLogger {
	constructor(private parent: Logger, private component: string) {}

	trace(message: string, data?: Record<string, unknown>): void {
		this.parent.trace(this.component, message, data);
	}

	debug(message: string, data?: Record<string, unknown>): void {
		this.parent.debug(this.component, message, data);
	}

	info(message: string, data?: Record<string, unknown>): void {
		this.parent.info(this.component, message, data);
	}

	warn(message: string, data?: Record<string, unknown>): void {
		this.parent.warn(this.component, message, data);
	}

	error(message: string, error?: Error, data?: Record<string, unknown>): void {
		this.parent.error(this.component, message, error, data);
	}

	mark(label: string): void {
		this.parent.mark(`${this.component}:${label}`);
	}

	measure(label: string, message?: string): number {
		return this.parent.measure(`${this.component}:${label}`, message);
	}
}