# Deployment Guide

**Version:** 1.0
**Last Updated:** 2025-10-31

## Overview

This guide covers production deployment of the web puzzle game, including build optimization, environment configuration, CI/CD setup, and monitoring.

## Table of Contents

1. [Production Build](#production-build)
2. [Environment Configuration](#environment-configuration)
3. [CI/CD Pipeline](#cicd-pipeline)
4. [Deployment Platforms](#deployment-platforms)
5. [Performance Budgets](#performance-budgets)
6. [Post-Deployment](#post-deployment)
7. [Rollback Procedures](#rollback-procedures)

---

## Production Build

### Build Command

```bash
npm run build
```

This creates an optimized production build in the `dist/` directory.

### Build Output

```
dist/
├── assets/
│   ├── index-[hash].js          0.39 KB    # Main bundle
│   ├── vendor-[hash].js         45.2 KB    # Vendor libs
│   ├── svelte-[hash].js         12.8 KB    # Svelte runtime
│   └── index-[hash].css         0.8 KB     # Styles
├── index.html                   2.1 KB     # Entry point
├── manifest.json                0.5 KB     # PWA manifest (optional)
└── robots.txt                   0.1 KB     # SEO robots
```

**Total Gzipped:** ~61 KB
**Total Brotli:** ~49 KB

### Build Optimization Features

1. **Terser Minification**
   - Removes console logs
   - Drops debugger statements
   - Compresses code
   - 3 optimization passes

2. **Tree Shaking**
   - Removes unused code
   - Eliminates dead exports
   - 95%+ size reduction

3. **Code Splitting**
   - Splits vendor libraries
   - Separate chunks for caching
   - Faster subsequent loads

4. **Compression**
   - Gzip compression (60-80% reduction)
   - Brotli compression (70-85% reduction)
   - Both formats for compatibility

5. **Asset Optimization**
   - CSS extraction
   - Asset hashing
   - Long-term caching

### Bundle Analysis

Analyze your bundle:

```bash
npm run analyze
```

This opens the bundle analyzer showing:
- Module sizes
- Dependencies
- Large modules
- Suggestions for optimization

---

## Environment Configuration

### Environment Variables

Create `.env.production`:

```bash
# Production configuration
NODE_ENV=production
VITE_APP_VERSION=1.0.0
VITE_API_URL=https://api.example.com
VITE_ANALYTICS_ID=GA-XXXXXXXX
VITE_SENTRY_DSN=https://...
VITE_ENABLE_PERFORMANCE_MONITORING=false
VITE_DEBUG_MODE=false
```

### Build-time Variables

```typescript
// vite.config.ts
export default defineConfig(({ mode }) => {
  return {
    define: {
      __VERSION__: JSON.stringify(process.env.npm_package_version),
      __DEV__: mode === 'development',
      __PROD__: mode === 'production'
    }
  };
});
```

### Runtime Configuration

```typescript
// config/runtime.ts
export const config = {
  version: __VERSION__,
  isDevelopment: __DEV__,
  isProduction: __PROD__,
  apiUrl: import.meta.env.VITE_API_URL,
  analyticsId: import.meta.env.VITE_ANALYTICS_ID,
  enablePerformanceMonitoring: import.meta.env.VITE_ENABLE_PERFORMANCE_MONITORING === 'true'
};

export default config;
```

### CDN Configuration

```html
<!-- index.html -->
<script>
  window.__CONFIG__ = {
    apiUrl: 'https://api.cdn.example.com',
    cdnUrl: 'https://cdn.example.com'
  };
</script>
```

---

## CI/CD Pipeline

### GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test -- --coverage

      - name: Run Lighthouse CI
        run: npm run lighthouse:ci

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: 18

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Upload build artifacts
        uses: actions/upload-artifact@v3
        with:
          name: dist
          path: dist/

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Download build artifacts
        uses: actions/download-artifact@v3
        with:
          name: dist
          path: dist/

      - name: Deploy to production
        run: |
          # Your deployment script here
          echo "Deploying to production..."
```

### Pre-deployment Checks

```bash
#!/bin/bash
# scripts/pre-deploy-check.sh

echo "Running pre-deployment checks..."

# Run all tests
npm test
if [ $? -ne 0 ]; then
  echo "Tests failed!"
  exit 1
fi

# Check TypeScript
npm run type-check
if [ $? -ne 0 ]; then
  echo "TypeScript check failed!"
  exit 1
fi

# Run linting
npm run lint
if [ $? -ne 0 ]; then
  echo "Linting failed!"
  exit 1
fi

# Check bundle size
npm run build
npm run analyze
if [ $(du -s dist | cut -f1) -gt 1000 ]; then
  echo "Bundle size exceeds 1MB!"
  exit 1
fi

# Run Lighthouse CI
npm run lighthouse:ci
if [ $? -ne 0 ]; then
  echo "Lighthouse CI failed!"
  exit 1
fi

echo "All checks passed!"
exit 0
```

### Automated Deployment Script

```bash
#!/bin/bash
# scripts/deploy.sh

set -e

echo "Starting deployment..."

# Build
npm run build

# Test production build
npm run preview &
sleep 5

# Run smoke tests
npm run test:e2e

# Deploy to CDN
aws s3 sync dist/ s3://$S3_BUCKET --delete

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id $CLOUDFRONT_ID \
  --paths "/*"

echo "Deployment complete!"
```

---

## Deployment Platforms

### Vercel

**Setup:**

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Deploy:
   ```bash
   vercel --prod
   ```

3. Configure `vercel.json`:
   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "dist",
     "framework": "vite",
     "headers": [
       {
         "source": "/assets/(.*)",
         "headers": [
           {
             "key": "Cache-Control",
             "value": "public, max-age=31536000, immutable"
           }
         ]
       }
     ]
   }
   ```

**Benefits:**
- Zero configuration
- Automatic deployments
- Global CDN
- Preview deployments

---

### Netlify

**Setup:**

1. Install Netlify CLI:
   ```bash
   npm install -g netlify-cli
   ```

2. Deploy:
   ```bash
   netlify deploy --prod --dir=dist
   ```

3. Configure `netlify.toml`:
   ```toml
   [build]
     command = "npm run build"
     publish = "dist"

   [[headers]]
     for = "/assets/*"
     [headers.values]
       Cache-Control = "public, max-age=31536000, immutable"

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

---

### AWS S3 + CloudFront

**Setup:**

```bash
# Build
npm run build

# Upload to S3
aws s3 sync dist/ s3://your-bucket-name --delete

# Create CloudFront invalidation
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"
```

**CloudFront Configuration:**

```json
{
  "CacheBehaviors": [
    {
      "PathPattern": "/assets/*",
      "MinTTL": 31536000,
      "MaxTTL": 31536000,
      "DefaultTTL": 31536000,
      "Compress": true
    }
  ],
  "CustomErrorResponses": [
    {
      "ErrorCode": 404,
      "ResponseCode": 200,
      "ResponsePagePath": "/index.html"
    }
  ]
}
```

---

### Docker Deployment

**Dockerfile:**

```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

**nginx.conf:**

```nginx
server {
    listen 80;
    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    # Enable gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;

    # Cache assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

**Build and run:**

```bash
docker build -t puzzle-game .
docker run -p 80:80 puzzle-game
```

---

## Performance Budgets

### Enforced Budgets

| Metric | Budget | Enforcement |
|--------|--------|-------------|
| Bundle Size | < 500KB gzipped | Pre-commit hook |
| Lighthouse Performance | > 90 | CI check |
| First Contentful Paint | < 1.5s | Lighthouse |
| Largest Contentful Paint | < 2.5s | Lighthouse |
| Cumulative Layout Shift | < 0.1 | Lighthouse |
| First Input Delay | < 100ms | Web Vitals |

### Budget Monitoring

```javascript
// scripts/check-budgets.js
const fs = require('fs');
const { execSync } = require('child_process');

// Check bundle size
const distSize = fs.statSync('dist/assets/index.js').size;
if (distSize > 500 * 1024) {
  console.error(`Bundle size ${distSize} exceeds 500KB budget`);
  process.exit(1);
}

// Run Lighthouse CI
try {
  execSync('npm run lighthouse:ci', { stdio: 'inherit' });
} catch (error) {
  console.error('Lighthouse CI failed');
  process.exit(1);
}

console.log('All budgets met!');
```

---

## Post-Deployment

### Verification Checklist

After deployment, verify:

- [ ] Application loads successfully
- [ ] All routes work (404 fallback configured)
- [ ] Assets load correctly (CSS, JS, images)
- [ ] Game functionality works
- [ ] Save/load functionality works
- [ ] Performance metrics are good
- [ ] No console errors
- [ ] Mobile responsiveness
- [ ] Cross-browser compatibility

### Smoke Tests

```bash
#!/bin/bash
# scripts/smoke-test.sh

BASE_URL=$1

echo "Running smoke tests against $BASE_URL"

# Test homepage
curl -f $BASE_URL > /dev/null
echo "✓ Homepage loads"

# Test game route
curl -f $BASE_URL/game > /dev/null
echo "✓ Game route works"

# Test assets
curl -f $BASE_URL/assets/index.js > /dev/null
echo "✓ Assets load"

# Test API (if applicable)
curl -f $BASE_URL/api/health > /dev/null
echo "✓ API responds"

echo "All smoke tests passed!"
```

### Health Check Endpoint

```typescript
// src/routes/health.ts
import { json } from '@sveltejs/kit';

export const GET = async () => {
  return json({
    status: 'ok',
    timestamp: Date.now(),
    version: __VERSION__,
    uptime: process.uptime()
  });
};
```

---

## Rollback Procedures

### Vercel Rollback

```bash
# List deployments
vercel list

# Rollback to previous deployment
vercel alias set https://your-deployment.vercel.app your-domain.com --rollback
```

### AWS S3 Rollback

```bash
# List previous versions
aws s3api list-object-versions \
  --bucket your-bucket-name \
  --prefix dist/

# Restore previous version
aws s3 cp s3://your-bucket-name/dist@v1 s3://your-bucket-name/dist/ --recursive

# Invalidate CloudFront
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"
```

### Docker Rollback

```bash
# Tag previous image
docker tag puzzle-game:latest puzzle-game:current
docker tag puzzle-game:backup puzzle-game:latest

# Restart container
docker-compose up -d
```

### Fast Rollback Strategy

```bash
#!/bin/bash
# scripts/rollback.sh

ENVIRONMENT=$1

case $ENVIRONMENT in
  vercel)
    vercel alias set https://previous-deployment.vercel.app your-domain.com
    ;;
  netlify)
    netlify rollback --site=your-site-id
    ;;
  aws)
    # Restore from S3 version
    aws s3 cp s3://your-bucket/dist@v1 s3://your-bucket/dist/ --recursive
    aws cloudfront create-invalidation --distribution-id $ID --paths "/*"
    ;;
  *)
    echo "Unknown environment: $ENVIRONMENT"
    exit 1
    ;;
esac

echo "Rollback to $ENVIRONMENT complete"
```

---

## Monitoring

### Error Tracking (Sentry)

```typescript
import * as Sentry from '@sentry/svelte';

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  environment: import.meta.env.MODE,
  tracesSampleRate: 1.0
});

// Capture errors
try {
  // Your code
} catch (error) {
  Sentry.captureException(error);
}
```

### Analytics (Google Analytics)

```typescript
// Track page views
import { gtag } from 'gtag';

gtag('config', import.meta.env.VITE_GA_ID, {
  page_title: document.title,
  page_location: window.location.href
});

// Track events
gtag('event', 'game_won', {
  event_category: 'game',
  event_label: 'puzzle',
  value: gameState.moves
});
```

### Performance Monitoring

```typescript
import { getCLS, getFID, getLCP, getTTFB } from 'web-vitals';

// Track Web Vitals
getCLS(console.log);
getFID(console.log);
getLCP(console.log);
getTTFB(console.log);

// Send to analytics
function sendToAnalytics(metric) {
  gtag('event', metric.name, {
    value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
    event_category: 'Web Vitals',
    event_label: metric.id,
    non_interaction: true
  });
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getLCP(sendToAnalytics);
```

---

## Security

### Content Security Policy

Add to `index.html`:

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self';
               script-src 'self';
               style-src 'self' 'unsafe-inline';
               img-src 'self' data: https:;
               font-src 'self';
               connect-src 'self' https://api.example.com;
               object-src 'none';
               base-uri 'self';
               form-action 'self';">
```

### Security Headers

For Nginx:

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
```

For CloudFront:

```json
{
  "Headers": [
    {
      "HeaderName": "X-Frame-Options",
      "Value": "SAMEORIGIN"
    },
    {
      "HeaderName": "X-Content-Type-Options",
      "Value": "nosniff"
    }
  ]
}
```

---

## Checklist Summary

### Pre-Deployment
- [ ] All tests passing
- [ ] TypeScript compilation successful
- [ ] Linting passed
- [ ] Bundle size within budget
- [ ] Lighthouse score > 90
- [ ] Environment variables configured

### Deployment
- [ ] Build successful
- [ ] Assets uploaded
- [ ] CDN configured
- [ ] Headers set correctly
- [ ] HTTPS enabled
- [ ] Domain configured

### Post-Deployment
- [ ] Smoke tests passed
- [ ] Health check endpoint responding
- [ ] Application functional
- [ ] Monitoring active
- [ ] Analytics tracking
- [ ] Error tracking configured

### Rollback Plan
- [ ] Previous deployment archived
- [ ] Rollback procedure documented
- [ ] Rollback tested (if possible)
- [ ] Team knows rollback process

---

**Last Updated:** 2025-10-31
**Version:** 1.0
