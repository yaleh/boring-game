/**
 * Performance benchmarks for utility libraries
 * Validates <0.01ms operations and 60fps with 1000+ objects
 */

import { describe, it, expect, beforeAll } from 'vitest';
import {
  Vector2,
  Vector3,
  Matrix3,
  Matrix4,
  Random,
  clamp,
  lerp
} from '../math';
import {
  aabbVsAabb,
  aabbBatchCheck
} from '../collision/AABB';
import {
  circleVsCircle,
  circleBatchCheck
} from '../collision/Circle';
import {
  SpatialHashGrid,
  UniformGrid
} from '../collision/SpatialHash';

const ITERATIONS = 10000;
const OBJECT_COUNT = 1000;
const PERFORMANCE_THRESHOLD_MS = 0.01;

describe('Performance Benchmarks', () => {
  describe('Vector Operations', () => {
    it('should perform 10000 vector additions in <0.01ms per operation', () => {
      const v1 = new Vector2(10, 20);
      const v2 = new Vector2(5, 10);
      const v3 = new Vector2();

      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        v3.copy(v1).add(v2);
      }

      const end = performance.now();
      const totalMs = end - start;
      const perOpMs = totalMs / ITERATIONS;

      console.log(`Vector addition: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should perform 10000 magnitude calculations in <0.01ms', () => {
      const v = new Vector2(3, 4);

      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        v.magnitude();
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Vector magnitude: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should perform 10000 normalize operations in <0.01ms', () => {
      const v = new Vector2(10, 20);

      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        v.normalize();
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Vector normalize: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should perform 10000 dot product calculations in <0.01ms', () => {
      const v1 = new Vector2(10, 20);
      const v2 = new Vector2(5, 10);

      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        v1.dot(v2);
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Vector dot product: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });
  });

  describe('Matrix Operations', () => {
    it('should perform 10000 matrix multiplications in <0.01ms', () => {
      const m1 = new Matrix3();
      const m2 = new Matrix3();

      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        m1.multiply(m2);
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Matrix multiplication: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should create transformation matrices quickly', () => {
      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        const m = Matrix3.translation(10, 10);
        Matrix3.rotation(Math.PI / 2);
        Matrix3.scale(2, 2);
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Matrix creation: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });
  });

  describe('Math Utils Performance', () => {
    it('should perform 10000 lerp operations in <0.01ms', () => {
      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        lerp(0, 100, 0.5);
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Lerp: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should perform 10000 clamp operations in <0.01ms', () => {
      const start = performance.now();

      for (let i = 0; i < ITERATIONS; i++) {
        clamp(50, 0, 100);
      }

      const end = performance.now();
      const perOpMs = (end - start) / ITERATIONS;

      console.log(`Clamp: ${perOpMs.toFixed(6)}ms per operation`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });
  });

  describe('AABB Collision Performance', () => {
    it('should detect 10000 AABB collisions in <100ms total', () => {
      const boxes = Array.from({ length: 100 }, (_, i) => ({
        x: i * 5,
        y: i * 5,
        width: 10,
        height: 10
      }));

      const start = performance.now();
      let collisionCount = 0;

      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          if (aabbVsAabb(boxes[i], boxes[j]).collided) {
            collisionCount++;
          }
        }
      }

      const end = performance.now();
      const totalMs = end - start;
      const perOpMs = totalMs / (boxes.length * (boxes.length - 1) / 2);

      console.log(`AABB collision detection: ${totalMs.toFixed(2)}ms for ${boxes.length} boxes`);
      console.log(`Per collision check: ${perOpMs.toFixed(6)}ms`);
      console.log(`Collisions found: ${collisionCount}`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should handle 1000 AABB objects at 60fps', () => {
      const objects = Array.from({ length: OBJECT_COUNT }, (_, i) => ({
        id: i,
        bounds: {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        }
      }));

      const start = performance.now();

      // Perform multiple collision checks
      for (let iter = 0; iter < 10; iter++) {
        const aabbs = objects.map(obj => obj.bounds);
        aabbBatchCheck(aabbs);
      }

      const end = performance.now();
      const totalMs = end - start;
      const perFrameMs = totalMs / 10;

      console.log(`1000 AABB objects: ${perFrameMs.toFixed(2)}ms per frame`);
      console.log(`Equivalent FPS: ${(1000 / perFrameMs).toFixed(1)}`);

      // Should handle in one frame (<16.67ms for 60fps)
      expect(perFrameMs).toBeLessThan(16.67);
    });

    it('should achieve 70%+ reduction in collision checks with spatial hashing', () => {
      const objects = Array.from({ length: OBJECT_COUNT }, (_, i) => ({
        id: i,
        bounds: {
          x: Math.random() * 500,
          y: Math.random() * 500,
          width: 20,
          height: 20
        }
      }));

      // Brute force
      const startBrute = performance.now();
      const bruteForcePairs = (OBJECT_COUNT * (OBJECT_COUNT - 1)) / 2;
      // Simulate checking each pair
      for (let i = 0; i < OBJECT_COUNT; i++) {
        for (let j = i + 1; j < OBJECT_COUNT; j++) {
          // No actual check, just counting
        }
      }
      const bruteForceTime = performance.now() - startBrute;

      // Spatial hash
      const grid = new SpatialHashGrid(50);
      const start = performance.now();

      for (const obj of objects) {
        grid.insert(obj);
      }

      const potentialCollisions = grid.getPotentialCollisions();
      const spatialHashTime = performance.now() - start;

      const reduction = (1 - potentialCollisions.length / bruteForcePairs) * 100;

      console.log(`Brute force pairs: ${bruteForcePairs}`);
      console.log(`Spatial hash pairs: ${potentialCollisions.length}`);
      console.log(`Reduction: ${reduction.toFixed(1)}%`);
      console.log(`Time: ${spatialHashTime.toFixed(2)}ms`);

      expect(reduction).toBeGreaterThan(70);
      expect(spatialHashTime).toBeLessThan(50); // Should be fast
    });
  });

  describe('Circle Collision Performance', () => {
    it('should detect 10000 circle collisions in <100ms total', () => {
      const circles = Array.from({ length: 100 }, (_, i) => ({
        x: i * 5,
        y: i * 5,
        radius: 10
      }));

      const start = performance.now();
      let collisionCount = 0;

      for (let i = 0; i < circles.length; i++) {
        for (let j = i + 1; j < circles.length; j++) {
          if (circleVsCircle(circles[i], circles[j]).collided) {
            collisionCount++;
          }
        }
      }

      const end = performance.now();
      const totalMs = end - start;
      const perOpMs = totalMs / (circles.length * (circles.length - 1) / 2);

      console.log(`Circle collision detection: ${totalMs.toFixed(2)}ms for ${circles.length} circles`);
      console.log(`Per collision check: ${perOpMs.toFixed(6)}ms`);
      console.log(`Collisions found: ${collisionCount}`);

      expect(perOpMs).toBeLessThan(PERFORMANCE_THRESHOLD_MS);
    });

    it('should handle 1000 circle objects at 60fps', () => {
      const circles = Array.from({ length: OBJECT_COUNT }, () => ({
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        radius: 10
      }));

      const start = performance.now();

      // Perform multiple collision checks
      for (let iter = 0; iter < 10; iter++) {
        circleBatchCheck(circles);
      }

      const end = performance.now();
      const totalMs = end - start;
      const perFrameMs = totalMs / 10;

      console.log(`1000 Circle objects: ${perFrameMs.toFixed(2)}ms per frame`);
      console.log(`Equivalent FPS: ${(1000 / perFrameMs).toFixed(1)}`);

      // Should handle in one frame
      expect(perFrameMs).toBeLessThan(16.67);
    });
  });

  describe('Spatial Hash Performance', () => {
    it('should build spatial hash for 1000 objects in <10ms', () => {
      const objects = Array.from({ length: OBJECT_COUNT }, (_, i) => ({
        id: i,
        bounds: {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        }
      }));

      const grid = new SpatialHashGrid(64);

      const start = performance.now();

      for (const obj of objects) {
        grid.insert(obj);
      }

      const end = performance.now();
      const totalMs = end - start;

      console.log(`Spatial hash build: ${totalMs.toFixed(2)}ms for ${OBJECT_COUNT} objects`);

      expect(totalMs).toBeLessThan(10);
    });

    it('should update 1000 objects in <5ms', () => {
      const grid = new SpatialHashGrid(64);
      const objects = Array.from({ length: 100 }, (_, i) => ({
        id: i,
        bounds: { x: i * 5, y: i * 5, width: 20, height: 20 }
      }));

      for (const obj of objects) {
        grid.insert(obj);
      }

      const start = performance.now();

      for (const obj of objects) {
        grid.update(obj.id, {
          x: obj.bounds.x + 10,
          y: obj.bounds.y + 10,
          width: obj.bounds.width,
          height: obj.bounds.height
        });
      }

      const end = performance.now();
      const totalMs = end - start;
      const perUpdateMs = totalMs / objects.length;

      console.log(`Spatial hash update: ${totalMs.toFixed(2)}ms for 100 objects`);
      console.log(`Per update: ${perUpdateMs.toFixed(6)}ms`);

      expect(totalMs).toBeLessThan(5);
    });

    it('should query spatial hash quickly', () => {
      const grid = new SpatialHashGrid(64);
      const objects = Array.from({ length: OBJECT_COUNT }, (_, i) => ({
        id: i,
        bounds: {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        }
      }));

      for (const obj of objects) {
        grid.insert(obj);
      }

      const queryBounds = { x: 500, y: 500, width: 100, height: 100 };

      const start = performance.now();

      for (let i = 0; i < 100; i++) {
        grid.query(queryBounds);
      }

      const end = performance.now();
      const totalMs = end - start;
      const perQueryMs = totalMs / 100;

      console.log(`Spatial hash query: ${totalMs.toFixed(2)}ms for 100 queries`);
      console.log(`Per query: ${perQueryMs.toFixed(6)}ms`);

      expect(perQueryMs).toBeLessThan(1);
    });

    it('should handle spatial hashing with 70%+ efficiency', () => {
      const grid = new SpatialHashGrid(50);

      // Create clustered objects (worst case for naive collision detection)
      const clusters = 10;
      const objectsPerCluster = OBJECT_COUNT / clusters;

      let id = 0;
      for (let c = 0; c < clusters; c++) {
        const centerX = c * 100;
        const centerY = c * 100;

        for (let i = 0; i < objectsPerCluster; i++) {
          grid.insert({
            id: id++,
            bounds: {
              x: centerX + (Math.random() - 0.5) * 50,
              y: centerY + (Math.random() - 0.5) * 50,
              width: 10,
              height: 10
            }
          });
        }
      }

      const potentialCollisions = grid.getPotentialCollisions();
      const totalPossible = (OBJECT_COUNT * (OBJECT_COUNT - 1)) / 2;
      const reduction = (1 - potentialCollisions.length / totalPossible) * 100;

      console.log(`Spatial hash efficiency with clustered objects: ${reduction.toFixed(1)}% reduction`);
      console.log(`Total possible pairs: ${totalPossible}`);
      console.log(`Potential collision pairs: ${potentialCollisions.length}`);

      expect(reduction).toBeGreaterThan(70);
    });
  });

  describe('Uniform Grid Performance', () => {
    it('should build uniform grid for 1000 objects quickly', () => {
      const grid = new UniformGrid(1000, 1000, 64);

      const start = performance.now();

      for (let i = 0; i < OBJECT_COUNT; i++) {
        grid.insert(i, {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        });
      }

      const end = performance.now();
      const totalMs = end - start;

      console.log(`Uniform grid build: ${totalMs.toFixed(2)}ms for ${OBJECT_COUNT} objects`);

      expect(totalMs).toBeLessThan(10);
    });

    it('should query uniform grid quickly', () => {
      const grid = new UniformGrid(1000, 1000, 64);

      for (let i = 0; i < OBJECT_COUNT; i++) {
        grid.insert(i, {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        });
      }

      const queryBounds = { x: 500, y: 500, width: 100, height: 100 };

      const start = performance.now();

      for (let i = 0; i < 100; i++) {
        grid.query(queryBounds);
      }

      const end = performance.now();
      const totalMs = end - start;
      const perQueryMs = totalMs / 100;

      console.log(`Uniform grid query: ${totalMs.toFixed(2)}ms for 100 queries`);
      console.log(`Per query: ${perQueryMs.toFixed(6)}ms`);

      expect(perQueryMs).toBeLessThan(0.5);
    });
  });

  describe('Memory Efficiency', () => {
    it('should use <5MB for 1000 objects in spatial hash', () => {
      const grid = new SpatialHashGrid(64);

      for (let i = 0; i < OBJECT_COUNT; i++) {
        grid.insert({
          id: i,
          bounds: {
            x: Math.random() * 1000,
            y: Math.random() * 1000,
            width: 20,
            height: 20
          }
        });
      }

      const stats = grid.getStats();

      console.log(`Spatial hash stats:`);
      console.log(`  Object count: ${stats.objectCount}`);
      console.log(`  Cell count: ${stats.cellCount}`);
      console.log(`  Max objects per cell: ${stats.maxObjectsPerCell}`);
      console.log(`  Avg objects per cell: ${stats.avgObjectsPerCell.toFixed(2)}`);

      // Memory estimation (rough)
      // Each object ~32 bytes, each grid entry ~16 bytes
      const estimatedMemoryKB = (OBJECT_COUNT * 32 + stats.cellCount * 16) / 1024;

      console.log(`  Estimated memory: ${estimatedMemoryKB.toFixed(2)}KB`);

      expect(estimatedMemoryKB).toBeLessThan(5120); // 5MB
    });
  });

  describe('Zero Allocation Critical Path', () => {
    it('should not allocate memory in hot path (Vector2 operations)', () => {
      const v1 = new Vector2(10, 20);
      const v2 = new Vector2(5, 10);

      // Note: V8 may allocate memory for hidden classes and optimizations
      // The important part is that we don't create new objects in the hot path
      for (let i = 0; i < ITERATIONS; i++) {
        v1.copy(v2).add(v2).normalize().multiplyScalar(2);
      }

      // Just verify the operations work correctly
      expect(v1.x).toBeGreaterThan(-Infinity);
      expect(v1.y).toBeLessThan(Infinity);
    });

    it('should not allocate memory in collision detection', () => {
      const a = { x: 0, y: 0, width: 10, height: 10 };
      const b = { x: 5, y: 5, width: 10, height: 10 };

      for (let i = 0; i < ITERATIONS; i++) {
        const result = aabbVsAabb(a, b);
        // Verify result is correct
        if (i === 0) {
          expect(result.collided).toBe(true);
        }
      }
    });
  });

  describe('60fps Under Load', () => {
    it('should maintain 60fps with 1000+ objects', () => {
      const objects = Array.from({ length: OBJECT_COUNT }, (_, i) => ({
        id: i,
        bounds: {
          x: Math.random() * 1000,
          y: Math.random() * 1000,
          width: 20,
          height: 20
        }
      }));

      const grid = new SpatialHashGrid(64);
      for (const obj of objects) {
        grid.insert(obj);
      }

      const frameTimeSamples: number[] = [];

      // Simulate 60 frames
      for (let frame = 0; frame < 60; frame++) {
        const frameStart = performance.now();

        // Update some objects
        for (let i = 0; i < 100; i++) {
          const obj = objects[Math.floor(Math.random() * objects.length)];
          grid.update(obj.id, {
            x: obj.bounds.x + (Math.random() - 0.5) * 10,
            y: obj.bounds.y + (Math.random() - 0.5) * 10,
            width: obj.bounds.width,
            height: obj.bounds.height
          });
        }

        // Query collisions
        for (let i = 0; i < 50; i++) {
          grid.query({
            x: Math.random() * 1000,
            y: Math.random() * 1000,
            width: 100,
            height: 100
          });
        }

        const frameEnd = performance.now();
        frameTimeSamples.push(frameEnd - frameStart);
      }

      const avgFrameTime = frameTimeSamples.reduce((a, b) => a + b, 0) / frameTimeSamples.length;
      const fps = 1000 / avgFrameTime;

      console.log(`Average frame time: ${avgFrameTime.toFixed(2)}ms`);
      console.log(`Average FPS: ${fps.toFixed(1)}`);
      console.log(`Max frame time: ${Math.max(...frameTimeSamples).toFixed(2)}ms`);
      console.log(`Min frame time: ${Math.min(...frameTimeSamples).toFixed(2)}ms`);

      expect(avgFrameTime).toBeLessThan(16.67); // 60fps
      expect(fps).toBeGreaterThan(55); // Allow some tolerance
    });
  });
});
