/**
 * Mock and Stub Strategy
 * Centralized location for all mocks used in tests
 * Follows the pattern: mock -> stub -> spy for increasing complexity
 */

import { vi, SpyInstance } from 'vitest';
import type { Grid, GameState, SerializedGame } from '../engine/types';
import type { SavedGameMetadata } from '../persistence/types';

/**
 * =============================================================================
 * ENGINE MODULE MOCKS
 * =============================================================================
 */

export function createMockGameEngine() {
	return {
		initialize: vi.fn().mockResolvedValue(undefined),
		startNewGame: vi.fn().mockResolvedValue(undefined),
		pauseGame: vi.fn().mockResolvedValue(undefined),
		resumeGame: vi.fn().mockResolvedValue(undefined),
		resetGame: vi.fn().mockResolvedValue(undefined),
		loadGame: vi.fn().mockResolvedValue({ success: true, data: null }),
		saveGame: vi.fn().mockResolvedValue({ success: true }),
		makeMove: vi.fn().mockReturnValue(true),
		undoMove: vi.fn().mockReturnValue(true),
		canMove: vi.fn().mockReturnValue(true),
		getState: vi.fn().mockReturnValue(createMockGameState()),
		setState: vi.fn().mockImplementation((state: GameState) => undefined),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		destroy: vi.fn().mockResolvedValue(undefined)
	};
}

export function createMockMoveValidator() {
	return {
		isValidMove: vi.fn().mockReturnValue(true),
		validatePosition: vi.fn().mockReturnValue(true),
		getValidMoves: vi.fn().mockReturnValue(['up', 'down', 'left', 'right']),
		canMoveCell: vi.fn().mockReturnValue(true),
		willCreateMerge: vi.fn().mockReturnValue(false)
	};
}

export function createMockEventEmitter() {
	return {
		on: vi.fn().mockReturnThis(),
		off: vi.fn().mockReturnThis(),
		emit: vi.fn().mockReturnThis(),
		once: vi.fn().mockReturnThis(),
		removeAllListeners: vi.fn().mockReturnThis()
	};
}

export function createMockGameState(): GameState {
	return {
		grid: [],
		isWon: false,
		moves: 0,
		status: 'playing',
		timestamp: Date.now()
	};
}

/**
 * =============================================================================
 * PERSISTENCE MODULE MOCKS
 * =============================================================================
 */

export function createMockPersistenceManager() {
	return {
		saveGame: vi.fn().mockResolvedValue({ success: true }),
		loadGame: vi.fn().mockResolvedValue({ success: true, data: null }),
		deleteGame: vi.fn().mockResolvedValue({ success: true }),
		listGames: vi.fn().mockResolvedValue([]),
		clearAll: vi.fn().mockResolvedValue({ success: true }),
		exportGame: vi.fn().mockResolvedValue({ data: null }),
		importGame: vi.fn().mockResolvedValue({ success: true }),
		onCrossTabUpdate: vi.fn(),
		initialize: vi.fn().mockResolvedValue(undefined)
	};
}

export function createMockLocalStorageStrategy() {
	return {
		save: vi.fn().mockResolvedValue(true),
		load: vi.fn().mockResolvedValue(null),
		delete: vi.fn().mockResolvedValue(true),
		clear: vi.fn().mockResolvedValue(true),
		getStorageSize: vi.fn().mockResolvedValue(1024),
		listGames: vi.fn().mockResolvedValue([]),
		exportData: vi.fn().mockResolvedValue({}),
		importData: vi.fn().mockResolvedValue(true)
	};
}

export function createMockIndexedDBStrategy() {
	return {
		save: vi.fn().mockResolvedValue(true),
		load: vi.fn().mockResolvedValue(null),
		delete: vi.fn().mockResolvedValue(true),
		clear: vi.fn().mockResolvedValue(true),
		getStorageSize: vi.fn().mockResolvedValue(1024 * 1024),
		listGames: vi.fn().mockResolvedValue([]),
		exportData: vi.fn().mockResolvedValue({}),
		importData: vi.fn().mockResolvedValue(true)
	};
}

