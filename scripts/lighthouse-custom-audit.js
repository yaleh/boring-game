/**
 * Custom Lighthouse audit script for additional performance checks
 */

const { chromium } = require('playwright');
const lighthouse = require('lighthouse');
const { URL } = require('url');

async function runCustomLighthouseAudit(url, options = {}) {
  const {
    port = 9222,
    outputHtml = 'performance-report.html',
    outputJson = 'performance-report.json',
    preset = 'desktop',
    onlyCategories = ['performance'],
  } = options;

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Enable request interception for performance debugging
  await page.route('**/*', (route) => {
    route.continue();
  });

  const config = {
    port,
    output: 'json',
    logLevel: 'info',
    preset,
    onlyCategories,
    settings: {
      maxWaitForFcp: 10000,
      maxWaitForLoad: 30000,
      throttling: {
        requestLatencyMs: 40,
        downloadThroughputKbps: 10 * 1024,
        uploadThroughputKbps: 10 * 1024,
      },
    },
  };

  console.log(`Running Lighthouse audit for: ${url}`);

  const { lhr } = await lighthouse(url, config, page);

  // Extract key metrics
  const metrics = {
    performance: lhr.categories.performance.score * 100,
    accessibility: lhr.categories.accessibility.score * 100,
    bestPractices: lhr.categories['best-practices'].score * 100,
    seo: lhr.categories.seo.score * 100,
    fcp: lhr.audits['first-contentful-paint'].numericValue,
    lcp: lhr.audits['largest-contentful-paint'].numericValue,
    cls: lhr.audits['cumulative-layout-shift'].numericValue,
    fid: lhr.audits['first-input-delay'].numericValue,
    ttfb: lhr.audits['server-response-time'].numericValue,
    speedIndex: lhr.audits['speed-index'].numericValue,
    totalBlockingTime: lhr.audits['total-blocking-time'].numericValue,
  };

  // Check against budgets
  const budgets = {
    performance: 90,
    fcp: 1500,
    lcp: 2500,
    cls: 0.1,
    fid: 100,
    ttfb: 600,
  };

  console.log('\n=== Performance Audit Results ===');
  console.log(`Performance Score: ${metrics.performance.toFixed(0)}/100`);
  console.log(`First Contentful Paint: ${metrics.fcp.toFixed(0)}ms (target: ${budgets.fcp}ms)`);
  console.log(`Largest Contentful Paint: ${metrics.lcp.toFixed(0)}ms (target: ${budgets.lcp}ms)`);
  console.log(`Cumulative Layout Shift: ${metrics.cls.toFixed(3)} (target: ${budgets.cls})`);
  console.log(`First Input Delay: ${metrics.fid.toFixed(0)}ms (target: ${budgets.fid}ms)`);
  console.log(`Time to First Byte: ${metrics.ttfb.toFixed(0)}ms (target: ${budgets.ttfb}ms)`);

  const violations = [];
  if (metrics.performance < budgets.performance) {
    violations.push(`Performance score ${metrics.performance.toFixed(0)} < ${budgets.performance}`);
  }
  if (metrics.fcp > budgets.fcp) {
    violations.push(`FCP ${metrics.fcp.toFixed(0)}ms > ${budgets.fcp}ms`);
  }
  if (metrics.lcp > budgets.lcp) {
    violations.push(`LCP ${metrics.lcp.toFixed(0)}ms > ${budgets.lcp}ms`);
  }
  if (metrics.cls > budgets.cls) {
    violations.push(`CLS ${metrics.cls.toFixed(3)} > ${budgets.cls}`);
  }
  if (metrics.fid > budgets.fid) {
    violations.push(`FID ${metrics.fid.toFixed(0)}ms > ${budgets.fid}ms`);
  }
  if (metrics.ttfb > budgets.ttfb) {
    violations.push(`TTFB ${metrics.ttfb.toFixed(0)}ms > ${budgets.ttfb}ms`);
  }

  if (violations.length > 0) {
    console.log('\n=== Performance Budget Violations ===');
    violations.forEach(v => console.error(`❌ ${v}`));
    throw new Error('Performance budget violations detected');
  } else {
    console.log('\n✅ All performance budgets passed!');
  }

  await browser.close();

  return { metrics, lhr };
}

// Run if called directly
if (require.main === module) {
  const url = process.argv[2] || 'http://localhost:4173';

  runCustomLighthouseAudit(url)
    .then(() => {
      console.log('Audit completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Audit failed:', error);
      process.exit(1);
    });
}

module.exports = { runCustomLighthouseAudit };