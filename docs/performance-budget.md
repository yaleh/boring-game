# Animation Performance Budget

**Date:** 2025-10-31
**Stage:** 2.2 - Animation & Rendering Strategy
**Target:** 60fps (16.67ms per frame)
**Platforms:** Desktop (Chrome, Firefox, Safari, Edge), Mobile (iOS Safari, Chrome Mobile)

## Frame Time Budget

### 60fps Target = 16.67ms per frame

```
┌─────────────────────────────────────────────┐
│ Total Frame Budget: 16.67ms                 │
├─────────────────────────────────────────────┤
│ Core Game Logic         │ 4-5ms   │ 30%    │
│ Animation Updates       │ 2-3ms   │ 15%    │
│ Rendering               │ 4-5ms   │ 25%    │
│ Browser Overhead        │ 2-3ms   │ 15%    │
│ Safety Margin           │ 2-3ms   │ 15%    │
└─────────────────────────────────────────────┘
```

### Animation System Budget: 2-3ms (15%)

This budget includes:
- Easing function calculations
- Transform interpolation
- State updates
- Callback execution
- Performance metrics collection

**Breakdown:**
```
Transform Calculations: 0.5-1ms
Easing Computation:     0.3-0.5ms
State Management:       0.5-1ms
Callback Overhead:      0.2-0.3ms
Monitoring:             0.1-0.2ms
```

## Memory Budget

### Animation System Memory: < 2MB

```
Per-Animation Memory:
  - AnimationFrame object:        ~200 bytes
  - Callback closures:            ~100 bytes
  - Performance tracking:         ~50 bytes
  - Transform data:               ~100 bytes
  ─────────────────────────────────
  Total per animation:            ~450 bytes

Concurrent Animations (typical):  10-20
Total Active Memory:             4.5-9KB

Performance History Buffer:
  - 60 frame history:             ~1KB
  - Metrics tracking:             < 1KB

Total System Overhead:            ~10KB
```

**Memory Targets:**
- Peak concurrent animations: 50 (22KB)
- Animation queue buffer: 100 animations (45KB)
- Total animation memory: < 2MB (with 1000 animations)

## CPU Usage Targets

### Desktop (MacBook Pro M1 / Windows Gaming Rig)

```
Idle (no animations):     < 1% CPU
1-5 concurrent:           1-3% CPU
10-20 concurrent:         3-5% CPU
Peak (50 animations):     8-12% CPU
```

### Mobile (iPhone 13 / Pixel 6)

```
Idle:                     < 2% CPU
1-5 concurrent:           2-5% CPU
10-20 concurrent:         5-10% CPU
Peak (30 animations):     15-20% CPU
```

### Power Consumption Impact

**Low Power Mode (prefers-reduced-motion active):**
- Animations complete in < 50ms
- Zero background processing
- 95% reduction in animation CPU usage

## Battery Impact Targets

### Desktop (Laptop)
```
Normal Mode:              Low impact (< 5% battery drain/hour)
Game Mode (max effects):  Medium impact (< 15% battery drain/hour)
```

### Mobile
```
Normal Use:               Low impact (< 3%/hour)
Heavy Animation Scenes:   Medium impact (< 8%/hour)
Background Tab:           Minimal impact (< 0.5%/hour)
```

## Performance Thresholds & Alerts

### Warning Thresholds (Yellow)

| Metric | Desktop | Mobile |
|--------|---------|--------|
| Frame Time | > 14ms | > 12ms |
| FPS Drop | < 55fps | < 50fps |
| CPU Usage | > 10% | > 15% |
| Dropped Frames | > 5% | > 10% |

### Critical Thresholds (Red)

| Metric | Desktop | Mobile |
|--------|---------|--------|
| Frame Time | > 16ms | > 14ms |
| FPS Drop | < 50fps | < 45fps |
| CPU Usage | > 15% | > 20% |
| Dropped Frames | > 10% | > 15% |

### Automatic Degradation

When performance drops below thresholds:

1. **First Threshold (Warning)**
   - Skip every other frame for non-critical animations
   - Reduce animation update frequency to 30fps
   - Prioritize player-critical animations

2. **Second Threshold (Critical)**
   - Enable reduced motion mode
   - Pause all non-essential animations
   - Show performance warning to user

3. **Emergency Mode**
   - Complete all animations immediately
   - Disable animation system temporarily
   - Log performance metrics for debugging

## GPU Acceleration Strategy

### GPU-Friendly Properties ✅

These properties trigger GPU acceleration:
- `transform: translateX/Y/Z`
- `transform: scaleX/Y/Z`
- `transform: rotate()`
- `transform: perspective()`
- `opacity`

