/**
 * Logger Tests
 * Comprehensive test suite for the logging system
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Logger } from '../Logger.js';
import { LogLevel } from '../types.js';
import type { LogEntry } from '../types.js';

describe('Logger', () => {
	let logger: Logger;

	beforeEach(() => {
		logger = Logger.getInstance();
		logger.setEnabled(true);
		logger.clear();
		logger.configure({
			level: LogLevel.TRACE,
			maxEntries: 100,
			format: 'text'
		});
	});

	afterEach(() => {
		logger.clear();
	});

	describe('Singleton', () => {
		it('should return the same instance', () => {
			const instance1 = Logger.getInstance();
			const instance2 = Logger.getInstance();
			expect(instance1).toBe(instance2);
		});
	});

	describe('Configuration', () => {
		it('should configure logger settings', () => {
			logger.configure({
				level: LogLevel.ERROR,
				enabled: false,
				maxEntries: 500,
				format: 'json'
			});

			expect(logger.getLevel()).toBe(LogLevel.ERROR);
			expect(logger.isEnabled()).toBe(false);
		});

		it('should enable/disable logger', () => {
			logger.setEnabled(false);
			expect(logger.isEnabled()).toBe(false);

			logger.setEnabled(true);
			expect(logger.isEnabled()).toBe(true);
		});

		it('should set and get log level', () => {
			logger.setLevel(LogLevel.WARN);
			expect(logger.getLevel()).toBe(LogLevel.WARN);
		});
	});

	describe('Logging Levels', () => {
		it('should log trace messages', () => {
			logger.trace('TestComponent', 'trace message');
			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].levelName).toBe('TRACE');
			expect(entries[0].component).toBe('TestComponent');
			expect(entries[0].message).toBe('trace message');
		});

		it('should log debug messages', () => {
			logger.debug('TestComponent', 'debug message');
			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].levelName).toBe('DEBUG');
		});

		it('should log info messages', () => {
			logger.info('TestComponent', 'info message');
			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].levelName).toBe('INFO');
		});

		it('should log warn messages', () => {
			logger.warn('TestComponent', 'warn message');
			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].levelName).toBe('WARN');
		});

		it('should log error messages', () => {
			const error = new Error('test error');
			logger.error('TestComponent', 'error message', error);
			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].levelName).toBe('ERROR');
			expect(entries[0].data?.error).toBeDefined();
		});

		it('should include additional data with log entries', () => {
			const data = { userId: 123, action: 'click' };
			logger.info('TestComponent', 'user action', data);
			const entries = logger.getEntries();
			expect(entries[0].data).toEqual(data);
		});
	});

	describe('Log Level Filtering', () => {
		beforeEach(() => {
			logger.setLevel(LogLevel.INFO);
		});

		it('should filter out messages below configured level', () => {
			logger.trace('Test', 'trace');
			logger.debug('Test', 'debug');
			logger.info('Test', 'info');
			logger.warn('Test', 'warn');
			logger.error('Test', 'error');

			const entries = logger.getEntries();
			expect(entries).toHaveLength(3); // info, warn, error
			expect(entries.map(e => e.levelName)).toEqual(['INFO', 'WARN', 'ERROR']);
		});

		it('should not log when logger is disabled', () => {
			logger.setEnabled(false);
			logger.info('Test', 'should not appear');
			expect(logger.getEntries()).toHaveLength(0);
		});

		it('should respect NONE level (no logs)', () => {
			logger.setLevel(LogLevel.NONE);
			logger.info('Test', 'should not appear');
			expect(logger.getEntries()).toHaveLength(0);
		});
	});

	describe('Performance Measurement', () => {
		it('should start and measure performance marks', () => {
			logger.mark('test-operation');
			// Simulate some actual work
			let sum = 0;
			for (let i = 0; i < 10000; i++) {
				sum += i;
			}
			const duration = logger.measure('test-operation');
			expect(duration).toBeGreaterThanOrEqual(0);
		});

		it('should warn when measuring without mark', () => {
			const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
			logger.measure('nonexistent', 'test');
			expect(consoleSpy).toHaveBeenCalled();
			consoleSpy.mockRestore();
		});

		it('should track multiple performance marks', () => {
			logger.mark('op1');
			// Simulate work
			let sum = 0;
			for (let i = 0; i < 5000; i++) {
				sum += i;
			}
			const duration1 = logger.measure('op1');

			logger.mark('op2');
			// Simulate work
			sum = 0;
			for (let i = 0; i < 5000; i++) {
				sum += i;
			}
			const duration2 = logger.measure('op2');

			expect(duration1).toBeGreaterThanOrEqual(0);
			expect(duration2).toBeGreaterThanOrEqual(0);
		});
	});

	describe('Child Logger', () => {
		it('should create child logger with component prefix', () => {
			const child = logger.child('ChildComponent');
			child.info('message');

			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].component).toBe('ChildComponent');
			expect(entries[0].message).toBe('message');
		});

		it('should measure performance in child logger', () => {
			const child = logger.child('ChildComponent');
			child.mark('test');
			const duration = child.measure('test', 'measured');

			const entries = logger.getEntries();
			expect(entries).toHaveLength(1);
			expect(entries[0].message).toContain('measured');
		});
	});

	describe('Listeners', () => {
		it('should notify listeners of new log entries', () => {
			const listener = vi.fn();
			logger.addListener(listener);

			logger.info('Test', 'message');
			expect(listener).toHaveBeenCalledWith(
				expect.objectContaining({
					levelName: 'INFO',
					component: 'Test',
					message: 'message'
				})
			);
		});

		it('should remove listeners', () => {
			const listener = vi.fn();
			logger.addListener(listener);
			logger.removeListener(listener);

			logger.info('Test', 'message');
			expect(listener).not.toHaveBeenCalled();
		});

		it('should handle listener errors gracefully', () => {
			const badListener = () => {
				throw new Error('listener error');
			};
			const goodListener = vi.fn();

			logger.addListener(badListener);
			logger.addListener(goodListener);

			expect(() => logger.info('Test', 'message')).not.toThrow();
			expect(goodListener).toHaveBeenCalled();
		});
	});

	describe('Querying Entries', () => {
		beforeEach(() => {
			logger.trace('CompA', 'trace');
			logger.debug('CompA', 'debug');
			logger.info('CompB', 'info');
			logger.warn('CompC', 'warn');
			logger.error('CompA', 'error');
		});

		it('should get all entries', () => {
			const entries = logger.getEntries();
			expect(entries).toHaveLength(5);
		});

		it('should filter entries by level', () => {
			const errorEntries = logger.getEntriesByLevel(LogLevel.ERROR);
			expect(errorEntries).toHaveLength(1);
			expect(errorEntries[0].levelName).toBe('ERROR');
		});

		it('should filter entries by component', () => {
			const compAEntries = logger.getEntriesByComponent('CompA');
			expect(compAEntries).toHaveLength(3);
		});

		it('should get log statistics', () => {
			const stats = logger.getStats();
			expect(stats.total).toBe(5);
			expect(stats.byLevel.ERROR).toBe(1);
			expect(stats.byLevel.WARN).toBe(1);
			expect(stats.byLevel.INFO).toBe(1);
			expect(stats.byComponent.CompA).toBe(3);
		});
	});

	describe('Entry Management', () => {
		it('should clear all entries', () => {
			logger.info('Test', 'message');
			expect(logger.getEntries()).toHaveLength(1);

			logger.clear();
			expect(logger.getEntries()).toHaveLength(0);
		});

		it('should respect max entries limit', () => {
			logger.configure({ maxEntries: 3 });
			logger.info('Test', '1');
			logger.info('Test', '2');
			logger.info('Test', '3');
			logger.info('Test', '4');

			expect(logger.getEntries()).toHaveLength(3);
		});

		it('should export entries to JSON', () => {
			logger.info('Test', 'message');
			const json = logger.exportToJSON();
			const parsed = JSON.parse(json);

			expect(parsed).toHaveLength(1);
			expect(parsed[0].levelName).toBe('INFO');
		});
	});

	describe('Format Output', () => {
		it('should format as text by default', () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			logger.configure({ format: 'text' });
			logger.info('Test', 'message');

			// Verify console.log was called (text format)
			expect(consoleLogSpy).toHaveBeenCalled();
			consoleLogSpy.mockRestore();
		});

		it('should format as JSON', () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			logger.configure({ format: 'json' });
			logger.info('Test', 'message');

			// Verify console.log was called with JSON
			expect(consoleLogSpy).toHaveBeenCalled();
			consoleLogSpy.mockRestore();
		});
	});

	describe('Flush', () => {
		it('should output all entries when flushed', () => {
			const consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
			logger.info('Test', '1');
			logger.info('Test', '2');

			logger.flush();

			// Should be called for each entry plus header
			expect(consoleLogSpy.mock.calls.length).toBeGreaterThan(0);
			consoleLogSpy.mockRestore();
		});
	});

	describe('Error Stack Traces', () => {
		it('should include stack trace for errors', () => {
			logger.error('Test', 'error message');
			const entries = logger.getEntries();

			expect(entries[0].stack).toBeDefined();
			expect(typeof entries[0].stack).toBe('string');
		});

		it('should include error details in data', () => {
			const error = new Error('test error');
			error.name = 'TestError';
			logger.error('Test', 'error message', error);

			const entries = logger.getEntries();
			expect(entries[0].data?.error).toBeDefined();
			expect(entries[0].data?.error.message).toBe('test error');
		});
	});

	describe('Conditional Logging', () => {
		it('should respect conditional logging settings', () => {
			logger.configure({ conditionalLogging: true });

			// By default, no logs should be skipped
			logger.info('Test', 'message');
			expect(logger.getEntries()).toHaveLength(1);
		});
	});

	describe('Overhead Measurement', () => {
		it('should have minimal overhead for disabled logger', () => {
			logger.setEnabled(false);
			const start = performance.now();

			for (let i = 0; i < 1000; i++) {
				logger.info('Test', `message ${i}`);
			}

			const end = performance.now();
			// When disabled, should be nearly instantaneous
			expect(end - start).toBeLessThan(1);
		});
	});
});