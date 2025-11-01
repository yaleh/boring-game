/**
 * Test utilities and helpers for Svelte component testing
 * Provides common functions for rendering, mocking, and assertions
 */

import { render, RenderOptions, RenderResult } from '@testing-library/svelte';
import { vi, SpyInstance } from 'vitest';
import userEvent from '@testing-library/user-event';
import type { ComponentType } from 'svelte';

// Jest DOM matchers are automatically imported via setupFiles

/**
 * Extended render options for Svelte components
 */
export interface SvelteRenderOptions extends Omit<RenderOptions, 'queries'> {
	props?: Record<string, any>;
	slots?: Record<string, any>;
	events?: Record<string, any>;
}

/**
 * Render a Svelte component with common test utilities
 */
export function renderComponent<T>(
	Component: ComponentType<T>,
	options: SvelteRenderOptions = {}
): RenderResult & {
	user: ReturnType<typeof userEvent.setup>;
	rerender: (props?: Record<string, any>) => void;
} {
	const { props = {}, slots = {}, events = {}, ...renderOptions } = options;

	const result = render(Component, {
		props,
		slots,
		...renderOptions
	}) as RenderResult;

	const user = userEvent.setup();

	const rerender = (newProps: Record<string, any> = {}) => {
		if (result.rerender) {
			result.rerender(newProps as any);
		}
	};

	return {
		...result,
		user,
		rerender
	};
}

/**
 * Wait for a condition to be true (for async testing)
 */
export async function waitFor(
	condition: () => boolean | Promise<boolean>,
	options: { timeout?: number; interval?: number } = {}
): Promise<void> {
	const { timeout = 5000, interval = 50 } = options;

	const startTime = Date.now();

	while (Date.now() - startTime < timeout) {
		if (await condition()) {
			return;
		}
		await new Promise((resolve) => setTimeout(resolve, interval));
	}

	throw new Error(`Condition not met within ${timeout}ms`);
}

/**
 * Create a mock function that can be tracked
 */
export function createMockFn<T extends (...args: any[]) => any>(
	implementation?: T
): SpyInstance<Parameters<T>, ReturnType<T>> {
	return vi.fn(implementation);
}

/**
 * Mock a module with auto-mocking
 */
export function mockModule<T = Record<string, any>>(modulePath: string): T {
	return vi.mocked<T>(require(modulePath));
}

/**
 * Mock a Svelte store
 */
export function mockStore<T>(initialValue: T): {
	readable: () => T;
	set: (value: T) => void;
	update: (fn: (value: T) => T) => void;
	subscribe: (run: (value: T) => void) => () => void;
} {
	let value = initialValue;
	const subscribers = new Set<(value: T) => void>();

	return {
		readable: () => value,
		set: (newValue: T) => {
			value = newValue;
			subscribers.forEach((fn) => fn(value));
		},
		update: (fn: (value: T) => T) => {
			value = fn(value);
			subscribers.forEach((fn) => fn(value));
		},
		subscribe: (run: (value: T) => void) => {
			subscribers.add(run);
			run(value);
			return () => subscribers.delete(run);
		}
	};
}

/**
 * Create a promise that resolves after a specified time
 * Useful for testing async behavior
 */
export function delay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock Web APIs commonly used in the app
 */