export function createMockSchemaVersionManager() {
	return {
		migrate: vi.fn().mockImplementation((data, from, to) => ({
			success: true,
			data: data || {}
		})),
		getCurrentVersion: vi.fn().mockReturnValue(2),
		getSchemaVersion: vi.fn().mockReturnValue(2),
		validateData: vi.fn().mockReturnValue(true),
		needsMigration: vi.fn().mockReturnValue(false)
	};
}

export function createMockCrossTabSync() {
	return {
		initialize: vi.fn(),
		broadcastUpdate: vi.fn(),
		onUpdate: vi.fn(),
		cleanup: vi.fn()
	};
}

/**
 * =============================================================================
 * ANIMATION MODULE MOCKS
 * =============================================================================
 */

export function createMockAnimationSystem() {
	return {
		initialize: vi.fn(),
		animate: vi.fn().mockResolvedValue(undefined),
		animateMove: vi.fn().mockResolvedValue(undefined),
		animateMerge: vi.fn().mockResolvedValue(undefined),
		stop: vi.fn(),
		pause: vi.fn(),
		resume: vi.fn(),
		setSpeed: vi.fn(),
		isPlaying: vi.fn().mockReturnValue(false)
	};
}

export function createMockTransitionManager() {
	return {
		add: vi.fn().mockReturnThis(),
		remove: vi.fn().mockReturnThis(),
		update: vi.fn().mockReturnThis(),
		complete: vi.fn().mockReturnThis(),
		cancel: vi.fn().mockReturnThis(),
		onComplete: vi.fn().mockReturnThis(),
		onStart: vi.fn().mockReturnThis()
	};
}

export function createMockTimeline() {
	return {
		add: vi.fn().mockReturnThis(),
		play: vi.fn(),
		pause: vi.fn(),
		stop: vi.fn(),
		seek: vi.fn(),
		getCurrentTime: vi.fn().mockReturnValue(0),
		duration: 1000
	};
}

/**
 * =============================================================================
 * PERFORMANCE MODULE MOCKS
 * =============================================================================
 */

export function createMockPerformanceMonitor() {
	return {
		startMeasurement: vi.fn().mockReturnValue('measurement-1'),
		endMeasurement: vi.fn().mockReturnValue({ duration: 16 }),
		recordFPS: vi.fn(),
		recordMemory: vi.fn(),
		recordRenderTime: vi.fn(),
		getMetrics: vi.fn().mockReturnValue({}),
		onThresholdExceeded: vi.fn(),
		initialize: vi.fn()
	};
}

/**
 * =============================================================================
 * COMPONENT MOCKS
 * =============================================================================
 */

export function createMockStore<T>(initialValue: T) {
	let value = initialValue;
	const subscribers = new Set<(value: T) => void>();

	return {
		subscribe: (run: (value: T) => void) => {
			subscribers.add(run);
			run(value);
			return () => subscribers.delete(run);
		},
		set: (newValue: T) => {
			value = newValue;
			subscribers.forEach((fn) => fn(value));
		},
		update: (fn: (value: T) => T) => {
			value = fn(value);
			subscribers.forEach((fn) => fn(value));
		},
		get: () => value
	};
}

/**
 * =============================================================================
 * BROWSER API MOCKS
 * =============================================================================
 */

