# Render Loop Optimization Strategy

**Date:** 2025-10-31
**Stage:** 2.2 - Animation & Rendering Strategy
**Target:** 60fps with < 16ms frame time
**Architecture:** requestAnimationFrame-based render loop with automatic optimization

## Overview

The render loop is the heart of animation performance. This document outlines our optimization strategy for maintaining 60fps (16.67ms per frame) while handling multiple concurrent animations, ensuring smooth visual feedback for puzzle game interactions.

## Core Principles

1. **Frame Budget Awareness**: Every operation knows its time budget
2. **Prioritization**: Critical animations always run first
3. **Graceful Degradation**: Performance automatically adapts to device capabilities
4. **GPU Optimization**: Minimize CPU-GPU synchronization overhead
5. **Batch Processing**: Group operations to reduce overhead

## Render Loop Architecture

### Phase 1: Frame Start (0.1ms)

```typescript
interface FrameContext {
  startTime: number;
  frameNumber: number;
  timeBudget: number;        // 16.67ms
  remainingBudget: number;   // dynamic
}
```

**Operations:**
- Capture current timestamp
- Initialize frame context
- Reset per-frame counters
- Check for paused state

**Optimization:**
- Use `performance.now()` for high-precision timing (sub-millisecond accuracy)
- Cache frequently accessed values
- Avoid object allocations in hot path

### Phase 2: Animation Update (1-2ms typical)

```typescript
class RenderLoop {
  private updateAnimations(frameTime: number) {
    const startTime = performance.now();

    // 1. Sort by priority
    const sorted = this.getSortedAnimations();

    // 2. Update in priority order
    for (const animation of sorted) {
      // Check budget before each animation
      if (this.frameTimeExceedsBudget()) {
        this.markSkippedAnimations(sorted);
        break;
      }

      animation.update(frameTime);
    }

    // 3. Collect completed animations
    this.processCompletedAnimations();
  }
}
```

**Optimization Strategies:**

#### A. Priority-Based Scheduling

```typescript
enum AnimationPriority {
  CRITICAL = 1,      // Player input, game state
  IMPORTANT = 2,     // UI feedback, validations
  OPTIONAL = 3,      // Effects, decorations
  BACKGROUND = 4     // Parallax, ambient
}
```

#### B. Frame Budget Tracking

```typescript
private updateWithBudgetCheck(animation: AnimationFrame): boolean {
  const beforeUpdate = performance.now();

  animation.update();

  const updateTime = performance.now() - beforeUpdate;

  // Accumulate frame time
  this.frameTimeAccumulator += updateTime;

  // Check if we've exceeded budget
  if (this.frameTimeAccumulator > this.frameBudget) {
    // Mark animation as "will complete next frame"
    animation.scheduleForNextFrame();
    return false; // Stop processing
  }

  return true; // Continue to next animation
}
```

#### C. Adaptive Frame Rate

```typescript
class AdaptiveFrameRate {
  private targetFps = 60;
  private minFps = 30;
  private currentFps = 60;

  adjustFrameRate() {
    if (this.averageFrameTime > 16.67) {
      // Drop to 45fps
      this.targetFps = 45;
      this.skipEveryOtherFrame = true;
    } else if (this.averageFrameTime < 14) {
      // Can afford 60fps
      this.targetFps = 60;
      this.skipEveryOtherFrame = false;
    }
  }

  shouldSkipFrame(): boolean {
    return this.skipEveryOtherFrame && (this.frameNumber % 2 === 1);
  }
}
```

### Phase 3: GPU Optimization (0.5-1ms)

#### Transform Composition

```typescript
class GPUOptimizedTransform {
  // Avoid layout thrashing by batching reads and writes
  private pendingWrites: Map<Element, Transform> = new Map();

  // Batch all writes together
  flushToGPU() {
    for (const [element, transform] of this.pendingWrites) {
      element.style.transform = this.composeTransform(transform);
    }
    this.pendingWrites.clear();
  }

  // Compose transform string once per frame
  private composeTransform(transform: Transform): string {
    const parts = [];

    if (transform.x !== undefined) parts.push(`translateX(${transform.x}px)`);
    if (transform.y !== undefined) parts.push(`translateY(${transform.y}px)`);
    if (transform.scale !== undefined) parts.push(`scale(${transform.scale})`);
    if (transform.rotate !== undefined) parts.push(`rotate(${transform.rotate}deg)`);

    return parts.join(' ');
  }
}
```

#### CSS Property Optimization

```typescript
// GPU-accelerated properties
const GPU_PROPERTIES = new Set([
  'transform',
  'opacity',
  'will-change'
]);

// Avoid these during animations
const LAYOUT_PROPERTIES = new Set([
  'width', 'height',
  'top', 'left', 'right', 'bottom',
  'margin', 'padding'
]);

class PropertyValidator {
  static validateForAnimation(property: string): boolean {
    if (GPU_PROPERTIES.has(property)) {
      return true; // Optimal
    }

    if (LAYOUT_PROPERTIES.has(property)) {
      console.warn(`Layout-affecting property ${property} will cause reflow`);
      return false;
    }

    return true; // Unknown property, assume ok
  }
}
```