export function mockWebApis(): void {
	// Mock localStorage
	const localStorageMock = (() => {
		let store: Record<string, string> = {};
		return {
			getItem: (key: string) => store[key] || null,
			setItem: (key: string, value: string) => {
				store[key] = value.toString();
			},
			removeItem: (key: string) => {
				delete store[key];
			},
			clear: () => {
				store = {};
			},
			get length() {
				return Object.keys(store).length;
			},
			key: (index: number) => Object.keys(store)[index] || null
		};
	})();

	Object.defineProperty(window, 'localStorage', {
		value: localStorageMock
	});

	// Mock sessionStorage
	const sessionStorageMock = (() => {
		let store: Record<string, string> = {};
		return {
			getItem: (key: string) => store[key] || null,
			setItem: (key: string, value: string) => {
				store[key] = value.toString();
			},
			removeItem: (key: string) => {
				delete store[key];
			},
			clear: () => {
				store = {};
			},
			get length() {
				return Object.keys(store).length;
			},
			key: (index: number) => Object.keys(store)[index] || null
		};
	})();

	Object.defineProperty(window, 'sessionStorage', {
		value: sessionStorageMock
	});

	// Mock IndexedDB
	const indexedDBMock = {
		open: vi.fn().mockImplementation(() => ({
			result: {
				createObjectStore: vi.fn().mockReturnThis(),
				transaction: vi.fn().mockReturnThis(),
				objectStore: vi.fn().mockReturnThis(),
				add: vi.fn().mockReturnThis(),
				get: vi.fn().mockReturnThis(),
				delete: vi.fn().mockReturnThis(),
				clear: vi.fn().mockReturnThis(),
				getAll: vi.fn().mockReturnThis()
			},
			onerror: null,
			onupgradeneeded: null
		})),
		deleteDatabase: vi.fn().mockReturnThis()
	};

	Object.defineProperty(window, 'indexedDB', {
		value: indexedDBMock
	});
}

/**
 * Clean up all mocks
 */
export function cleanup(): void {
	vi.clearAllMocks();
	vi.restoreAllMocks();
}

/**
 * Get element by test ID
 */
export function getByTestId(container: HTMLElement, id: string): HTMLElement {
	const element = container.querySelector(`[data-testid="${id}"]`);
	if (!element) {
		throw new Error(`Element with test-id "${id}" not found`);
	}
	return element as HTMLElement;
}

/**
 * Get all elements by test ID
 */
export function getAllByTestId(container: HTMLElement, id: string): HTMLElement[] {
	return Array.from(container.querySelectorAll(`[data-testid="${id}"]`));
}

/**
 * Create a mock for window.matchMedia
 */
export function mockMatchMedia(): void {
	Object.defineProperty(window, 'matchMedia', {
		writable: true,
		value: vi.fn().mockImplementation((query) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn()
		}))
	});
}

/**
 * Mock IntersectionObserver
 */
export function mockIntersectionObserver(): void {
	global.IntersectionObserver = vi.fn().mockImplementation(() => ({
		observe: vi.fn(),
		unobserve: vi.fn(),
		disconnect: vi.fn()
	}));
}

/**
 * Mock ResizeObserver
 */
export function mockResizeObserver(): void {
	global.ResizeObserver = vi.fn().mockImplementation(() => ({
		observe: vi.fn(),
		unobserve: vi.fn(),
		disconnect: vi.fn()
	}));
}

/**
 * Spy on console methods
 */
export function spyOnConsole(): {
	error: SpyInstance;
	warn: SpyInstance;
	log: SpyInstance;
	info: SpyInstance;
	debug: SpyInstance;
} {
	return {
		error: vi.spyOn(console, 'error').mockImplementation(() => {}),
		warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
		log: vi.spyOn(console, 'log').mockImplementation(() => {}),
		info: vi.spyOn(console, 'info').mockImplementation(() => {}),
		debug: vi.spyOn(console, 'debug').mockImplementation(() => {})
	};
}

/**
 * Create a mock Web Worker
 */
export function createMockWorker(): Worker {
	return {
		postMessage: vi.fn(),
		terminate: vi.fn(),
		addEventListener: vi.fn(),
		removeEventListener: vi.fn(),
		onmessage: null,
		onerror: null,
		...vi.fn() as any
	};
}

/**
 * Create a promise that rejects with an error
 */
export function createRejectedPromise(error: Error): Promise<never> {
	return Promise.reject(error);
}

/**
 * Create a promise that resolves
 */
export function createResolvedPromise<T>(value: T): Promise<T> {
	return Promise.resolve(value);
}

/**
 * Check if element is visible
 */
export function isVisible(element: Element): boolean {
	const style = window.getComputedStyle(element);
	return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
}
