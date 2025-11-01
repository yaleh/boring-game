/// <reference types="vitest" />

import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte()],

  test: {
    // Use jsdom for browser-like testing
    environment: 'jsdom',
    // Run tests in parallel for faster execution
    threads: true,
    // Test timeout - increased for async operations
    testTimeout: 30000,
    // Hook timeout - increased for async setup
    hookTimeout: 30000,

    // Coverage configuration with >80% target
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'dist/',
        'src/engine/tests/',
        'src/test/**/*',
        '**/*.spec.ts',
        '**/*.test.ts',
        '**/*.d.ts',
        '**/__tests__/**/*',
        '**/tests/**/*',
        'coverage/**/*',
        '*.config.*',
        'vite.config.ts',
        'vitest.config.ts',
      ],
      // Thresholds for coverage gate
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        // Per-file thresholds
        each: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },

    // Global test setup
    setupFiles: ['src/test/setup.ts'],

    // Include source files in coverage
    includeSource: ['src/**/*.{ts,svelte}'],

    // Include test files
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,svelte}'],

    // Snapshot configuration
    snapshotFormat: {
      printBasicPrototype: true,
    },

    // Pool configuration for better isolation
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
      },
    },

    // CSS handling
    css: true,

    // Environment variables
    env: {
      NODE_ENV: 'test',
    },
  },

  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@engine': resolve(__dirname, 'src/engine'),
      '@animation': resolve(__dirname, 'src/animation'),
      '@persistence': resolve(__dirname, 'src/persistence'),
      '@test': resolve(__dirname, 'src/test'),
    },
  },
});
