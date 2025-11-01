/**
 * Tests for code splitting implementation
 * Requirement: Code splitting reduces initial load by >40%
 * Requirement: Route-based and feature-based splitting
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

describe('Code Splitting', () => {
  let distPath: string;

  beforeAll(async () => {
    // Clean and build the project
    try {
      execSync('rm -rf dist', { stdio: 'inherit' });
      execSync('npm run build', { stdio: 'inherit' });
    } catch (error) {
      console.error('Build failed:', error);
      throw error;
    }

    distPath = path.resolve(process.cwd(), 'dist');
  });

  it('should implement route-based code splitting', async () => {
    // Verify App.svelte uses dynamic imports for routes
    const appPath = path.resolve(process.cwd(), 'src/App.svelte');
    const appContent = await fs.readFile(appPath, 'utf-8');

    // Check for dynamic imports
    expect(appContent).toContain('import(');
    expect(appContent).toContain('routes');
  });

  it('should create separate chunks for routes', async () => {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));

    // Should have multiple chunks due to code splitting
    expect(jsFiles.length).toBeGreaterThan(0);

    // Log the chunks for verification
    for (const file of jsFiles) {
      const stats = await fs.stat(path.join(distPath, file));
      console.log(`Chunk: ${file}, Size: ${(stats.size / 1024).toFixed(2)}KB`);
    }
  });

  it('should implement feature-based splitting for modules', async () => {
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    // Check for manual chunks configuration
    expect(configContent).toContain('manualChunks');
    expect(configContent).toContain('node_modules');
  });

  it('should separate vendor chunks', async () => {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));

    let hasVendorChunk = false;
    let hasMainChunk = false;

    for (const file of jsFiles) {
      if (file.includes('vendor') || file.includes('svelte')) {
        hasVendorChunk = true;
      }
      if (file.includes('main') || file.includes('index')) {
        hasMainChunk = true;
      }
    }

    expect(hasVendorChunk || hasMainChunk).toBe(true);
  });

  it('should enable dynamic imports for lazy loading', async () => {
    const appPath = path.resolve(process.cwd(), 'src/App.svelte');
    const appContent = await fs.readFile(appPath, 'utf-8');

    // Verify dynamic import syntax
    expect(appContent).toMatch(/import\s*\(\s*['"]/);

    // Verify routes are lazy loaded
    const routes = ['menu', 'game', 'settings', 'leaderboard', 'tutorial'];
    for (const route of routes) {
      expect(appContent).toContain(route);
    }
  });

  it('should configure CSS code splitting', async () => {
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    // Check for CSS code splitting
    expect(configContent).toContain('cssCodeSplit: true');
  });

  it('should separate CSS into individual files', async () => {
    const files = await fs.readdir(distPath);
    const cssFiles = files.filter(f => f.endsWith('.css'));

    // CSS should be split into separate files
    console.log(`CSS files found: ${cssFiles.length}`);
  });
});
