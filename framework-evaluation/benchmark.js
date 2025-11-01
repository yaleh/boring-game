/**
 * Performance Benchmarking Script
 * Measures build performance, bundle size, and analyzes framework POCs
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const POC_DIRS = {
  react: path.join(__dirname, 'react-poc'),
  svelte: path.join(__dirname, 'svelte-poc'),
  phaser: path.join(__dirname, 'phaser-poc'),
};

const results = {
  timestamp: new Date().toISOString(),
  frameworks: {},
};

/**
 * Get directory size in KB
 */
function getDirSize(dirPath) {
  let totalSize = 0;
  const files = fs.readdirSync(dirPath);

  for (const file of files) {
    const filePath = path.join(dirPath, file);
    const stats = fs.statSync(filePath);

    if (stats.isFile()) {
      totalSize += stats.size;
    } else if (stats.isDirectory() && file !== 'node_modules' && file !== 'dist') {
      totalSize += getDirSize(filePath);
    }
  }

  return totalSize / 1024; // Convert to KB
}

/**
 * Get bundle size from dist directory
 */
function getBundleSize(distPath) {
  if (!fs.existsSync(distPath)) {
    return 0;
  }

  let totalSize = 0;
  const files = fs.readdirSync(distPath);

  for (const file of files) {
    const filePath = path.join(distPath, file);
    const stats = fs.statSync(filePath);

    if (stats.isFile()) {
      totalSize += stats.size;
    } else if (stats.isDirectory()) {
      totalSize += getDirSize(filePath);
    }
  }

  return totalSize / 1024; // KB
}

/**
 * Count lines of code
 */
function countLinesOfCode(dirPath, extensions = ['.ts', '.tsx', '.js', '.jsx', '.svelte']) {
  let totalLines = 0;

  function traverse(dir) {
    const files = fs.readdirSync(dir);

    for (const file of files) {
      const filePath = path.join(dir, file);
      const stats = fs.statSync(filePath);

      if (stats.isFile() && extensions.some(ext => file.endsWith(ext))) {
        const content = fs.readFileSync(filePath, 'utf-8');
        totalLines += content.split('\n').length;
      } else if (stats.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        traverse(filePath);
      }
    }
  }

  traverse(dirPath);
  return totalLines;
}

/**
 * Build a POC and measure build time
 */
function buildPOC(name, dir) {
  console.log(`\n📦 Building ${name} POC...`);

  const buildStart = Date.now();
  try {
    execSync('npm run build', {
      cwd: dir,
      stdio: 'pipe',
      timeout: 60000,
    });
    const buildTime = Date.now() - buildStart;

    const srcSize = getDirSize(path.join(dir, 'src'));
    const distSize = getBundleSize(path.join(dir, 'dist'));
    const linesOfCode = countLinesOfCode(path.join(dir, 'src'));

    return {
      buildTime,
      srcSize: Math.round(srcSize),
      distSize: Math.round(distSize),
      linesOfCode,
      buildSuccess: true,
    };
  } catch (error) {
    console.error(`❌ Build failed for ${name}:`, error.message);
    return {
      buildTime: 0,
      srcSize: 0,
      distSize: 0,
      linesOfCode: 0,
      buildSuccess: false,
      error: error.message,
    };
  }
}

/**
 * Analyze dependencies
 */
function analyzeDependencies(dir) {
  const packageJsonPath = path.join(dir, 'package.json');

  if (!fs.existsSync(packageJsonPath)) {
    return { dependencies: 0, devDependencies: 0, total: 0 };
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));

  const deps = packageJson.dependencies ? Object.keys(packageJson.dependencies).length : 0;
  const devDeps = packageJson.devDependencies ? Object.keys(packageJson.devDependencies).length : 0;

  return {
    dependencies: deps,
    devDependencies: devDeps,
    total: deps + devDeps,
  };
}

/**
 * Benchmark all POCs
 */
