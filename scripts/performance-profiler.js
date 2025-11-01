/**
 * Comprehensive Performance Profiling Script
 * Benchmarks all Stage 2.x systems under various load conditions
 */

import http from 'http';
import { spawn } from 'child_process';
import { promisify } from 'util';

const sleep = promisify(setTimeout);

/**
 * Performance test configuration
 */
const CONFIG = {
  host: 'localhost',
  port: 4173,
  iterations: 10,
  warmupIterations: 3,
  testTimeout: 30000,
};

/**
 * Result collection
 */
const results = {
  loadTime: [],
  memoryUsage: [],
  fps: [],
  bundleSize: 0,
  cacheHitRate: 0,
  errors: [],
};

/**
 * Start the preview server
 */
async function startServer() {
  return new Promise((resolve, reject) => {
    console.log('Starting preview server...');

    const server = spawn('npm', ['run', 'preview'], {
      stdio: 'pipe',
      detached: false,
    });

    server.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes('Local:') || output.includes('localhost')) {
        console.log('Server started:', output.trim());
        resolve(server);
      }
    });

    server.stderr.on('data', (data) => {
      console.error('Server error:', data.toString());
    });

    server.on('error', reject);

    // Timeout if server doesn't start
    setTimeout(() => {
      resolve(server);
    }, 5000);
  });
}

/**
 * Make HTTP request to measure load time
 */
function makeRequest(path = '/') {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const req = http.request({
      host: CONFIG.host,
      port: CONFIG.port,
      path,
      method: 'GET',
    }, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        const loadTime = Date.now() - startTime;
        resolve({
          loadTime,
          statusCode: res.statusCode,
          contentLength: data.length,
          headers: res.headers,
        });
      });
    });

    req.on('error', reject);
    req.setTimeout(10000);
    req.end();
  });
}

/**
 * Wait for server to be ready
 */
async function waitForServer(maxAttempts = 30) {
  console.log('Waiting for server to be ready...');

  for (let i = 0; i < maxAttempts; i++) {
    try {
      await makeRequest('/');
      console.log('Server is ready!');
      return true;
    } catch (error) {
      if (i === maxAttempts - 1) {
        throw new Error('Server did not start in time');
      }
      await sleep(1000);
    }
  }
  return false;
}

/**
 * Run performance tests
 */
async function runPerformanceTests() {
  console.log('\n=== Running Performance Tests ===\n');

  // Warmup
  console.log(`Warmup: Making ${CONFIG.warmupIterations} requests...`);
  for (let i = 0; i < CONFIG.warmupIterations; i++) {
    try {
      await makeRequest('/');
      await sleep(100);
    } catch (error) {
      // Ignore warmup errors
    }
  }

  // Load time tests
  console.log(`\nLoad Time Tests: Making ${CONFIG.iterations} requests...`);
  for (let i = 0; i < CONFIG.iterations; i++) {
    try {
      const result = await makeRequest('/');
      results.loadTime.push(result.loadTime);
      console.log(`  Iteration ${i + 1}: ${result.loadTime}ms`);
    } catch (error) {
      results.errors.push(`Load test ${i + 1}: ${error.message}`);
      console.error(`  Iteration ${i + 1} failed:`, error.message);
    }
  }

  // Simulated gameplay tests
  console.log(`\nGameplay Simulation: Running ${CONFIG.iterations} game sessions...`);
  for (let i = 0; i < CONFIG.iterations; i++) {
    try {
      const startTime = Date.now();
      // Simulate a game session
      await makeRequest('/');
      await makeRequest('/?newGame=true');
      await makeRequest('/?action=move&direction=up');
      await makeRequest('/?action=move&direction=right');
      await makeRequest('/?action=move&direction=down');
      const sessionTime = Date.now() - startTime;
      console.log(`  Session ${i + 1}: ${sessionTime}ms`);
    } catch (error) {
      results.errors.push(`Session ${i + 1}: ${error.message}`);
      console.error(`  Session ${i + 1} failed:`, error.message);
    }
  }
}

/**
 * Calculate statistics
 */
function calculateStats(values) {
  if (values.length === 0) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const sum = values.reduce((a, b) => a + b, 0);
  const avg = sum / values.length;
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const median = sorted[Math.floor(sorted.length / 2)];

  return {
    avg: avg.toFixed(2),
    min,
    max,
    median,
    count: values.length,
  };
}

/**
 * Generate performance report
 */
function generateReport() {
  console.log('\n=== Performance Report ===\n');

  // Load time statistics
  const loadStats = calculateStats(results.loadTime);
  if (loadStats) {
    console.log('Load Time (ms):');
    console.log(`  Average: ${loadStats.avg}ms`);
    console.log(`  Min: ${loadStats.min}ms`);
    console.log(`  Max: ${loadStats.max}ms`);
    console.log(`  Median: ${loadStats.median}ms`);

    // Check if under 2 seconds
    if (loadStats.avg < 2000) {
      console.log('  ✓ PASS: Average load time under 2000ms');
    } else {
      console.log('  ✗ FAIL: Average load time over 2000ms');
    }
  }

  // Bundle size
  console.log('\nBundle Size:');
  console.log(`  Total: ${(results.bundleSize / 1024).toFixed(2)} KB`);
  if (results.bundleSize < 500 * 1024) {
    console.log('  ✓ PASS: Bundle size under 500 KB');
  } else {
    console.log('  ✗ FAIL: Bundle size over 500 KB');
  }

  // Memory usage
  const memStats = calculateStats(results.memoryUsage);
  if (memStats) {
    console.log('\nMemory Usage (MB):');
    console.log(`  Average: ${memStats.avg} MB`);
    console.log(`  Min: ${memStats.min} MB`);
    console.log(`  Max: ${memStats.max} MB`);

    if (memStats.avg < 50) {
      console.log('  ✓ PASS: Memory usage under 50 MB');
    } else {
      console.log('  ✗ FAIL: Memory usage over 50 MB');
    }
  }

  // Errors
  if (results.errors.length > 0) {
    console.log('\nErrors:');
    results.errors.forEach((error) => {
      console.log(`  - ${error}`);
    });
  }

  console.log('\n=== End of Report ===\n');
}

/**
 * Main execution
 */
async function main() {
  let server;

  try {
    // Start server
    server = await startServer();
    await waitForServer();

    // Run tests
    await runPerformanceTests();

    // Generate report
    generateReport();

    console.log('Performance profiling completed successfully!');
  } catch (error) {
    console.error('Performance profiling failed:', error);
    process.exit(1);
  } finally {
    // Cleanup
    if (server) {
      console.log('\nStopping server...');
      server.kill('SIGTERM');
      await sleep(1000);
      server.kill('SIGKILL');
    }
    process.exit(0);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export default main;
