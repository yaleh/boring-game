/**
 * Camera2D Tests
 * Test-first approach: Verifying camera transformations and controls
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter.js';
import { Camera2D } from '../core/Camera2D.js';
import { ViewportConfig, Rectangle } from '../types.js';

describe('Camera2D', () => {
  let eventEmitter: EventEmitter;
  let camera: Camera2D;

  beforeEach(() => {
    eventEmitter = new EventEmitter();
    camera = new Camera2D(eventEmitter);
  });

  describe('Initialization', () => {
    it('should initialize with default values', () => {
      expect(camera.position.x).toBe(0);
      expect(camera.position.y).toBe(0);
      expect(camera.zoom).toBe(1);
      expect(camera.viewportSize.x).toBe(1920);
      expect(camera.viewportSize.y).toBe(1080);
      expect(camera.isDirty).toBe(true);
    });

    it('should initialize with custom configuration', () => {
      const config: Partial<ViewportConfig> = {
        position: { x: 100, y: 200 },
        size: { x: 1920, y: 1080 },
        zoom: 2,
        minZoom: 0.5,
        maxZoom: 5
      };

      const customCamera = new Camera2D(eventEmitter, config);
      expect(customCamera.position.x).toBe(100);
      expect(customCamera.position.y).toBe(200);
      expect(customCamera.zoom).toBe(2);
    });
  });

  describe('Position Management', () => {
    it('should set position', () => {
      camera.setPosition(100, 200);
      expect(camera.position.x).toBe(100);
      expect(camera.position.y).toBe(200);
      expect(camera.isDirty).toBe(true);
    });

    it('should translate position', () => {
      camera.setPosition(100, 100);
      camera.translate(50, 50);
      expect(camera.position.x).toBe(150);
      expect(camera.position.y).toBe(150);
    });

    it('should clamp position to bounds', () => {
      const bounds: Rectangle = {
        x: 0,
        y: 0,
        width: 1000,
        height: 1000
      };
      camera.setBounds(bounds);
      camera.setViewportSize(100, 100);
      camera.setPosition(2000, 2000); // Should be clamped
      expect(camera.position.x).toBeLessThanOrEqual(1000);
      expect(camera.position.y).toBeLessThanOrEqual(1000);
    });

    it('should emit camera changed event', () => {
      const changeHandler = vi.fn();
      eventEmitter.on('render:camera:changed', changeHandler);

      camera.setPosition(100, 200);

      expect(changeHandler).toHaveBeenCalledWith({
        camera: expect.any(Camera2D)
      });
    });
  });

  describe('Zoom Management', () => {
    it('should set zoom level', () => {
      camera.setZoom(2);
      expect(camera.zoom).toBe(2);
      expect(camera.isDirty).toBe(true);
    });

    it('should clamp zoom to min/max', () => {
      const customCamera = new Camera2D(eventEmitter, {
        minZoom: 0.5,
        maxZoom: 3
      });

      customCamera.setZoom(10);
      expect(customCamera.zoom).toBe(3);

      customCamera.setZoom(0.1);
      expect(customCamera.zoom).toBe(0.5);
    });

    it('should zoom in', () => {
      camera.setZoom(1);
      camera.zoomIn(2);
      expect(camera.zoom).toBe(2);
    });

    it('should zoom out', () => {
      camera.setZoom(2);
      camera.zoomOut(2);
      expect(camera.zoom).toBe(1);
    });

    it('should zoom around anchor point', () => {
      const anchor = { x: 100, y: 100 };
      camera.setPosition(0, 0);
      camera.setZoom(1);

      const worldBefore = camera.screenToWorld(anchor);

      camera.setZoom(2, anchor);

      const worldAfter = camera.screenToWorld(anchor);
      expect(worldAfter.x).toBe(worldBefore.x);
      expect(worldAfter.y).toBe(worldBefore.y);
    });

    it('should emit camera changed event on zoom', () => {
      const changeHandler = vi.fn();
      eventEmitter.on('render:camera:changed', changeHandler);

      camera.setZoom(2);

      expect(changeHandler).toHaveBeenCalledWith({
        camera: expect.any(Camera2D)
      });
    });
  });

  describe('Viewport Management', () => {
    it('should set viewport size', () => {
      camera.setViewportSize(1920, 1080);
      expect(camera.viewportSize.x).toBe(1920);
      expect(camera.viewportSize.y).toBe(1080);
    });

    it('should set viewport offset', () => {
      camera.setViewportOffset(10, 20);
      expect(camera.viewportOffset.x).toBe(10);
      expect(camera.viewportOffset.y).toBe(20);
    });
  });

  describe('Coordinate Transformation', () => {
    beforeEach(() => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);
      camera.setPosition(0, 0);
    });

    it('should convert world to screen coordinates', () => {
      const worldPos = { x: 100, y: 100 };
      const screenPos = camera.worldToScreen(worldPos);
      expect(screenPos.x).toBe(100 + 100); // viewportSize.x / 2 = 100
      expect(screenPos.y).toBe(100 + 100);
    });

    it('should convert screen to world coordinates', () => {
      const screenPos = { x: 100, y: 100 };
      const worldPos = camera.screenToWorld(screenPos);
      expect(worldPos.x).toBe(0);
      expect(worldPos.y).toBe(0);
    });

    it('should apply zoom in transformations', () => {
      camera.setZoom(2);

      const worldPos = { x: 100, y: 100 };
      const screenPos = camera.worldToScreen(worldPos);

      // At 2x zoom, world position should be doubled
      expect(screenPos.x).toBe(200 + 100); // (100 - 0) * 2 + 100
      expect(screenPos.y).toBe(200 + 100);
    });

    it('should apply camera position in transformations', () => {
      camera.setPosition(50, 50);

      const worldPos = { x: 100, y: 100 };
      const screenPos = camera.worldToScreen(worldPos);

      expect(screenPos.x).toBe((100 - 50) + 100);
      expect(screenPos.y).toBe((100 - 50) + 100);
    });
  });

  describe('Visibility Checks', () => {
    beforeEach(() => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);
      camera.setPosition(0, 0);
    });

    it('should check if position is visible', () => {
      const visiblePos = { x: 0, y: 0 };
      const invisiblePos = { x: 1000, y: 1000 };

      expect(camera.isVisible(visiblePos)).toBe(true);
      expect(camera.isVisible(invisiblePos)).toBe(false);
    });

    it('should check if rectangle is visible', () => {
      const visibleRect: Rectangle = {
        x: -50,
        y: -50,
        width: 100,
        height: 100
      };

      const invisibleRect: Rectangle = {
        x: 1000,
        y: 1000,
        width: 100,
        height: 100
      };

      expect(camera.isRectVisible(visibleRect)).toBe(true);
      expect(camera.isRectVisible(invisibleRect)).toBe(false);
    });
  });

  describe('View Bounds', () => {
    it('should get view bounds', () => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);
      camera.setPosition(0, 0);

      const bounds = camera.getViewBounds();

      expect(bounds.x).toBe(-100); // -viewportSize.x / 2 / zoom
      expect(bounds.y).toBe(-100);
      expect(bounds.width).toBe(200);
      expect(bounds.height).toBe(200);
    });

    it('should update view bounds with zoom', () => {
      camera.setViewportSize(200, 200);
      camera.setZoom(2);
      camera.setPosition(0, 0);

      const bounds = camera.getViewBounds();

      // At 2x zoom, view is half the size
      expect(bounds.width).toBe(100);
      expect(bounds.height).toBe(100);
    });
  });

  describe('Bounds Management', () => {
    it('should set camera bounds', () => {
      const bounds: Rectangle = {
        x: 0,
        y: 0,
        width: 1000,
        height: 1000
      };

      camera.setBounds(bounds);
      expect(camera.getBounds()).toEqual(bounds);
    });

    it('should constrain position to bounds', () => {
      const bounds: Rectangle = {
        x: 0,
        y: 0,
        width: 1000,
        height: 1000
      };

      camera.setBounds(bounds);
      camera.setViewportSize(100, 100);
      camera.setZoom(1);

      // Camera view is 100x100, centered on bounds should clamp properly
      camera.setPosition(500, 500); // Center
      expect(camera.position.x).toBe(500);
      expect(camera.position.y).toBe(500);
    });
  });

  describe('Utility Methods', () => {
    it('should center camera on position', () => {
      camera.centerOn({ x: 100, y: 200 });
      expect(camera.position.x).toBe(100);
      expect(camera.position.y).toBe(200);
    });

    it('should fit camera to rectangle', () => {
      camera.setViewportSize(200, 200);
      camera.setZoom(1);

      const rect: Rectangle = {
        x: 0,
        y: 0,
        width: 100,
        height: 100
      };

      camera.fitToRect(rect, 10);

      // Zoom should adjust to fit 120x120 (with padding) into 200x200 viewport
      expect(camera.zoom).toBeGreaterThan(1);
    });

    it('should update view matrix', () => {
      camera.setPosition(100, 100);
      camera.setZoom(2);

      const matrix = camera.viewMatrix;

      // Verify matrix is populated
      expect(matrix.length).toBe(9);
      expect(matrix[0]).toBe(2); // zoom * cos(0)
      expect(matrix[6]).toBe(-100 * 2 + 960); // -position.x * zoom + viewport.x / 2
    });

    it('should reset isDirty flag after update', () => {
      camera.setPosition(100, 100);
      expect(camera.isDirty).toBe(true);

      camera.updateViewMatrix();
      expect(camera.isDirty).toBe(false);
    });
  });

  describe('Follow and Move', () => {
    it('should follow target with smoothing', () => {
      camera.setPosition(0, 0);
      camera.follow({ x: 100, y: 100 }, 0.5);

      // Follow uses translate with stiffness
      expect(camera.position.x).toBe(50);
      expect(camera.position.y).toBe(50);
    });
  });

  describe('Shake Effect', () => {
    it('should execute shake animation', async () => {
      const originalPosition = { x: camera.position.x, y: camera.position.y };

      camera.shake(10, 100);

      // Wait for shake to complete
      await new Promise(resolve => setTimeout(resolve, 150));

      // Position should return to original
      expect(camera.position.x).toBeCloseTo(originalPosition.x, 0);
      expect(camera.position.y).toBeCloseTo(originalPosition.y, 0);
    }, 1000);
  });
});
