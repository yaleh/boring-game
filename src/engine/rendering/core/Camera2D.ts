/**
 * Camera2D - 2D camera system with zoom, pan, and viewport management
 * Handles coordinate transformations and camera controls
 */

import { EventEmitter } from '../core/EventEmitter.js';
import {
  Camera2D as ICamera2D,
  Vector2,
  ViewportConfig,
  Rectangle,
  RENDER_CONSTANTS
} from '../types.js';

/**
 * Camera2D implementation
 */
export class Camera2D implements ICamera2D {
  public position: Vector2 = { x: 0, y: 0 };
  public zoom: number = RENDER_CONSTANTS.CAMERA.DEFAULT_ZOOM;
  public viewportSize: Vector2 = { x: 1920, y: 1080 };
  public viewportOffset: Vector2 = { x: 0, y: 0 };
  public isDirty: boolean = true;
  public viewMatrix: Float32Array = new Float32Array(9);

  private minZoom: number = RENDER_CONSTANTS.CAMERA.MIN_ZOOM;
  private maxZoom: number = RENDER_CONSTANTS.CAMERA.MAX_ZOOM;
  private eventEmitter: EventEmitter;
  private padding: number = 0;
  private bounds?: Rectangle;

  constructor(eventEmitter: EventEmitter, config?: Partial<ViewportConfig>) {
    this.eventEmitter = eventEmitter;

    if (config) {
      if (config.position) {
        this.position = { ...config.position };
      }
      if (config.size) {
        this.viewportSize = { ...config.size };
      }
      if (config.zoom !== undefined) {
        this.zoom = Math.max(config.minZoom ?? this.minZoom, Math.min(config.zoom, config.maxZoom ?? this.maxZoom));
      }
      if (config.minZoom !== undefined) {
        this.minZoom = config.minZoom;
      }
      if (config.maxZoom !== undefined) {
        this.maxZoom = config.maxZoom;
      }
      if (config.padding !== undefined) {
        this.padding = config.padding;
      }
    }

    this.updateViewMatrix();
  }

  /**
   * Set camera position
   */
  setPosition(x: number, y: number): void {
    const oldX = this.position.x;
    const oldY = this.position.y;

    this.position.x = x;
    this.position.y = y;

    // Clamp to bounds if set
    if (this.bounds) {
      const halfWidth = this.viewportSize.x / 2 / this.zoom;
      const halfHeight = this.viewportSize.y / 2 / this.zoom;

      this.position.x = Math.max(
        this.bounds.x + halfWidth,
        Math.min(this.position.x, this.bounds.x + this.bounds.width - halfWidth)
      );

      this.position.y = Math.max(
        this.bounds.y + halfHeight,
        Math.min(this.position.y, this.bounds.y + this.bounds.height - halfHeight)
      );
    }

    if (oldX !== this.position.x || oldY !== this.position.y) {
      this.isDirty = true;
      this.eventEmitter.emit('render:camera:changed', { camera: this });
    }
  }

  /**
   * Translate camera by offset
   */
  translate(dx: number, dy: number): void {
    this.setPosition(this.position.x + dx, this.position.y + dy);
  }

  /**
   * Set camera zoom level
   */
  setZoom(zoom: number, anchor?: Vector2): void {
    const oldZoom = this.zoom;
    const newZoom = Math.max(this.minZoom, Math.min(zoom, this.maxZoom));

    if (newZoom === oldZoom) {
      return;
    }

    // Zoom around anchor point if provided
    if (anchor) {
      const worldBefore = this.screenToWorld(anchor);
      this.zoom = newZoom;
      this.isDirty = true;
      const worldAfter = this.screenToWorld(anchor);
      const diff = {
        x: worldBefore.x - worldAfter.x,
        y: worldBefore.y - worldAfter.y
      };
      this.translate(diff.x, diff.y);
    } else {
      this.zoom = newZoom;
      this.isDirty = true;
      this.eventEmitter.emit('render:camera:changed', { camera: this });
    }

    this.updateViewMatrix();
  }

  /**
   * Zoom in by factor
   */
  zoomIn(factor: number = 1.1, anchor?: Vector2): void {
    this.setZoom(this.zoom * factor, anchor);
  }

  /**
   * Zoom out by factor
   */
  zoomOut(factor: number = 1.1, anchor?: Vector2): void {
    this.setZoom(this.zoom / factor, anchor);
  }

  /**
   * Set viewport size
   */
  setViewportSize(width: number, height: number): void {
    this.viewportSize.x = width;
    this.viewportSize.y = height;
    this.isDirty = true;
    this.eventEmitter.emit('render:camera:changed', { camera: this });
  }

  /**
   * Set viewport offset
   */
  setViewportOffset(x: number, y: number): void {
    this.viewportOffset.x = x;
    this.viewportOffset.y = y;
    this.isDirty = true;
    this.eventEmitter.emit('render:camera:changed', { camera: this });
  }

  /**
   * Set camera bounds
   */
  setBounds(bounds: Rectangle): void {
    this.bounds = { ...bounds };
    this.isDirty = true;
  }

  /**
   * Get camera bounds
   */
  getBounds(): Rectangle | undefined {
    return this.bounds ? { ...this.bounds } : undefined;
  }

  /**
   * Get world view rectangle
   */
  getViewBounds(): Rectangle {
    const halfWidth = this.viewportSize.x / 2 / this.zoom;
    const halfHeight = this.viewportSize.y / 2 / this.zoom;

    return {
      x: this.position.x - halfWidth,
      y: this.position.y - halfHeight,
      width: halfWidth * 2,
      height: halfHeight * 2
    };
  }

