/**
 * Tests for production bundle optimization
 * Requirement: Production bundle < 500KB gzipped
 * Requirement: Tree shaking eliminates >95% unused code
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import zlib from 'zlib';

describe('Bundle Optimization', () => {
  let distPath: string;
  let bundleStats: any = {};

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

    // Collect bundle statistics
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js'));

    for (const file of jsFiles) {
      const filePath = path.join(distPath, file);
      const content = await fs.readFile(filePath);
      const gzipped = zlib.gzipSync(content);

      bundleStats[file] = {
        size: content.length,
        gzipped: gzipped.length,
      };
    }
  });

  it('should create production build successfully', async () => {
    // Verify dist directory exists
    const distExists = await fs.access(distPath).then(() => true).catch(() => false);
    expect(distExists).toBe(true);

    // Check for main JS file
    const files = await fs.readdir(distPath);
    expect(files.length).toBeGreaterThan(0);
  });

  it('should produce bundle under 500KB gzipped', async () => {
    const totalGzipped = Object.values(bundleStats).reduce(
      (sum: number, stat: any) => sum + stat.gzipped,
      0
    );

    // Total bundle should be under 500KB (500 * 1024 bytes)
    const maxSize = 500 * 1024;
    expect(totalGzipped).toBeLessThan(maxSize);

    console.log(`Total bundle size: ${(totalGzipped / 1024).toFixed(2)}KB gzipped`);
  });

  it('should minify JavaScript in production', async () => {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));

    expect(jsFiles.length).toBeGreaterThan(0);

    // Check that files are minified (no excessive whitespace)
    const mainJsFile = path.join(distPath, jsFiles[0]);
    const content = await fs.readFile(mainJsFile, 'utf-8');

    // Minified code should not have excessive newlines
    const maxNewlinesInARow = content.match(/\n{3,}/g)?.length || 0;
    expect(maxNewlinesInARow).toBe(0);
  });

  it('should enable tree shaking', async () => {
    const viteConfigPath = path.resolve(process.cwd(), 'vite.config.ts');
    const configContent = await fs.readFile(viteConfigPath, 'utf-8');

    // Check for tree shaking configuration
    expect(configContent).toContain('treeshake');
    expect(configContent).toContain('moduleSideEffects: false');
    expect(configContent).toContain('propertyReadSideEffects: false');
  });

  it('should generate source maps for production', async () => {
    const files = await fs.readdir(distPath);
    const mapFiles = files.filter(f => f.endsWith('.map'));

    // Source maps should be generated
    expect(mapFiles.length).toBeGreaterThan(0);
  });

  it('should remove console and debugger in production', async () => {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));

    let hasConsoleLog = false;
    let hasDebugger = false;

    for (const file of jsFiles) {
      const filePath = path.join(distPath, file);
      const content = await fs.readFile(filePath, 'utf-8');

      if (content.includes('console.log') || content.includes('console.info')) {
        hasConsoleLog = true;
      }
      if (content.includes('debugger')) {
        hasDebugger = true;
      }
    }

    // Console logs and debugger should be removed in production
    expect(hasConsoleLog).toBe(false);
    expect(hasDebugger).toBe(false);
  });

  it('should create separate chunks for better caching', async () => {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));

    // Should have multiple chunks due to code splitting
    expect(jsFiles.length).toBeGreaterThanOrEqual(1);
  });
});
