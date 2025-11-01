# ADR-005: Animation Strategy - 60fps Performance

**Date:** 2025-10-31
**Status:** Accepted
**Decision Maker:** Senior Development Team

## Context

We need an animation system for our puzzle game that:
- Maintains 60fps (16.67ms per frame)
- Supports smooth tile movements
- Handles transitions and effects
- Respects user accessibility preferences
- Minimizes battery usage
- Avoids layout thrashing
- Works with Svelte reactivity

## Decision

We will use a **native animation approach with requestAnimationFrame** and **CSS transforms**:

```
┌─────────────────────────────────────┐
│      AnimationEngine               │
│   (Frame Management)               │
├─────────────────────────────────────┤
│  Animation Systems                 │
│  ├── Tween Engine                  │
│  ├── Easing Functions              │
│  ├── Animation Queue               │
│  └── Lifecycle Callbacks           │
├─────────────────────────────────────┤
│  Rendering Layer                   │
│  ├── requestAnimationFrame         │
│  ├── CSS Transforms (GPU)          │
│  ├── Will-change Optimization      │
│  └── Composition Layers            │
└─────────────────────────────────────┘
```

### Performance Budget
- **Frame Time:** 16.67ms (60fps)
- **CPU Budget:** < 8ms per frame
- **Memory:** < 5MB for animations
- **Battery:** Efficient on mobile devices

## Rationale

### Why Native + CSS Transforms?

1. **Performance** (Score: 5/5)
   - Hardware-accelerated transforms
   - Offloads to GPU
   - No layout thrashing
   - requestAnimationFrame sync

2. **Control** (Score: 5/5)
   - Full control over timing
   - Custom easing functions
   - Animation composition
   - Frame-perfect control

3. **Accessibility** (Score: 5/5)
   - Respects prefers-reduced-motion
   - Can disable animations
   - Honor system settings
   - No forced animations

4. **Battery Efficiency** (Score: 5/5)
   - GPU acceleration reduces CPU
   - Runs in compositor thread
   - Efficient on mobile
   - OS can optimize

5. **Framework Integration** (Score: 4/5)
   - Works with Svelte reactivity
   - Minimal framework overhead
   - DOM-based animations
   - Easy to debug

### Implementation Approach

#### 1. Animation Engine Core
```typescript
interface AnimationFrame {
  id: number;
  startTime: number;
  duration: number;
  easing: EasingFunction;
  from: number;
  to: number;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}

class AnimationEngine {
  private frames: Map<number, AnimationFrame> = new Map();
  private isRunning = false;
  private animationId: number | null = null;

  start(): void {
    if (!this.isRunning) {
      this.isRunning = true;
      this.tick();
    }
  }

  stop(): void {
    this.isRunning = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private tick = (): void => {
    if (!this.isRunning) return;

    const now = performance.now();

    // Update all active animations
    this.frames.forEach((frame, id) => {
      const elapsed = now - frame.startTime;
      const progress = Math.min(elapsed / frame.duration, 1);

      const easedValue = frame.easing(progress);
      const currentValue = frame.from + (frame.to - frame.from) * easedValue;

      frame.onUpdate(currentValue);

      if (progress >= 1) {
        frame.onComplete?.();
        this.frames.delete(id);
      }
    });

    if (this.frames.size > 0) {
      this.animationId = requestAnimationFrame(this.tick);
    } else {
      this.isRunning = false;
    }
  };

  add(frame: AnimationFrame): number {
    this.frames.set(frame.id, frame);
    this.start();
    return frame.id;
  }

  cancel(id: number): void {
    this.frames.delete(id);
  }
}
```

#### 2. Easing Functions
```typescript
export const Easing = {
  linear: (t: number) => t,
  easeInQuad: (t: number) => t * t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutQuad: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  bounce: (t: number) => {
    const n1 = 7.5625;
    const d1 = 2.75;
    if (t < 1 / d1) {
      return n1 * t * t;
    } else if (t < 2 / d1) {
      return n1 * (t -= 1.5 / d1) * t + 0.75;
    } else if (t < 2.5 / d1) {
      return n1 * (t -= 2.25 / d1) * t + 0.9375;
    } else {
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }
  }
} as const;
```

#### 3. Tile Animation Component
```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import type { Tile as TileType } from '@engine/types';

  export let tile: TileType;
  export let position: { row: number; col: number };
  export let animate = true;

  let element: HTMLElement;

  $: if (element && animate) {
    // Animate position change
    element.style.transform = `translate(${position.col * 64}px, ${position.row * 64}px)`;
    element.style.transition = 'transform 0.3s ease-in-out';
  }
</script>

<div
  bind:this={element}
  class="tile"
  data-value={tile.value}
  style="transform: translate({position.col * 64}px, {position.row * 64}px)"
>
  {tile.value}
</div>

<style>
  .tile {
    position: absolute;
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    font-weight: bold;
    border-radius: 8px;
    background: white;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    will-change: transform;
    backface-visibility: hidden;
    transform: translateZ(0);
  }
</style>
```