**Target:** 90%+ of animations use only GPU-friendly properties

### CPU-Bound Properties ⚠️

Avoid these for high-frequency animations:
- `width` / `height`
- `top` / `left` / `right` / `bottom`
- `margin` / `padding`
- `border`
- `box-shadow` (when animated)

**Rule:** CPU-bound properties only for static or infrequent animations (< 5fps)

## Accessibility Budget

### Reduced Motion Mode

When `prefers-reduced-motion: reduce` is detected:

1. **Duration Reduction:**
   - All animations: 0ms (instant)
   - No easing calculations
   - No render loop activation

2. **Energy Saving:**
   - 0% CPU impact during animations
   - 0 GPU operations
   - Immediate state transitions

3. **Feature Parity:**
   - All state changes still occur
   - Callbacks execute with final values
   - Game logic remains intact

**Impact:** 99% reduction in animation system overhead

## Monitoring & Metrics

### Real-Time Metrics

Collected every frame:
```typescript
interface FrameMetrics {
  frameTime: number;           // ms
  fps: number;                 // instantaneous fps
  frameNumber: number;         // total frames rendered
  timestamp: number;           // performance.now()
  droppedFrames: number;       // cumulative
  activeAnimations: number;    // concurrent count
  cpuUsage: number;            // estimated %
}
```

### Aggregated Metrics (Every Second)

```typescript
interface SecondMetrics {
  avgFrameTime: number;
  minFrameTime: number;
  maxFrameTime: number;
  avgFps: number;
  droppedFrameRate: number;    // %
  animationCount: {
    started: number;
    completed: number;
    cancelled: number;
  };
  memoryUsage: number;         // MB
}
```

### Performance Log

Store metrics when thresholds are exceeded:
```typescript
interface PerformanceAlert {
  timestamp: number;
  severity: 'warning' | 'critical';
  metric: keyof FrameMetrics;
  value: number;
  threshold: number;
  activeAnimations: number;
  scene: string;              // game scene context
}
```

## Optimization Guidelines

### 1. Animation Pooling
- Reuse animation objects
- Avoid creating new objects per frame
- Pre-allocate transform objects

### 2. Batch Updates
- Group multiple transforms
- Apply all changes in single pass
- Avoid forced layout (read-after-write)

### 3. Prioritization System

Critical animations (always run):
- Player input feedback
- Game state transitions
- Timer animations

Important animations (run if budget allows):
- Move validations
- UI feedback
- Enemy animations

Optional animations (skip if needed):
- Background effects
- Particle systems
- Decorative animations

### 4. Frame Budget Management

At start of each frame:
```typescript
const startTime = performance.now();
const timeBudget = 16.67; // ms

for (const animation of prioritizedQueue) {
  const animationStart = performance.now();

  // Update animation
  animation.update();

  // Check budget
  if (performance.now() - startTime > timeBudget) {
    // Skip remaining animations
    break;
  }
}
```

## Testing Requirements

### Performance Tests

1. **Stress Test:**
   - 100 simultaneous animations
   - Measure frame time
   - Verify FPS stays above 55

2. **Load Test:**
   - 50 animations, 5 minutes
   - Monitor memory leaks
   - Check CPU usage

3. **Accessibility Test:**
   - Reduced motion enabled
   - Verify instant completion
   - Check energy usage

4. **Cross-Browser Test:**
   - Chrome, Firefox, Safari, Edge
   - Measure performance variance
   - Document optimizations per browser

### Success Criteria

- ✅ 60fps maintained with 10+ concurrent animations
- ✅ < 5% CPU usage on target devices
- ✅ < 2MB memory usage with 50 animations
- ✅ Zero dropped frames in normal conditions
- ✅ Accessibility mode works correctly
- ✅ All performance thresholds met

## Implementation Checklist

- [ ] Implement frame time tracking
- [ ] Create animation prioritization system
- [ ] Add performance monitoring hooks
- [ ] Implement automatic degradation
- [ ] Create performance test suite
- [ ] Add memory leak detection
- [ ] Document optimization patterns
- [ ] Set up CI performance checks

## References

- [MDN: requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame)
- [Google: Rendering Performance](https://developers.google.com/web/fundamentals/performance/rendering)
- [Web.dev: Animation Performance](https://web.dev/animations-and-performance/)
- [WCAG: Animation from Interactions](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html)

---

**Budget Owner:** Animation System Team
**Review Cadence:** Weekly during development, monthly after release
**Last Updated:** 2025-10-31