function benchmarkAll() {
  console.log('🚀 Starting Framework Benchmark...\n');

  for (const [name, dir] of Object.entries(POC_DIRS)) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Benchmarking: ${name.toUpperCase()}`);
    console.log('='.repeat(60));

    const buildMetrics = buildPOC(name, dir);
    const depMetrics = analyzeDependencies(dir);

    results.frameworks[name] = {
      ...buildMetrics,
      ...depMetrics,
    };

    console.log(`\n${name} Results:`);
    console.log(`  ✓ Build time: ${buildMetrics.buildTime}ms`);
    console.log(`  ✓ Source size: ${buildMetrics.srcSize} KB`);
    console.log(`  ✓ Bundle size: ${buildMetrics.distSize} KB`);
    console.log(`  ✓ Lines of code: ${buildMetrics.linesOfCode}`);
    console.log(`  ✓ Dependencies: ${depMetrics.total} (${depMetrics.dependencies} prod, ${depMetrics.devDependencies} dev)`);
  }

  return results;
}

/**
 * Save results to file
 */
function saveResults() {
  const outputPath = path.join(__dirname, 'docs', 'benchmark-results.json');
  fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
  console.log(`\n📊 Results saved to: ${outputPath}`);

  return outputPath;
}

/**
 * Generate markdown report
 */
function generateMarkdownReport() {
  const reportPath = path.join(__dirname, 'docs', 'benchmark-report.md');

  let report = `# Framework Performance Benchmark Report

Generated: ${results.timestamp}

## Summary

This report compares React, Svelte, and Phaser for a 3x3 sliding puzzle game implementation.

## Performance Metrics

| Framework | Build Time (ms) | Bundle Size (KB) | Source Size (KB) | LOC | Dependencies |
|-----------|----------------|------------------|------------------|-----|--------------|
`;

  for (const [name, metrics] of Object.entries(results.frameworks)) {
    report += `| ${name.charAt(0).toUpperCase() + name.slice(1)} | ${metrics.buildTime} | ${metrics.distSize} | ${metrics.srcSize} | ${metrics.linesOfCode} | ${metrics.total} |\n`;
  }

  report += `\n## Detailed Analysis\n\n`;

  for (const [name, metrics] of Object.entries(results.frameworks)) {
    report += `### ${name.charAt(0).toUpperCase() + name.slice(1)}\n\n`;
    report += `- **Bundle Size**: ${metrics.distSize} KB\n`;
    report += `- **Build Time**: ${metrics.buildTime}ms\n`;
    report += `- **Lines of Code**: ${metrics.linesOfCode}\n`;
    report += `- **Dependencies**: ${metrics.total} (${metrics.dependencies} production, ${metrics.devDependencies} development)\n`;

    if (metrics.buildSuccess) {
      report += `- **Build Status**: ✅ Success\n`;
    } else {
      report += `- **Build Status**: ❌ Failed\n`;
      report += `- **Error**: ${metrics.error}\n`;
    }
    report += '\n';
  }

  report += `## Methodology\n\n`;
  report += `1. Each POC implements identical 3x3 sliding puzzle functionality\n`;
  report += `2. Bundle size measured from production build output\n`;
  report += `3. Build time measured using \`npm run build\`\n`;
  report += `4. Lines of code counted across all source files\n`;
  report += `5. Dependencies counted from package.json\n\n`;

  report += `## Key Findings\n\n`;
  report += `- **Bundle Size**: Smaller is better for loading performance\n`;
  report += `- **Build Time**: Faster builds improve developer experience\n`;
  report += `- **LOC**: Less code generally means easier maintenance\n`;
  report += `- **Dependencies**: Fewer dependencies reduce complexity and security risks\n\n`;

  fs.writeFileSync(reportPath, report);
  console.log(`📝 Markdown report saved to: ${reportPath}`);

  return reportPath;
}

// Run benchmark
const resultsPath = saveResults();
const reportPath = generateMarkdownReport();

console.log('\n✅ Benchmarking complete!\n');

export default { benchmarkAll, saveResults, generateMarkdownReport };
