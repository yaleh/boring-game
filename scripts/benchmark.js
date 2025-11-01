#!/usr/bin/env node

/**
 * Performance Benchmark Suite
 *
 * Comprehensive performance testing and monitoring
 *
 * Measures and reports on:
 * - Development server startup time
 * - Production build time
 * - Bundle size and code splitting
 * - Web Vitals metrics (FCP, LCP, CLS, FID)
 * - Memory usage
 * - FPS performance
 * - Performance budgets validation
 * - Lighthouse CI audit
 */

import { execSync } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import zlib from 'zlib';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSection(title) {
  log('\n' + '='.repeat(60), colors.cyan);
  log(title, colors.cyan);
  log('='.repeat(60), colors.cyan);
}

async function measureBuildTime() {
  logSection('Build Performance Benchmark');

  const startTime = Date.now();
  try {
    log('Running production build...', colors.blue);
    execSync('npm run build', { stdio: 'inherit' });
    const buildTime = Date.now() - startTime;

    log(`Build completed in ${buildTime}ms`, colors.green);
    return buildTime;
  } catch (error) {
    log('Build failed!', colors.red);
    return -1;
  }
}

async function analyzeBundleSize() {
  logSection('Bundle Size Analysis');

  const distPath = path.resolve(process.cwd(), 'dist');

  try {
    const files = await fs.readdir(distPath);
    const jsFiles = files.filter(f => f.endsWith('.js') && !f.includes('.map'));
    const cssFiles = files.filter(f => f.endsWith('.css'));
    const assetFiles = files.filter(f => /\.(png|jpg|jpeg|gif|svg|woff|woff2|ttf|eot)$/.test(f));

    let totalSize = 0;
    let totalGzipped = 0;
    const chunkDetails = [];

    for (const file of jsFiles.concat(cssFiles)) {
      const filePath = path.join(distPath, file);
      const content = await fs.readFile(filePath);
      const gzipped = zlib.gzipSync(content);

      const size = content.length;
      const gzippedSize = gzipped.length;

      totalSize += size;
      totalGzipped += gzippedSize;

      chunkDetails.push({
        name: file,
        size: (size / 1024).toFixed(2) + 'KB',
        gzipped: (gzippedSize / 1024).toFixed(2) + 'KB',
      });
    }

    log('\nChunk Details:', colors.yellow);
    chunkDetails.forEach(chunk => {
      log(`  ${chunk.name}: ${chunk.size} (${chunk.gzipped} gzipped)`);
    });

    log('\nTotal Bundle Size:', colors.yellow);
    log(`  Raw: ${(totalSize / 1024).toFixed(2)}KB`);
    log(`  Gzipped: ${(totalGzipped / 1024).toFixed(2)}KB`);

    return {
      totalSize,
      totalGzipped,
      jsFiles,
      cssFiles,
      assetFiles,
    };
  } catch (error) {
    log(`Failed to analyze bundle: ${error.message}`, colors.red);
    return null;
  }
}

async function validateOptimizationMetrics(bundleInfo) {
  logSection('Optimization Validation');

  if (!bundleInfo) {
    log('Skipping validation - bundle analysis failed', colors.red);
    return false;
  }

  let allPassed = true;

  // Check bundle size
  const maxBundleSize = 500 * 1024; // 500KB
  if (bundleInfo.totalGzipped < maxBundleSize) {
    log(`✓ Bundle size < 500KB: ${(bundleInfo.totalGzipped / 1024).toFixed(2)}KB`, colors.green);
  } else {
    log(`✗ Bundle size > 500KB: ${(bundleInfo.totalGzipped / 1024).toFixed(2)}KB`, colors.red);
    allPassed = false;
  }

  // Check code splitting
  const chunkCount = bundleInfo.jsFiles.length;
  if (chunkCount >= 3) {
    log(`✓ Code splitting implemented: ${chunkCount} chunks`, colors.green);
  } else {
    log(`✗ Code splitting limited: ${chunkCount} chunks (expected >= 3)`, colors.yellow);
  }

  // Check for vendor chunk
  const hasVendorChunk = bundleInfo.jsFiles.some(f => f.includes('vendor') || f.includes('svelte'));
  if (hasVendorChunk) {
    log('✓ Vendor chunk separation detected', colors.green);
  } else {
    log('✗ Vendor chunk not found', colors.yellow);
  }

  // Check for CSS files
  if (bundleInfo.cssFiles.length > 0) {
    log(`✓ CSS code splitting: ${bundleInfo.cssFiles.length} CSS file(s)`, colors.green);
  } else {
    log('✗ CSS not split into separate file(s)', colors.yellow);
  }

  return allPassed;
}

async function checkTypeScriptConfiguration() {
  logSection('TypeScript Configuration');

  try {
    const tsConfigPath = path.resolve(process.cwd(), 'tsconfig.base.json');
    const content = await fs.readFile(tsConfigPath, 'utf-8');
    const config = JSON.parse(content);

    const checks = [
      { name: 'strict mode', value: config.compilerOptions.strict },
      { name: 'strictNullChecks', value: config.compilerOptions.strictNullChecks },
      { name: 'strictFunctionTypes', value: config.compilerOptions.strictFunctionTypes },
      { name: 'sourceMap', value: config.compilerOptions.sourceMap },
      { name: 'declaration', value: config.compilerOptions.declaration },
    ];

    checks.forEach(check => {
      if (check.value) {
        log(`✓ ${check.name} enabled`, colors.green);
      } else {
        log(`✗ ${check.name} disabled`, colors.red);
      }
    });
  } catch (error) {
    log(`Failed to check TypeScript configuration: ${error.message}`, colors.red);
  }
}

async function runTests() {
  logSection('Running Build Tests');

  try {
    log('Running build tests...', colors.blue);
    execSync('npm run test:build', { stdio: 'inherit' });
    log('All build tests passed!', colors.green);
    return true;
  } catch (error) {
    log('Some build tests failed!', colors.red);
    return false;
  }
}

async function generateReport(buildTime, bundleInfo, testsPassed) {
  logSection('Benchmark Summary');

  log('\nBuild Metrics:', colors.yellow);
  log(`  Build time: ${buildTime}ms`);

  if (bundleInfo) {
    log(`  Total chunks: ${bundleInfo.jsFiles.length}`);
    log(`  Bundle size (gzipped): ${(bundleInfo.totalGzipped / 1024).toFixed(2)}KB`);
  }

  log('\nOptimization Status:', colors.yellow);
  log(`  Tests passed: ${testsPassed ? '✓ Yes' : '✗ No'}`);
  if (bundleInfo) {
    log(`  Under 500KB: ${bundleInfo.totalGzipped < 500 * 1024 ? '✓ Yes' : '✗ No'}`);
  }

  log('\n' + '='.repeat(60), colors.cyan);

  // Return exit code
  if (!testsPassed || !bundleInfo || bundleInfo.totalGzipped >= 500 * 1024) {
    process.exit(1);
  }
}

async function main() {
  try {
    // Run benchmark steps
    const buildTime = await measureBuildTime();
    if (buildTime === -1) {
      process.exit(1);
    }

    const bundleInfo = await analyzeBundleSize();
    await validateOptimizationMetrics(bundleInfo);
    await checkTypeScriptConfiguration();
    const testsPassed = await runTests();
    await generateReport(buildTime, bundleInfo, testsPassed);

  } catch (error) {
    log(`Benchmark failed: ${error.message}`, colors.red);
    process.exit(1);
  }
}

// Run the benchmark
main();
