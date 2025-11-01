# Audio System Integration Guide

## Iteration 3.3: Audio System Implementation

### Overview

The audio system provides comprehensive audio playback capabilities for the puzzle game, including:
- **Sound Effects (SFX)**: Low-latency playback for game interactions
- **Background Music**: Seamless looping music tracks
- **Spatial Audio**: 3D positional audio for immersive experience
- **Volume Controls**: Master, SFX, and music volume control
- **Mute Functionality**: Per-channel and master mute
- **Persistence**: Settings saved to localStorage

### Architecture

```
AudioManager
├── AudioLoader (loading and caching)
├── AudioControls (volume and mute)
└── Web Audio API (playback and spatial)
```

### Quick Start

#### 1. Initialize Audio System

```typescript
import { AudioManager } from '../engine/audio/index.js';

const audioManager = new AudioManager({
  masterVolume: 0.8,
  sfxVolume: 0.9,
  musicVolume: 0.6,
  enableSpatialAudio: true,
  maxConcurrentSFX: 8
});

// Initialize (call on user interaction)
await audioManager.init();
```

#### 2. Play Sound Effects

```typescript
// Simple SFX
await audioManager.playSFX('move-valid');

// SFX with options
await audioManager.playSFX('explosion', {
  volume: 0.8,
  spatial: { x: 10, y: 20, z: 0 }
});
```

#### 3. Play Background Music

```typescript
// Looping music
await audioManager.playMusic('background-main', { loop: true });

// Non-looping music
await audioManager.playMusic('win-jingle', { loop: false });
```

#### 4. Control Volume

```typescript
// Volume control
audioManager.setMasterVolume(0.5);
audioManager.setSFXVolume(0.8);
audioManager.setMusicVolume(0.6);

// Mute control
audioManager.setMuted(true);
audioManager.setSFXMuted(true);
```

#### 5. Save Settings

```typescript
// Persist settings
await audioManager.saveSettings();

// Load settings
audioManager.loadSettings();
```

### Audio Assets

#### File Structure

```
/audio/
├── sfx/
│   ├── move-valid.ogg    (64kbps)
│   ├── move-invalid.ogg  (64kbps)
│   ├── click.ogg         (64kbps)
│   ├── win.ogg          (64kbps)
│   └── lose.ogg         (64kbps)
└── music/
    └── background-main.mp3 (128kbps)
```

#### Asset Specifications

| Type | Format | Bitrate | Max Size |
|------|--------|---------|----------|
| SFX | OGG | 64kbps | < 50KB each |
| Music | MP3 | 128kbps | < 150KB total |

**Total Budget**: < 200KB

### Integration with Game Events

#### Example: Puzzle Game

```typescript
// In your game event handler
gameEngine.on('move-validated', async (event) => {
  if (event.data.valid) {
    await audioManager.playSFX('move-valid', { volume: 0.8 });
  } else {
    await audioManager.playSFX('move-invalid', { volume: 0.6 });
  }
});

gameEngine.on('game-won', async () => {
  await audioManager.playMusic('win-jingle', { loop: false });
  await audioManager.playSFX('win', { volume: 1.0 });
});

gameEngine.on('game-lost', async () => {
  await audioManager.playMusic('lose-jingle', { loop: false });
});
```

### Spatial Audio

#### Set Listener Position

```typescript
// Player position (camera/viewer)
audioManager.setListenerPosition({
  x: player.x,
  y: player.y,
  z: 0
});
```

#### Play Positional SFX

```typescript
// Sound at specific position
await audioManager.playSFX('explosion', {
  spatial: { x: 100, y: 200, z: 0 }
});
```

### Preloading Strategy

#### Critical SFX (Preloaded)
- `move-valid`
- `move-invalid`
- `click`
- `win`
- `lose`

#### Music (Lazy Loaded)
- `background-main`

```typescript
// Preload critical SFX
await audioManager.preloadCriticalSFX();

// Lazy load music
await audioLoader.lazyLoadMusic();
```

### Performance

#### Targets

- **SFX Latency**: < 100ms
- **Concurrent SFX**: 8+ simultaneous
- **Cache Hit Rate**: > 90%
- **Memory Usage**: < 10MB
- **Bundle Impact**: < 50KB

#### Monitoring

```typescript
const metrics = audioManager.getMetrics();

console.log('Audio Metrics:', {
  totalSFXPlayed: metrics.totalSFXPlayed,
  avgLatency: metrics.avgSFXLatency,
  activeSources: metrics.activeSources,
  cacheHitRate: metrics.cacheHitRate
});
```

### Error Handling

