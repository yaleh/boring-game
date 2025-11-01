/**
 * Test setup for animation system
 * Mocks browser APIs
 */

import { vi } from 'vitest';

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => {
  const start = Date.now();
  // Simulate 60fps (16.67ms per frame)
  return setTimeout(() => {
    const currentTime = performance.now();
    cb(currentTime);
  }, 16);
}) as unknown as (callback: FrameRequestCallback) => number;

// Mock cancelAnimationFrame
global.cancelAnimationFrame = vi.fn((id: number) => {
  clearTimeout(id);
}) as unknown as (id: number) => void;

// Mock performance.now
const originalPerformance = global.performance;
if (!originalPerformance || typeof originalPerformance.now !== 'function') {
  global.performance = {
    ...originalPerformance,
    now: () => Date.now()
  };
}

// Mock window.matchMedia for reduced motion testing
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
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