## Alternatives Considered

#### GSAP (Score: 4/5)
**Pros:**
- Excellent performance
- Rich features
- Easy API
- Timeline support

**Cons:**
- External dependency (15KB+)
- Larger bundle size
- May be overkill
- Less control than native

**Verdict:** Good library, but native approach is sufficient

#### CSS Animations (Score: 3/5)
**Pros:**
- Declarative
- Good performance
- Built into browser
- Easy for simple cases

**Cons:**
- Limited control
- Hard to coordinate
- No runtime control
- Limited dynamic behavior

**Verdict:** Good for simple transitions, not complex animations

#### Framer Motion (Score: 3/5)
**Pros:**
- React-specific
- Declarative API
- Good DX

**Cons:**
- React-only
- Not for Svelte
- Heavy dependency

**Verdict:** Not compatible with Svelte

#### Web Animations API (Score: 4/5)
**Pros:**
- Native API
- Good performance
- Timeline support

**Cons:**
- Not universally supported
- Verbose API
- Less control than rAF

**Verdict:** Modern alternative, but rAF gives more control

### Animation Types

#### 1. Transform Animations (GPU-accelerated)
```css
.tile-move {
  transform: translate3d(0, 0, 0);
  transition: transform 0.3s ease-out;
  will-change: transform;
}
```

#### 2. Opacity Animations (GPU-accelerated)
```css
.fade-in {
  opacity: 0;
  transition: opacity 0.2s ease-in;
}

.fade-in.visible {
  opacity: 1;
}
```

#### 3. Composite Animations
```typescript
function animateTileMove(
  element: HTMLElement,
  from: Position,
  to: Position,
  duration = 300
): Promise<void> {
  return new Promise((resolve) => {
    const startTime = performance.now();

    function frame(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const eased = Easing.easeOutQuad(progress);
      const x = from.col * 64 + (to.col - from.col) * 64 * eased;
      const y = from.row * 64 + (to.row - from.row) * 64 * eased;

      element.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(frame);
  });
}
```

## Accessibility Considerations

### Reduced Motion Support
```typescript
function respectsReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function animateWithA11y(
  animationFn: () => void,
  fallbackDuration = 0
): void {
  if (respectsReducedMotion()) {
    // Skip animation
    return;
  }
  animationFn();
}
```

```svelte
<script>
  import { onMount } from 'svelte';

  let shouldAnimate = true;

  onMount(() => {
    shouldAnimate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
</script>

{#if shouldAnimate}
  <div class="animated-element">Content</div>
{:else}
  <div class="static-element">Content</div>
{/if}
```

## Performance Optimization

### 1. GPU Acceleration
- Use `transform3d` instead of `transform`
- Set `will-change: transform` for animated elements
- Enable compositor optimizations

### 2. Reduce Layout Thrashing
- Batch DOM reads and writes
- Use `requestAnimationFrame` for updates
- Avoid reading layout properties during animation

### 3. Animation Queue
```typescript
class AnimationQueue {
  private queue: Array<() => Promise<void>> = [];
  private isRunning = false;

  async add(animation: () => Promise<void>): Promise<void> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          await animation();
          resolve();
        } catch (error) {
          reject(error);
        }
      });

      if (!this.isRunning) {
        this.processQueue();
      }
    });
  }

  private async processQueue(): Promise<void> {
    this.isRunning = true;

    while (this.queue.length > 0) {
      const animation = this.queue.shift();
      if (animation) {
        await animation();
      }
    }

    this.isRunning = false;
  }
}
```

## Testing Strategy

### Performance Tests
```typescript
describe('Animation Performance', () => {
  it('should maintain 60fps', async () => {
    const element = document.createElement('div');
    const fps = await measureFPS(() => {
      // Run animation
      animateElement(element);
    }, 1000);

    expect(fps).toBeGreaterThanOrEqual(55);
  });

  it('should complete animation in specified duration', async () => {
    const start = performance.now();
    await animateTile(element, { x: 100 }, 300);
    const duration = performance.now() - start;

    expect(duration).toBeGreaterThan(280);
    expect(duration).toBeLessThan(320);
  });
});
```

## Status

**Accepted** - Implementation complete in Stage 2.2

## Review Date

End of Phase 2

## References

- [Animation API Reference](../api/animation.md)
- [Performance Optimization Guide](../PERFORMANCE_OPTIMIZATION.md)
- [Accessibility Guide](../guides/accessibility.md#animations)

---

**Last Updated:** 2025-10-31
**Version:** 1.0
