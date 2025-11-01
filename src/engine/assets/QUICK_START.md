# Asset Manager - Quick Start Guide

## Installation

The Asset Manager is part of the game engine. No additional installation required.

```typescript
import {
  AssetManager,
  AssetType,
  AssetPriority,
  LoadingStrategy
} from '@boring-game/engine';
```

## 1-Minute Setup

```typescript
import { EventEmitter } from '@boring-game/engine/core/EventEmitter.js';
import { AssetManager } from '@boring-game/engine/assets/index.js';

const eventEmitter = new EventEmitter();
const assetManager = new AssetManager(eventEmitter);

await assetManager.init();
```

## Register Assets

```typescript
// Image
assetManager.registerAsset({
  id: 'player',
  type: AssetType.IMAGE,
  url: '/assets/player.png',
  size: 2048,
  width: 64,
  height: 64,
  format: 'png',
  hasAlpha: true
});

// Audio
assetManager.registerAsset({
  id: 'jump-sound',
  type: AssetType.AUDIO,
  url: '/audio/jump.wav',
  size: 10240,
  duration: 0.5,
  format: 'wav',
  channels: 1,
  sampleRate: 44100
});

// JSON
assetManager.registerAsset({
  id: 'level-config',
  type: AssetType.JSON,
  url: '/data/level1.json',
  size: 1024
});
```

## Load Assets

```typescript
// Simple load
const sprite = await assetManager.load<ImageBitmap>('player');

// With progress tracking
await assetManager.load('jump-sound', {
  onProgress: (progress) => {
    updateProgressBar(progress); // 0-100
  }
});

// Batch load
const results = await assetManager.loadBatch(['player', 'jump-sound', 'level-config']);
```

## Preload Critical Assets

```typescript
await assetManager.preloadGroup(
  'game-start',
  ['player', 'ui-elements', 'background'],
  [],
  AssetPriority.CRITICAL
);
// Game can start when this completes
```

## Check Cache

```typescript
const stats = await assetManager.getStats();
console.log(`Cache hit rate: ${stats.cache.hitRate}%`);
console.log(`Total loads: ${stats.assets.totalLoads}`);
```

## Common Patterns

### Loading Screen
```typescript
class LoadingScreen {
  constructor(private manager: AssetManager) {
    eventEmitter.on('asset:load:progress', (progress) => {
      this.updateProgress(progress.percentage);
    });
  }

  async loadGameAssets() {
    await this.manager.preloadGroup(
      'critical',
      ['ui', 'player', 'textures'],
      [],
      AssetPriority.CRITICAL
    );
    this.hide();
  }
}
```

### Error Handling
```typescript
try {
  await assetManager.load('asset-id');
} catch (error) {
  console.error('Failed to load asset:', error);
  // Show fallback UI
}
```

### Dependencies
```typescript
// Asset B depends on Asset A
assetManager.registerAsset(assetB, {
  dependencies: [
    { assetId: 'asset-a', required: true, loadAfter: [] }
  ]
});
```

## Configuration

```typescript
const assetManager = new AssetManager(eventEmitter, {
  maxConcurrentLoads: 6,        // Parallel loads
  defaultTimeout: 30000,        // 30s timeout
  defaultRetryCount: 3,         // Retry 3x on failure
  enableCache: true,            // Enable caching
  enablePreloading: true,       // Enable preloading
  cacheConfig: {
    maxMemoryEntries: 100,      // Memory cache size
    maxMemorySize: 50 * 1024 * 1024, // 50MB
    defaultTTL: 24 * 60 * 60 * 1000, // 24 hours
    evictionPolicy: 'lru'       // LRU eviction
  }
});
```

## API Reference

### AssetManager

**Methods:**
- `init()` - Initialize the manager
- `registerAsset(asset, options)` - Register an asset
- `load<T>(assetId, options)` - Load an asset
- `loadBatch(assetIds)` - Load multiple assets
- `preloadGroup(id, assets, deps, priority)` - Preload group
- `unload(assetId)` - Unload asset
- `clearCache()` - Clear all caches
- `getStats()` - Get statistics

### Options

```typescript
interface LoadOptions {
  priority?: AssetPriority;        // Load priority
  strategy?: LoadingStrategy;       // Load strategy
  timeout?: number;                 // Timeout in ms
  retryCount?: number;              // Retry attempts
  cache?: boolean;                  // Enable cache
  dependencies?: string[];          // Dependencies
  preload?: boolean;                // Preload flag
  onProgress?: (progress: number) => void;  // Progress callback
  onComplete?: () => void;          // Complete callback
  onError?: (error: Error) => void; // Error callback
}
```

## Best Practices

1. **Register all assets at game start**
2. **Preload critical game assets**
3. **Use progress callbacks for loading UI**
4. **Cache frequently used assets**
5. **Unload assets when no longer needed**
6. **Handle errors gracefully**

## Troubleshooting

**Assets not loading?**
- Check URL paths
- Verify CORS settings
- Check network connectivity

**Cache hit rate low?**
- Increase cache TTL
- Increase memory cache size
- Check for cache evictions

**Slow loads?**
- Increase concurrent load limit
- Enable aggressive caching
- Use CDN for assets

**Progress stuck?**
- Verify asset sizes
- Check network status
- Enable debug logging

## Events

```typescript
eventEmitter.on('asset:load:start', ({ assetId }) => {});
eventEmitter.on('asset:load:progress', (progress) => {});
eventEmitter.on('asset:load:complete', ({ assetId, result }) => {});
eventEmitter.on('asset:load:error', ({ assetId, error }) => {});
eventEmitter.on('cache:hit', ({ assetId }) => {});
eventEmitter.on('cache:miss', ({ assetId }) => {});
eventEmitter.on('preload:complete', ({ groupId }) => {});
```

## Performance Tips

- **Set `maxConcurrentLoads` to 6-8 for desktop**
- **Set `maxConcurrentLoads` to 3-4 for mobile**
- **Use `AssetPriority.LOW` for non-critical assets**
- **Enable aggressive caching for single-page games**
- **Preload only what you need**

## Support

For more information, see:
- `/STAGE_2_4_ASSET_MANAGER_REPORT.md` - Full documentation
- `/STAGE_2_4_SUMMARY.md` - Implementation summary
- `/src/engine/assets/tests/AssetManager.spec.ts` - Usage examples