  /**
   * Convert world coordinates to screen coordinates
   */
  worldToScreen(worldPos: Vector2): Vector2 {
    return {
      x: (worldPos.x - this.position.x) * this.zoom + this.viewportSize.x / 2,
      y: (worldPos.y - this.position.y) * this.zoom + this.viewportSize.y / 2
    };
  }

  /**
   * Convert screen coordinates to world coordinates
   */
  screenToWorld(screenPos: Vector2): Vector2 {
    return {
      x: (screenPos.x - this.viewportSize.x / 2) / this.zoom + this.position.x,
      y: (screenPos.y - this.viewportSize.y / 2) / this.zoom + this.position.y
    };
  }

  /**
   * Check if a world position is visible
   */
  isVisible(worldPos: Vector2): boolean {
    const viewBounds = this.getViewBounds();
    return (
      worldPos.x >= viewBounds.x &&
      worldPos.x <= viewBounds.x + viewBounds.width &&
      worldPos.y >= viewBounds.y &&
      worldPos.y <= viewBounds.y + viewBounds.height
    );
  }

  /**
   * Check if a rectangle is visible
   */
  isRectVisible(rect: Rectangle): boolean {
    const viewBounds = this.getViewBounds();

    return !(
      rect.x + rect.width < viewBounds.x ||
      rect.x > viewBounds.x + viewBounds.width ||
      rect.y + rect.height < viewBounds.y ||
      rect.y > viewBounds.y + viewBounds.height
    );
  }

  /**
   * Center camera on position
   */
  centerOn(position: Vector2): void {
    this.setPosition(position.x, position.y);
  }

  /**
   * Fit camera to rectangle
   */
  fitToRect(rect: Rectangle, padding: number = 0): void {
    const paddingRect = {
      x: rect.x - padding,
      y: rect.y - padding,
      width: rect.width + padding * 2,
      height: rect.height + padding * 2
    };

    const scaleX = this.viewportSize.x / paddingRect.width;
    const scaleY = this.viewportSize.y / paddingRect.height;
    const scale = Math.min(scaleX, scaleY);

    this.setZoom(scale);
    this.setPosition(
      paddingRect.x + paddingRect.width / 2,
      paddingRect.y + paddingRect.height / 2
    );
  }

  /**
   * Shake camera
   */
  shake(intensity: number, duration: number): void {
    // Simple shake effect
    const startTime = performance.now();
    const originalPosition = { ...this.position };

    const shakeFrame = () => {
      const elapsed = performance.now() - startTime;

      if (elapsed >= duration) {
        this.setPosition(originalPosition.x, originalPosition.y);
        return;
      }

      const progress = elapsed / duration;
      const currentIntensity = intensity * (1 - progress);
      const offsetX = (Math.random() - 0.5) * 2 * currentIntensity;
      const offsetY = (Math.random() - 0.5) * 2 * currentIntensity;

      this.setPosition(originalPosition.x + offsetX, originalPosition.y + offsetY);

      requestAnimationFrame(shakeFrame);
    };

    requestAnimationFrame(shakeFrame);
  }

  /**
   * Smoothly move camera to target position
   */
  moveTo(target: Vector2, duration: number = 1000, easingFn?: (t: number) => number): void {
    const startTime = performance.now();
    const startPos = { ...this.position };
    const easing = easingFn || ((t: number) => t); // Linear easing

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easing(progress);

      const newX = startPos.x + (target.x - startPos.x) * eased;
      const newY = startPos.y + (target.y - startPos.y) * eased;

      this.setPosition(newX, newY);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }

  /**
   * Follow a target with smoothing
   */
  follow(target: Vector2, stiffness: number = 0.1): void {
    const dx = target.x - this.position.x;
    const dy = target.y - this.position.y;

    this.translate(dx * stiffness, dy * stiffness);
  }

  /**
   * Update view matrix
   */
  updateViewMatrix(): void {
    // 2D transformation matrix: [a, c, e, b, d, f, 0, 0, 1]
    // where: a = zoom * cos(rotation), b = zoom * sin(rotation)
    //        c = -zoom * sin(rotation), d = zoom * cos(rotation)
    //        e = -position.x * zoom + viewport.x
    //        f = -position.y * zoom + viewport.y

    const cos = 1; // No rotation in 2D camera
    const sin = 0;

    this.viewMatrix[0] = this.zoom * cos;
    this.viewMatrix[1] = this.zoom * sin;
    this.viewMatrix[2] = 0;

    this.viewMatrix[3] = -this.zoom * sin;
    this.viewMatrix[4] = this.zoom * cos;
    this.viewMatrix[5] = 0;

    this.viewMatrix[6] = -this.position.x * this.zoom + this.viewportSize.x / 2;
    this.viewMatrix[7] = -this.position.y * this.zoom + this.viewportSize.y / 2;
    this.viewMatrix[8] = 1;

    this.isDirty = false;
  }

  /**
   * Apply transformations to context (for debugging)
   */
  applyTransform(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(
      this.zoom,
      0,
      0,
      this.zoom,
      -this.position.x * this.zoom + this.viewportSize.x / 2,
      -this.position.y * this.zoom + this.viewportSize.y / 2
    );
  }

  /**
   * Reset transformations
   */
  resetTransform(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
