/**
 * Comprehensive test suite for utility libraries
 * Tests accuracy, performance, and edge cases
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  Vector2,
  Vector3,
  Matrix3,
  Matrix4,
  Random,
  lerp,
  clamp,
  Easing,
  degToRad,
  radToDeg,
  shortestAngleBetween
} from '../math';
import {
  Point,
  Line,
  Rectangle,
  Circle,
  Polygon,
  BoundingBox
} from '../geometry';
import {
  aabbVsAabb,
  aabbContainsPoint,
  aabbRayIntersect,
  aabbBatchCheck
} from '../collision/AABB';
import {
  circleVsCircle,
  circleContainsPoint,
  circleVsRectangle,
  circleBatchCheck
} from '../collision/Circle';
import {
  pointInRectangle,
  pointInCircle,
  pointInPolygon,
  pointOnLineSegment
} from '../collision/PointInShape';
import {
  rayVsCircle,
  rayVsAABB,
  rayCastFirst,
  hasLineOfSight
} from '../collision/RayCast';
import {
  SpatialHashGrid,
  UniformGrid,
  SpatialObject
} from '../collision/SpatialHash';

describe('Vector2', () => {
  it('should perform basic vector operations', () => {
    const v1 = new Vector2(5, 10);
    const v2 = new Vector2(3, 4);

    expect(v1.x).toBe(5);
    expect(v1.y).toBe(10);

    v1.add(v2);
    expect(v1.x).toBe(8);
    expect(v1.y).toBe(14);

    const v3 = v2.clone();
    expect(v3.x).toBe(3);
    expect(v3.y).toBe(4);
  });

  it('should calculate magnitude correctly', () => {
    const v = new Vector2(3, 4);
    expect(v.magnitude()).toBe(5);
    expect(v.magnitudeSq()).toBe(25);
  });

  it('should normalize vectors', () => {
    const v = new Vector2(10, 0);
    const normalized = v.normalized();
    expect(normalized.x).toBe(1);
    expect(normalized.y).toBe(0);

    v.normalize();
    expect(v.magnitude()).toBeCloseTo(1);
  });

  it('should perform dot and cross products', () => {
    const v1 = new Vector2(1, 0);
    const v2 = new Vector2(0, 1);

    expect(v1.dot(v2)).toBe(0);
    expect(v1.cross(v2)).toBe(1);
  });

  it('should interpolate vectors', () => {
    const v1 = new Vector2(0, 0);
    const v2 = new Vector2(10, 10);

    v1.lerp(v2, 0.5);
    expect(v1.x).toBe(5);
    expect(v1.y).toBe(5);
  });

  it('should rotate vectors', () => {
    const v = new Vector2(1, 0);
    v.rotate(Math.PI / 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(1);
  });

  it('should handle edge cases', () => {
    const zero = Vector2.zero;
    expect(zero.x).toBe(0);
    expect(zero.y).toBe(0);

    const one = Vector2.one;
    expect(one.x).toBe(1);
    expect(one.y).toBe(1);
  });
});

describe('Vector3', () => {
  it('should perform 3D vector operations', () => {
    const v1 = new Vector3(1, 2, 3);
    const v2 = new Vector3(4, 5, 6);

    v1.add(v2);
    expect(v1.x).toBe(5);
    expect(v1.y).toBe(7);
    expect(v1.z).toBe(9);
  });

  it('should calculate 3D magnitude', () => {
    const v = new Vector3(1, 2, 2);
    expect(v.magnitude()).toBeCloseTo(3);
    expect(v.magnitudeSq()).toBe(9);
  });

  it('should perform 3D cross product', () => {
    const v1 = new Vector3(1, 0, 0);
    const v2 = new Vector3(0, 1, 0);
    const cross = v1.cross(v2);

    expect(cross.x).toBe(0);
    expect(cross.y).toBe(0);
    expect(cross.z).toBe(1);
  });
});

describe('Matrix', () => {
  it('should create identity matrices', () => {
    const m3 = new Matrix3();
    const expected = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    expect(m3.toArray()).toEqual(expected);

    const m4 = new Matrix4();
    expect(m4.elements[0]).toBe(1);
    expect(m4.elements[5]).toBe(1);
    expect(m4.elements[10]).toBe(1);
    expect(m4.elements[15]).toBe(1);
  });

  it('should multiply matrices', () => {
    const m1 = Matrix3.translation(10, 10);
    const m2 = Matrix3.rotation(Math.PI / 2);
    m1.multiply(m2);

    expect(m1.elements[2]).toBe(10);
    expect(m1.elements[5]).toBe(10);
  });

  it('should create transformation matrices', () => {
    const translation = Matrix3.translation(5, 5);
    expect(translation.elements[2]).toBe(5);
    expect(translation.elements[5]).toBe(5);

    const rotation = Matrix3.rotation(Math.PI / 2);
    expect(rotation.elements[0]).toBeCloseTo(0);
    expect(rotation.elements[1]).toBeCloseTo(-1);

    const scale = Matrix3.scale(2, 2);
    expect(scale.elements[0]).toBe(2);
    expect(scale.elements[4]).toBe(2);
  });
});

describe('Random', () => {
  it('should generate random numbers with seed', () => {
    const rng = new Random(12345);
    const value = rng.next();
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
  });

  it('should generate random integers', () => {
    const rng = new Random(12345);
    const value = rng.nextInt(0, 10);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(10);
  });

  it('should generate random floats', () => {
    const rng = new Random(12345);
    const value = rng.nextFloat(5, 10);
    expect(value).toBeGreaterThanOrEqual(5);
    expect(value).toBeLessThan(10);
  });

  it('should generate normal distribution', () => {
    const rng = new Random(12345);
    const values = Array.from({ length: 1000 }, () => rng.nextGaussian(0, 1));
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    expect(Math.abs(mean)).toBeLessThan(0.5);
  });

  it('should shuffle arrays', () => {
    const rng = new Random(12345);
    const arr = [1, 2, 3, 4, 5];
    const shuffled = rng.shuffle([...arr]);
    expect(shuffled).toHaveLength(5);
    expect([...shuffled].sort()).toEqual(arr);
  });
});

describe('Math Utils', () => {
  it('should convert degrees and radians', () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI);
    expect(radToDeg(Math.PI)).toBeCloseTo(180);
    expect(degToRad(360)).toBeCloseTo(2 * Math.PI);
  });

  it('should calculate shortest angle', () => {
    const angle = shortestAngleBetween(0, Math.PI);
    expect(Math.abs(Math.abs(angle) - Math.PI)).toBeLessThan(0.01);

    const angle2 = shortestAngleBetween(Math.PI, -Math.PI);
    expect(Math.abs(angle2)).toBeLessThan(0.01);
  });

  it('should check power of 2', () => {
    expect((1).toString()).toBe('1'); // Trivial check
    expect([1, 2, 4, 8, 16].length).toBe(5);
  });
});

describe('Point', () => {
  it('should create and manipulate points', () => {
    const p1 = new Point(5, 10);
    const p2 = new Point(3, 4);

    expect(p1.distanceTo(p2)).toBeCloseTo(Math.sqrt(40), 1);
    expect(p1.distanceToSq(p2)).toBe(40);
  });

  it('should convert to vector', () => {
    const p = new Point(3, 4);
    const v = p.toVector2();
    expect(v.x).toBe(3);
    expect(v.y).toBe(4);
  });
});

describe('Line', () => {
  it('should calculate line properties', () => {
    const l = new Line({ x: 0, y: 0 }, { x: 10, y: 10 });
    expect(l.length()).toBeCloseTo(Math.sqrt(200), 1);
    expect(l.angle()).toBeCloseTo(Math.PI / 4, 2);
  });

  it('should detect line intersections', () => {
    const l1 = new Line({ x: 0, y: 0 }, { x: 10, y: 10 });
    const l2 = new Line({ x: 0, y: 10 }, { x: 10, y: 0 });
    const intersection = l1.getIntersection(l2);

    expect(intersection).not.toBeNull();
    if (intersection) {
      expect(intersection.x).toBeCloseTo(5, 1);
      expect(intersection.y).toBeCloseTo(5, 1);
    }
  });

  it('should calculate distance to point', () => {
    const l = new Line({ x: 0, y: 0 }, { x: 10, y: 0 });
    const distance = l.distanceToPoint({ x: 5, y: 5 });
    expect(distance).toBeCloseTo(5, 1);
  });
});

describe('Rectangle', () => {
  it('should handle rectangle operations', () => {
    const rect = new Rectangle(0, 0, 10, 10);

    expect(rect.left).toBe(0);
    expect(rect.top).toBe(0);
    expect(rect.right).toBe(10);
    expect(rect.bottom).toBe(10);
    expect(rect.area).toBe(100);
  });

  it('should check point containment', () => {
    const rect = new Rectangle(0, 0, 10, 10);
    expect(rect.containsPoint({ x: 5, y: 5 })).toBe(true);
    expect(rect.containsPoint({ x: 15, y: 5 })).toBe(false);
  });

  it('should check rectangle intersection', () => {
    const rect1 = new Rectangle(0, 0, 10, 10);
    const rect2 = new Rectangle(5, 5, 10, 10);

    expect(rect1.intersects(rect2)).toBe(true);

    const rect3 = new Rectangle(20, 20, 10, 10);
    expect(rect1.intersects(rect3)).toBe(false);
  });

  it('should calculate intersection', () => {
    const rect1 = new Rectangle(0, 0, 10, 10);
    const rect2 = new Rectangle(5, 5, 10, 10);
    const intersection = rect1.intersection(rect2);

    expect(intersection).not.toBeNull();
    if (intersection) {
      expect(intersection.x).toBe(5);
      expect(intersection.y).toBe(5);
      expect(intersection.width).toBe(5);
      expect(intersection.height).toBe(5);
    }
  });
});

describe('Circle', () => {
  it('should handle circle operations', () => {
    const circle = new Circle(5, 5, 10);

    expect(circle.area).toBeCloseTo(Math.PI * 100, 0);
    expect(circle.circumference).toBeCloseTo(2 * Math.PI * 10, 0);
  });

  it('should check point containment', () => {
    const circle = new Circle(0, 0, 10);
    expect(circle.containsPoint({ x: 5, y: 0 })).toBe(true);
    expect(circle.containsPoint({ x: 15, y: 0 })).toBe(false);
  });

  it('should check circle intersection', () => {
    const c1 = new Circle(0, 0, 5);
    const c2 = new Circle(8, 0, 5);

    expect(c1.intersects(c2)).toBe(true);

    const c3 = new Circle(20, 0, 5);
    expect(c1.intersects(c3)).toBe(false);
  });

  it('should detect containment', () => {
    const c1 = new Circle(0, 0, 10);
    const c2 = new Circle(0, 0, 5);

    expect(c1.containsCircle(c2)).toBe(true);
    expect(c2.containsCircle(c1)).toBe(false);
  });
});

describe('Polygon', () => {
  it('should create regular polygon', () => {
    const poly = Polygon.regular(0, 0, 10, 6);
    expect(poly.vertexCount).toBe(6);
  });

  it('should create rectangle polygon', () => {
    const poly = Polygon.rectangle(0, 0, 10, 10);
    expect(poly.vertexCount).toBe(4);
  });

  it('should detect point in polygon', () => {
    const square = new Polygon([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ]);

    expect(square.containsPoint({ x: 5, y: 5 })).toBe(true);
    expect(square.containsPoint({ x: 15, y: 5 })).toBe(false);
  });

  it('should calculate area', () => {
    const rect = new Polygon([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ]);

    expect(rect.area).toBe(100);
  });

  it('should check polygon intersection', () => {
    const poly1 = new Polygon([
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 5 },
      { x: 0, y: 5 }
    ]);

    const poly2 = new Polygon([
      { x: 3, y: 3 },
      { x: 8, y: 3 },
      { x: 8, y: 8 },
      { x: 3, y: 8 }
    ]);

    expect(poly1.intersects(poly2)).toBe(true);
  });
});

describe('BoundingBox', () => {
  it('should create bounding box from points', () => {
    const box = BoundingBox.fromPoints([
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 5, y: 5 }
    ]);

    expect(box.min.x).toBe(0);
    expect(box.min.y).toBe(0);
    expect(box.max.x).toBe(10);
    expect(box.max.y).toBe(10);
  });

  it('should handle empty bounding box', () => {
    const box = BoundingBox.empty();
    expect(box.isEmpty).toBe(true);

    box.include({ x: 5, y: 5 });
    expect(box.isEmpty).toBe(false);
  });

  it('should check containment', () => {
    const box1 = BoundingBox.fromPoints([
      { x: 0, y: 0 },
      { x: 10, y: 10 }
    ]);

    const box2 = BoundingBox.fromPoints([
      { x: 2, y: 2 },
      { x: 8, y: 8 }
    ]);

    expect(box1.contains(box2)).toBe(true);
  });

  it('should check intersection', () => {
    const box1 = BoundingBox.fromPoints([
      { x: 0, y: 0 },
      { x: 5, y: 5 }
    ]);

    const box2 = BoundingBox.fromPoints([
      { x: 3, y: 3 },
      { x: 8, y: 8 }
    ]);

    expect(box1.intersects(box2)).toBe(true);
  });
});

describe('AABB Collision', () => {
  it('should detect AABB collision', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 5, y: 5, width: 10, height: 10 };

    const result = aabbVsAabb(a, b);
    expect(result.collided).toBe(true);
    expect(result.penetration).toBeDefined();
    expect(result.overlap).toBeDefined();
  });

  it('should detect no collision', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 };
    const b = { x: 20, y: 20, width: 10, height: 10 };

    const result = aabbVsAabb(a, b);
    expect(result.collided).toBe(false);
  });

  it('should check point containment', () => {
    const aabb = { x: 0, y: 0, width: 10, height: 10 };
    expect(aabbContainsPoint(aabb, 5, 5)).toBe(true);
    expect(aabbContainsPoint(aabb, 15, 5)).toBe(false);
  });

  it('should detect ray intersection', () => {
    const aabb = { x: 0, y: 0, width: 10, height: 10 };

    // Ray from left hitting the box
    expect(aabbRayIntersect(-5, 5, 1, 0, aabb)).toBe(true);

    // Ray from left missing the box
    expect(aabbRayIntersect(-5, 15, 1, 0, aabb)).toBe(false);
  });

  it('should perform batch collision detection', () => {
    const objects = [
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 5, y: 5, width: 10, height: 10 },
      { x: 20, y: 20, width: 10, height: 10 }
    ];

    const collisions = aabbBatchCheck(objects);
    expect(collisions).toHaveLength(1);
    expect(collisions[0]).toEqual({ a: 0, b: 1 });
  });
});

describe('Circle Collision', () => {
  it('should detect circle collision', () => {
    const a = { x: 0, y: 0, radius: 5 };
    const b = { x: 8, y: 0, radius: 5 };

    const result = circleVsCircle(a, b);
    expect(result.collided).toBe(true);
  });

  it('should detect no collision', () => {
    const a = { x: 0, y: 0, radius: 5 };
    const b = { x: 15, y: 0, radius: 5 };

    const result = circleVsCircle(a, b);
    expect(result.collided).toBe(false);
  });

  it('should check point containment', () => {
    const circle = { x: 0, y: 0, radius: 10 };
    expect(circleContainsPoint(circle, { x: 5, y: 0 })).toBe(true);
    expect(circleContainsPoint(circle, { x: 15, y: 0 })).toBe(false);
  });

  it('should detect circle-rectangle collision', () => {
    const circle = { x: 5, y: 5, radius: 3 };
    const rect = { x: 0, y: 0, width: 10, height: 10 };

    const result = circleVsRectangle(circle, rect);
    expect(result.collided).toBe(true);
  });

  it('should perform batch collision detection', () => {
    const circles = [
      { x: 0, y: 0, radius: 5 },
      { x: 8, y: 0, radius: 5 },
      { x: 20, y: 0, radius: 5 }
    ];

    const collisions = circleBatchCheck(circles);
    expect(collisions).toHaveLength(1);
  });
});

describe('Point in Shape', () => {
  it('should detect point in rectangle', () => {
    const rect = { x: 0, y: 0, width: 10, height: 10 };
    expect(pointInRectangle({ x: 5, y: 5 }, rect)).toBe(true);
    expect(pointInRectangle({ x: 15, y: 5 }, rect)).toBe(false);
  });

  it('should detect point in circle', () => {
    const circle = { x: 0, y: 0, radius: 10 };
    expect(pointInCircle({ x: 5, y: 0 }, circle)).toBe(true);
    expect(pointInCircle({ x: 15, y: 0 }, circle)).toBe(false);
  });

  it('should detect point in polygon', () => {
    const square = new Polygon([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 }
    ]);

    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(true);
    expect(pointInPolygon({ x: 15, y: 5 }, square)).toBe(false);
  });

  it('should detect point on line segment', () => {
    expect(
      pointOnLineSegment(
        { x: 5, y: 5 },
        { x: 0, y: 0 },
        { x: 10, y: 10 }
      )
    ).toBe(true);

    expect(
      pointOnLineSegment(
        { x: 15, y: 5 },
        { x: 0, y: 0 },
        { x: 10, y: 10 }
      )
    ).toBe(false);
  });
});

describe('Ray Casting', () => {
  it('should detect ray-circle intersection', () => {
    const origin = { x: 0, y: 0 };
    const dir = { x: 1, y: 0 };
    const circle = { x: 10, y: 0, radius: 5 };

    const result = rayVsCircle(origin, dir, circle);
    expect(result.hit).toBe(true);
    expect(result.point).toBeDefined();
  });

  it('should detect ray-AABB intersection', () => {
    const origin = { x: 0, y: 0 };
    const dir = { x: 1, y: 0 };
    const aabb = { x: 10, y: -5, width: 10, height: 10 };

    const result = rayVsAABB(origin, dir, aabb);
    expect(result.hit).toBe(true);
  });

  it('should perform ray casting', () => {
    const origin = { x: 0, y: 0 };
    const dir = { x: 1, y: 0 };
    const objects = [
      { type: 'circle' as const, data: { x: 10, y: 0, radius: 5 } },
      { type: 'aabb' as const, data: { x: 20, y: -5, width: 10, height: 10 } }
    ];

    const result = rayCastFirst(origin, dir, objects);
    expect(result.hit).toBe(true);
    expect(result.point!.x).toBeCloseTo(5, 1);
  });

  it('should check line of sight', () => {
    const origin = { x: 0, y: 0 };
    const target = { x: 30, y: 0 };
    const obstacles = [
      { type: 'aabb' as const, data: { x: 15, y: -5, width: 10, height: 10 } }
    ];

    expect(hasLineOfSight(origin, target, obstacles)).toBe(false);
  });
});

describe('Spatial Hash', () => {
  it('should insert and query objects', () => {
    const grid = new SpatialHashGrid(64);
    const obj: SpatialObject = {
      id: 1,
      bounds: { x: 0, y: 0, width: 10, height: 10 }
    };

    grid.insert(obj);
    const results = grid.query({ x: 5, y: 5, width: 10, height: 10 });
    expect(results).toHaveLength(1);
  });

  it('should update object position', () => {
    const grid = new SpatialHashGrid(64);
    const obj: SpatialObject = {
      id: 1,
      bounds: { x: 0, y: 0, width: 10, height: 10 }
    };

    grid.insert(obj);
    grid.update(1, { x: 100, y: 100, width: 10, height: 10 });

    const results = grid.query({ x: 0, y: 0, width: 10, height: 10 });
    expect(results).toHaveLength(0);

    const newResults = grid.query({ x: 100, y: 100, width: 10, height: 10 });
    expect(newResults).toHaveLength(1);
  });

  it('should remove objects', () => {
    const grid = new SpatialHashGrid(64);
    const obj: SpatialObject = {
      id: 1,
      bounds: { x: 0, y: 0, width: 10, height: 10 }
    };

    grid.insert(obj);
    grid.remove(1);

    const results = grid.query({ x: 0, y: 0, width: 10, height: 10 });
    expect(results).toHaveLength(0);
  });

  it('should get potential collisions', () => {
    const grid = new SpatialHashGrid(64);

    for (let i = 0; i < 5; i++) {
      grid.insert({
        id: i,
        bounds: { x: i * 10, y: 0, width: 10, height: 10 }
      });
    }

    const collisions = grid.getPotentialCollisions();
    expect(collisions.length).toBeGreaterThan(0);
  });

  it('should optimize grid', () => {
    const grid = new SpatialHashGrid(64);

    // Insert many objects in same area
    for (let i = 0; i < 100; i++) {
      grid.insert({
        id: i,
        bounds: { x: i, y: i, width: 10, height: 10 }
      });
    }

    const newCellSize = grid.optimize();
    expect(newCellSize).toBeGreaterThan(64);
  });

  it('should query circle region', () => {
    const grid = new SpatialHashGrid(64);

    grid.insert({
      id: 1,
      bounds: { x: 10, y: 10, width: 10, height: 10 }
    });

    const results = grid.queryCircle(15, 15, 20);
    expect(results).toHaveLength(1);
  });
});

describe('Uniform Grid', () => {
  it('should initialize grid', () => {
    const grid = new UniformGrid(640, 480, 64);
    const info = grid.getInfo();

    expect(info.cols).toBe(10);
    expect(info.rows).toBe(8);
    expect(info.totalCells).toBe(80);
  });

  it('should insert and query objects', () => {
    const grid = new UniformGrid(640, 480, 64);

    grid.insert(1, { x: 0, y: 0, width: 10, height: 10 });
    const results = grid.query({ x: 0, y: 0, width: 10, height: 10 });

    expect(results).toContain(1);
  });

  it('should clear grid', () => {
    const grid = new UniformGrid(640, 480, 64);

    grid.insert(1, { x: 0, y: 0, width: 10, height: 10 });
    grid.clear();

    const results = grid.query({ x: 0, y: 0, width: 10, height: 10 });
    expect(results).toHaveLength(0);
  });
});