#### Graceful Degradation

```typescript
try {
  await audioManager.playSFX('sound');
} catch (error) {
  console.warn('Audio playback failed:', error);
  // Game continues without audio
}
```

#### Permission Handling

```typescript
audioManager.addEventListener('audio:permission-granted', () => {
  console.log('Audio permissions granted');
});

audioManager.addEventListener('audio:permission-denied', () => {
  console.log('Audio permissions denied');
});
```

### Testing

#### Unit Tests

```bash
# Run audio system tests
npm run test:unit -- src/engine/audio/tests/

# Run with coverage
npm run test:unit -- --coverage src/engine/audio/tests/
```

#### E2E Tests

```bash
# Run E2E audio tests
npm run test:e2e -- audio-system.spec.ts
npm run test:e2e -- audio-controls.spec.ts
```

### Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Web Audio API | ✅ | ✅ | ✅ | ✅ |
| Spatial Audio | ✅ | ✅ | ⚠️ | ✅ |
| AudioContext | ✅ | ✅ | ✅ | ✅ |

### Best Practices

1. **Initialize on User Interaction**
   - AudioContext requires user gesture
   - Initialize in click/touch handlers

2. **Preload Critical SFX**
   - Load during game startup
   - Ensures < 100ms latency

3. **Use Spatial Audio Sparingly**
   - Enable only for 3D games
   - Can impact performance

4. **Limit Concurrent SFX**
   - Default: 8 concurrent
   - Prevents audio congestion

5. **Handle Errors Gracefully**
   - Always wrap in try/catch
   - Fall back to silent mode

6. **Persist Settings**
   - Save on every change
   - Load on game start

### API Reference

#### AudioManager

```typescript
class AudioManager {
  // Initialization
  async init(): Promise<void>

  // Playback
  async playSFX(id: string, options?: PlaybackOptions): Promise<void>
  async playMusic(id: string, options?: PlaybackOptions): Promise<void>
  stopMusic(): void

  // Volume Control
  setMasterVolume(volume: number): void
  setSFXVolume(volume: number): void
  setMusicVolume(volume: number): void
  getMasterVolume(): number
  getSFXVolume(): number
  getMusicVolume(): number

  // Mute Control
  setMuted(muted: boolean): void
  setSFXMuted(muted: boolean): void
  setMusicMuted(muted: boolean): void
  isMuted(): boolean
  isSFXMuted(): boolean
  isMusicMuted(): boolean

  // Spatial Audio
  setListenerPosition(position: SpatialPosition): void
  isSpatialAudioEnabled(): boolean

  // Settings
  async saveSettings(): Promise<void>
  loadSettings(): AudioSettings

  // Preloading
  async preloadCriticalSFX(): Promise<void>

  // Cleanup
  async destroy(): Promise<void>
}
```

#### AudioLoader

```typescript
class AudioLoader {
  // Loading
  async load(id: string, url: string): Promise<AudioLoadResult>

  // Preloading
  async preloadCriticalSFX(): Promise<AudioLoadResult[]>
  async lazyLoadMusic(): Promise<AudioLoadResult[]>

  // Caching
  getFromCache(id: string): AudioBuffer | undefined
  clearCache(): void
  getCacheSize(): number
}
```

#### AudioControls

```typescript
class AudioControls {
  // Settings
  getSettings(): AudioSettings
  saveSettings(): void
  loadSettings(): void

  // Volume
  getMasterVolume(): number
  setMasterVolume(volume: number): void
  getEffectiveSFXVolume(): number
  getEffectiveMusicVolume(): number

  // Mute
  isMuted(): boolean
  setMuted(muted: boolean): void
  toggleMute(): boolean

  // Export/Import
  exportSettings(): object
  importSettings(data: object): void
}
```

### Troubleshooting

#### Audio Not Playing

1. Check AudioContext initialization
2. Verify user interaction occurred
3. Check browser console for errors
4. Verify audio file paths

#### Low Performance

1. Reduce concurrent SFX limit
2. Disable spatial audio if not needed
3. Clear audio cache periodically
4. Check memory usage

#### Missing Settings

1. Verify localStorage access
2. Check settings version
3. Clear corrupted data
4. Reset to defaults

### Migration Guide

#### From v2.x to v3.3

```typescript
// Old API
game.playSound('move');

// New API
await audioManager.playSFX('move-valid', { volume: 0.8 });
```

### Future Enhancements

- [ ] Dynamic audio mixing
- [ ] Real-time audio effects
- [ ] Voice audio support
- [ ] Audio streaming
- [ ] Cross-tab synchronization
