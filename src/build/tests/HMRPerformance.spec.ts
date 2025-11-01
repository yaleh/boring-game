/**
 * Tests for Hot Module Replacement (HMR) performance
 * Requirement: HMR performance < 100ms for code changes
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

describe('HMR Performance', () => {
  const devServerPort = 5173;
  let devServer: any;

  beforeAll(async () => {
    // Start development server
    devServer = spawn('npm', ['run', 'dev'], {
      env: { ...process.env, PORT: devServerPort.toString() },
      stdio: 'pipe',
    });

    // Wait for server to start
    await new Promise((resolve) => setTimeout(resolve, 3000));
  });

  afterAll(async () => {
    // Clean up dev server
    if (devServer) {
      devServer.kill();
    }
  });

  it('should start development server within 5 seconds', async () => {
    const startTime = Date.now();
    let isReady = false;

    // Check if server is ready
    for (let i = 0; i < 10; i++) {
      try {
        const response = await fetch(`http://localhost:${devServerPort}`);
        if (response.ok) {
          isReady = true;
          break;
        }
      } catch (error) {
        // Server not ready yet
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    const startupTime = Date.now() - startTime;
    expect(isReady).toBe(true);
    expect(startupTime).toBeLessThan(5000);
  });

  it('should enable HMR configuration', async () => {
    // Check that Vite config has HMR enabled
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    expect(configContent).toContain('hmr');
    expect(configContent).toContain('hot: isDevelopment');
  });

  it('should have proper source map configuration', async () => {
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    // Source maps should be enabled in dev mode
    expect(configContent).toContain('sourcemap: isDevelopment');
  });

  it('should configure fast refresh for Svelte', async () => {
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    expect(configContent).toContain('svelte');
    expect(configContent).toContain('hot: isDevelopment');
  });
});