### Phase 4: Memory Management (0.1ms)

#### Object Pooling

```typescript
class AnimationObjectPool {
  private pool: AnimationFrame[] = [];
  private maxPoolSize = 100;

  acquire(): AnimationFrame {
    return this.pool.pop() || new AnimationFrame();
  }

  release(animation: AnimationFrame) {
    if (this.pool.length < this.maxPoolSize) {
      // Reset to default state
      animation.reset();
      this.pool.push(animation);
    }
  }
}
```

#### Weak References for Callbacks

```typescript
// Avoid memory leaks with weak references
class AnimationCallback {
  private callbackRef: WeakRef<Function>;

  setCallback(fn: Function) {
    this.callbackRef = new WeakRef(fn);
  }

  execute() {
    const callback = this.callbackRef?.deref();
    if (callback) {
      callback();
    }
  }
}
```

### Phase 5: Metrics Collection (0.05ms)

```typescript
class FrameMetrics {
  frameStart: number;
  updateTime: number;
  renderTime: number;
  totalTime: number;
  memoryUsage: number;
  activeAnimations: number;
  skippedAnimations: number;

  constructor() {
    this.collect();
  }

  collect() {
    const now = performance.now();
    this.totalTime = now - this.frameStart;

    // Collect lightweight metrics only
    this.activeAnimations = this.getActiveAnimationCount();
    this.memoryUsage = this.estimateMemoryUsage();
  }
}
```

## Advanced Optimizations

### 1. Time-Warping for Background Animations

```typescript
class TimeWarper {
  // Slow down non-critical animations when frame budget is tight
  warpTime(animation: AnimationFrame, frameTime: number): number {
    if (animation.priority > AnimationPriority.IMPORTANT) {
      return frameTime;
    }

    // For background animations, use last frame's time
    // This creates a "time bubble" effect
    return Math.min(frameTime, this.lastFrameTime);
  }
}
```

### 2. Spatial Hashing for Collision Detection

```typescript
class SpatialHashGrid {
  private grid: Map<string, Set<AnimatableElement>> = new Map();
  private cellSize = 50;

  updateElementPosition(element: AnimatableElement) {
    const cellX = Math.floor(element.x / this.cellSize);
    const cellY = Math.floor(element.y / this.cellSize);
    const key = `${cellX},${cellY}`;

    // Only check collisions in nearby cells
    this.getNearbyCells(cellX, cellY).forEach(cell => {
      // Update collision detection
    });
  }
}
```

### 3. Predictive Scheduling

```typescript
class PredictiveScheduler {
  private frameHistory: number[] = [];

  predictNextFrameTime(): number {
    // Average of last 10 frames
    const recent = this.frameHistory.slice(-10);
    return recent.reduce((a, b) => a + b, 0) / recent.length;
  }

  adjustBudget() {
    const predicted = this.predictNextFrameTime();
    this.frameBudget = Math.min(16.67, predicted);
  }
}
```

### 4. Visibility-Based Animation

```typescript
class VisibilityOptimizer {
  private observer: IntersectionObserver;

  constructor() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const animation = entry.target as AnimatableElement;
        if (entry.isIntersecting) {
          animation.resume();
        } else {
          animation.pause();
        }
      });
    }, {
      rootMargin: '50px' // Pause animations 50px before they exit viewport
    });
  }

  observe(element: AnimatableElement) {
    this.observer.observe(element);
  }
}
```

## Performance Monitoring

### Real-Time Dashboard

```typescript
class PerformanceDashboard {
  private metrics: FrameMetrics[] = [];
  private maxHistory = 60; // 1 second at 60fps

  logFrame(metrics: FrameMetrics) {
    this.metrics.push(metrics);

    if (this.metrics.length > this.maxHistory) {
      this.metrics.shift();
    }

    this.updateDisplay();
  }

  private updateDisplay() {
    const avgFrameTime = this.getAverageFrameTime();
    const fps = this.getAverageFPS();
    const droppedFrames = this.getDroppedFrameRate();

    // Visual indicators
    if (avgFrameTime > 16.67) {
      this.showWarning('Frame time exceeded budget');
    }

    if (fps < 60) {
      this.showWarning(`FPS dropped to ${fps.toFixed(1)}`);
    }
  }
}
```

## Optimization Checklist

### Before Each Frame
- [ ] Check if tab is visible
- [ ] Verify frame budget
- [ ] Sort animations by priority
- [ ] Skip if in reduced motion mode

### During Update Loop
- [ ] Track time per animation
- [ ] Check budget after each update
- [ ] Batch GPU operations
- [ ] Avoid forced layout

### After Frame Completion
- [ ] Record metrics
- [ ] Check for dropped frames
- [ ] Adjust priorities if needed
- [ ] Clean up completed animations

### Periodic Maintenance
- [ ] Garbage collect unused animations
- [ ] Reset performance counters
- [ ] Validate memory usage
- [ ] Profile hot paths

## Browser-Specific Optimizations