export function mockWindowProperties() {
	// Mock window methods
	vi.stubGlobal('alert', vi.fn());
	vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));
	vi.stubGlobal('prompt', vi.fn().mockReturnValue('mocked'));

	// Mock URL methods
	vi.stubGlobal('URL', {
		createObjectURL: vi.fn().mockReturnValue('blob:mocked-url'),
		revokeObjectURL: vi.fn()
	});

	// Mock FileReader
	global.FileReader = vi.fn().mockImplementation(() => ({
		readAsText: vi.fn(),
		readAsDataURL: vi.fn(),
		readAsArrayBuffer: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		result: null
	})) as any;

	// Mock Blob and File
	global.Blob = class Blob {
		constructor(private parts: any[], public options?: any) {}
	} as any;

	global.File = class File extends Blob {
		constructor(
			public parts: any[],
			public name: string,
			public options?: any
		) {
			super(parts, options);
		}
	} as any;
}

export function mockTimers() {
	vi.useFakeTimers();
	return {
		restore: () => vi.useRealTimers(),
		advanceBy: (ms: number) => vi.advanceTimersByTime(ms),
		advanceTo: (time: number) => vi.advanceTimersToNextTimer()
	};
}

export function mockWebWorker() {
	const workerMock = {
		postMessage: vi.fn(),
		terminate: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		onmessage: null,
		onerror: null
	};

	vi.stubGlobal('Worker', vi.fn().mockImplementation(() => workerMock));

	return workerMock;
}

export function mockBroadcastChannel() {
	const channelMock = {
		postMessage: vi.fn(),
		close: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		onmessage: null
	};

	vi.stubGlobal('BroadcastChannel', vi.fn().mockImplementation(() => channelMock));

	return channelMock;
}

/**
 * =============================================================================
 * UTILITY MOCKS
 * =============================================================================
 */

export function mockConsole() {
	const mocks = {
		log: vi.spyOn(console, 'log').mockImplementation(() => {}),
		info: vi.spyOn(console, 'info').mockImplementation(() => {}),
		warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
		error: vi.spyOn(console, 'error').mockImplementation(() => {}),
		debug: vi.spyOn(console, 'debug').mockImplementation(() => {})
	};

	return {
		...mocks,
		restoreAll: () => {
			mocks.log.mockRestore();
			mocks.info.mockRestore();
			mocks.warn.mockRestore();
			mocks.error.mockRestore();
			mocks.debug.mockRestore();
		}
	};
}

/**
 * =============================================================================
 * ASYNC MOCKS
 * =============================================================================
 */

export function createMockPromise<T>(value: T, shouldReject = false) {
	if (shouldReject) {
		return Promise.reject(new Error('Mocked rejection'));
	}
	return Promise.resolve(value);
}

export function createDeferredPromise<T>() {
	let resolve: (value: T | PromiseLike<T>) => void;
	let reject: (error: Error) => void;

	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});

	return {
		promise,
		resolve: resolve!,
		reject: reject!
	};
}

/**
 * =============================================================================
 * COMPREHENSIVE MOCK SETUP
 * =============================================================================
 */

export function setupAllMocks() {
	mockWindowProperties();
	mockWebWorker();
	mockBroadcastChannel();
	mockTimers();

	// Mock console
	mockConsole();

	return {
		cleanup: () => {
			vi.clearAllMocks();
			vi.restoreAllMocks();
		}
	};
}

/**
 * =============================================================================
 * SPY HELPERS
 * =============================================================================
 */

/**
 * Track all calls to a function
 */
export function trackCalls<T extends (...args: any[]) => any>(fn: T): SpyInstance<Parameters<T>, ReturnType<T>> {
	return vi.fn(fn) as SpyInstance<Parameters<T>, ReturnType<T>>;
}

/**
 * Create a spy with a custom implementation
 */
export function createSpy<T extends (...args: any[]) => any>(
	name: string,
	impl: T
): SpyInstance<Parameters<T>, ReturnType<T>> {
	return vi.fn(impl).mockName(name);
}

/**
 * Create a mock module factory
 */
export function createModuleMock<T = Record<string, any>>(
	path: string,
	mockExports: Partial<T>
): T {
	vi.mock(path, () => ({
		...vi.importActual(path),
		...mockExports
	}));

	return mockExports as T;
}