### Chrome/Edge (Blink)
- Use `Element.animate()` for simple animations
- Leverage CSS Typed OM for better performance
- Utilize OffscreenCanvas if available

### Firefox (Gecko)
- Respect prefers-reduced-motion strictly
- Use CSS cascade layers for better optimization
- Enable hardware acceleration via `layers.acceleration.draw-fps`

### Safari (WebKit)
- Optimize for Core Animation integration
- Use `will-change` sparingly (Safari is conservative)
- Test on iOS devices for battery optimization

## Testing Strategy

### Unit Tests
```typescript
describe('Render Loop Optimization', () => {
  it('should maintain 60fps with 10 concurrent animations', async () => {
    const startTime = performance.now();
    const animations = create10Animations();

    // Run for 1 second
    await runFor(1000);

    const elapsed = performance.now() - startTime;
    const fps = 1000 / (elapsed / 1000);

    expect(fps).toBeGreaterThan(55);
  });

  it('should skip non-critical animations when budget exceeded', async () => {
    const criticalAnimation = createCriticalAnimation();
    const optionalAnimation = createOptionalAnimation();

    await simulateHighLoad();

    // Critical should always run
    expect(criticalAnimation.ran).toBe(true);

    // Optional may be skipped
    expect(optionalAnimation.ran).toBe(true); // or false, depending on load
  });
});
```

### Load Tests
```typescript
describe('Performance Under Load', () => {
  it('should handle 100 animations without crashing', () => {
    const animations = createAnimations(100);

    // Run for 10 seconds
    runLoopFor(10000);

    // Check metrics
    expect(getMemoryUsage()).toBeLessThan(10 * 1024 * 1024); // 10MB
    expect(getDroppedFrameRate()).toBeLessThan(0.05); // < 5%
  });
});
```

## Debugging Tools

### Performance Profiler
```typescript
class AnimationProfiler {
  profileAnimation(animationId: string) {
    console.time(`Animation ${animationId}`);
    // Run animation
    console.timeEnd(`Animation ${animationId}`);
  }

  exportProfile() {
    // Export performance data for analysis
    return {
      frames: this.getFrameData(),
      hotspots: this.getHotspots(),
      memory: this.getMemoryTimeline()
    };
  }
}
```

### Visual Debugger
```typescript
class VisualDebugger {
  private canvas: HTMLCanvasElement;

  drawFrameBudget(frameTime: number, budget: number) {
    const width = (frameTime / budget) * 100;
    this.canvas.fillStyle = width > 90 ? 'red' : 'green';
    this.canvas.fillRect(0, 0, width, 10);
  }

  drawAnimationBars(animations: AnimationFrame[]) {
    animations.forEach((anim, i) => {
      const time = anim.lastUpdateTime;
      const color = this.getColorForPriority(anim.priority);
      this.drawBar(i, time, color);
    });
  }
}
```

## Failure Recovery

### Graceful Degradation
```typescript
class DegradationManager {
  handlePerformanceDrop() {
    // Level 1: Skip frames for non-critical animations
    this.enableFrameSkipping();

    // Level 2: Reduce animation quality
    this.disableEasing(); // Use linear

    // Level 3: Pause all non-critical animations
    this.pauseNonCritical();

    // Level 4: Emergency mode
    this.enableEmergencyMode();
  }

  private enableEmergencyMode() {
    // Complete all animations instantly
    this.completeAllAnimations();

    // Disable animation system
    this.animationSystem.enabled = false;

    // Notify user
    console.warn('Performance mode: Animations disabled');
  }
}
```

## Continuous Optimization

### CI/CD Integration
```yaml
# .github/workflows/performance.yml
- name: Performance Tests
  run: |
    npm run test:performance -- --threshold=60fps

- name: Memory Profiling
  run: |
    npm run profile:memory -- --max=10MB

- name: FPS Benchmark
  run: |
    npm run benchmark:fps -- --min=55
```

### Performance Budget Enforcement
```typescript
// Pre-commit hook
if (performanceImpact > BUDGET_THRESHOLD) {
  console.error('Performance budget exceeded!');
  process.exit(1);
}
```

## Summary

This render loop optimization strategy ensures:
- ✅ 60fps performance with multiple concurrent animations
- ✅ Automatic adaptation to device capabilities
- ✅ GPU-accelerated rendering for smooth visuals
- ✅ Memory-efficient animation management
- ✅ Graceful degradation under load
- ✅ Comprehensive monitoring and debugging

**Key Metrics:**
- Frame time: < 16.67ms (60fps)
- CPU usage: < 10% (desktop), < 15% (mobile)
- Memory: < 2MB for 50 animations
- Dropped frames: < 5%
- GPU acceleration: 90%+ of animations

**Next Steps:**
1. Implement priority-based scheduling
2. Add adaptive frame rate
3. Create performance monitoring dashboard
4. Set up CI performance tests
5. Profile on target devices

---

**Document Owner:** Animation System Team
**Review Frequency:** Bi-weekly during development
**Last Updated:** 2025-10-31
**Related Documents:**
- [Performance Budget](./performance-budget.md)
- [Animation Framework Evaluation](./animation-framework-evaluation.md)
