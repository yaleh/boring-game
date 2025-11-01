/**
 * Ray casting utilities for line-of-sight and intersection detection
 * Optimized for 60fps gaming
 */

import { Point, PointLike } from '../geometry';
import { Rectangle, RectangleLike } from '../geometry';
import { Circle, CircleLike } from '../geometry';
import { Line, LineLike } from '../geometry';

export interface RayCastResult {
  hit: boolean;
  distance?: number;
  point?: Point;
  normal?: {
    x: number;
    y: number;
  };
  t?: number;
}

/**
 * Ray vs line segment intersection
 */
export function rayVsLine(
  origin: PointLike,
  dir: { x: number; y: number },
  lineStart: PointLike,
  lineEnd: PointLike
): RayCastResult {
  const originX = origin.x;
  const originY = origin.y;
  const dirX = dir.x;
  const dirY = dir.y;

  const x1 = lineStart.x;
  const y1 = lineStart.y;
  const x2 = lineEnd.x;
  const y2 = lineEnd.y;

  const denom = dirX * (y2 - y1) - dirY * (x2 - x1);

  if (Math.abs(denom) < 0.0001) {
    return { hit: false };
  }

  const t = ((x1 - originX) * (y2 - y1) - (y1 - originY) * (x2 - x1)) / denom;
  const u = ((x1 - originX) * dirY - (y1 - originY) * dirX) / denom;

  if (t >= 0 && u >= 0 && u <= 1) {
    return {
      hit: true,
      t,
      point: new Point(x1 + u * (x2 - x1), y1 + u * (y2 - y1))
    };
  }

  return { hit: false };
}

/**
 * Ray vs circle intersection
 */
export function rayVsCircle(
  origin: PointLike,
  dir: { x: number; y: number },
  circle: CircleLike
): RayCastResult {
  const ocx = origin.x - circle.x;
  const ocy = origin.y - circle.y;

  const dirX = dir.x;
  const dirY = dir.y;

  const a = dirX * dirX + dirY * dirY;
  const b = 2 * (ocx * dirX + ocy * dirY);
  const c = ocx * ocx + ocy * ocy - circle.radius * circle.radius;

  const discriminant = b * b - 4 * a * c;

  if (discriminant < 0) {
    return { hit: false };
  }

  const t = (-b - Math.sqrt(discriminant)) / (2 * a);

  if (t < 0) {
    return { hit: false };
  }

  const hitX = origin.x + dirX * t;
  const hitY = origin.y + dirY * t;

  return {
    hit: true,
    t,
    distance: t,
    point: new Point(hitX, hitY)
  };
}

/**
 * Ray vs AABB (rectangle) intersection using slab method
 */
export function rayVsAABB(
  origin: PointLike,
  dir: { x: number; y: number },
  aabb: AABBLike
): RayCastResult {
  let tmin = 0;
  let tmax = Infinity;

  // X-axis slab
  if (Math.abs(dir.x) < 0.0001) {
    if (origin.x < aabb.x || origin.x > aabb.x + aabb.width) {
      return { hit: false };
    }
  } else {
    const tx1 = (aabb.x - origin.x) / dir.x;
    const tx2 = (aabb.x + aabb.width - origin.x) / dir.x;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  }

  // Y-axis slab
  if (Math.abs(dir.y) < 0.0001) {
    if (origin.y < aabb.y || origin.y > aabb.y + aabb.height) {
      return { hit: false };
    }
  } else {
    const ty1 = (aabb.y - origin.y) / dir.y;
    const ty2 = (aabb.y + aabb.height - origin.y) / dir.y;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  }

  if (tmax < tmin) {
    return { hit: false };
  }

  return {
    hit: true,
    t: tmin,
    distance: tmin,
    point: new Point(origin.x + dir.x * tmin, origin.y + dir.y * tmin)
  };
}

/**
 * Ray vs polygon intersection (find nearest)
 */
export function rayVsPolygon(
  origin: PointLike,
  dir: { x: number; y: number },
  polygon: PolygonLike
): RayCastResult {
  let minT = Infinity;
  let hitPoint: Point | null = null;

  for (let i = 0; i < polygon.points.length; i++) {
    const a = polygon.points[i];
    const b = polygon.points[(i + 1) % polygon.points.length];

    const result = rayVsLine(origin, dir, a, b);

    if (result.hit && result.t !== undefined && result.t < minT) {
      minT = result.t;
      hitPoint = result.point || null;
    }
  }

  if (hitPoint) {
    return {
      hit: true,
      t: minT,
      distance: minT,
      point: hitPoint
    };
  }

  return { hit: false };
}

/**
 * Cast ray and find first intersection with any object
 */
export function rayCastFirst(
  origin: PointLike,
  dir: { x: number; y: number },
  objects: (
    | { type: 'circle'; data: CircleLike }
    | { type: 'aabb'; data: AABBLike }
    | { type: 'polygon'; data: PolygonLike }
  )[]
): RayCastResult {
  let minT = Infinity;
  let result: RayCastResult = { hit: false };

  for (const obj of objects) {
    let objResult: RayCastResult;

    switch (obj.type) {
      case 'circle':
        objResult = rayVsCircle(origin, dir, obj.data);
        break;
      case 'aabb':
        objResult = rayVsAABB(origin, dir, obj.data);
        break;
      case 'polygon':
        objResult = rayVsPolygon(origin, dir, obj.data);
        break;
      default:
        objResult = { hit: false };
    }

    if (objResult.hit && objResult.t !== undefined && objResult.t < minT) {
      minT = objResult.t;
      result = objResult;
    }
  }

  return result;
}

/**
 * Cast ray and find all intersections
 */
export function rayCastAll(
  origin: PointLike,
  dir: { x: number; y: number },
  objects: (
    | { type: 'circle'; data: CircleLike }
    | { type: 'aabb'; data: AABBLike }
    | { type: 'polygon'; data: PolygonLike }
  )[]
): RayCastResult[] {
  const results: RayCastResult[] = [];

  for (const obj of objects) {
    let objResult: RayCastResult;

    switch (obj.type) {
      case 'circle':
        objResult = rayVsCircle(origin, dir, obj.data);
        break;
      case 'aabb':
        objResult = rayVsAABB(origin, dir, obj.data);
        break;
      case 'polygon':
        objResult = rayVsPolygon(origin, dir, obj.data);
        break;
      default:
        objResult = { hit: false };
    }

    if (objResult.hit) {
      results.push(objResult);
    }
  }

  return results.sort((a, b) => (a.t || 0) - (b.t || 0));
}

/**
 * Line of sight check (ray with no intersections)
 */
export function hasLineOfSight(
  origin: PointLike,
  target: PointLike,
  obstacles: (
    | { type: 'circle'; data: CircleLike }
    | { type: 'aabb'; data: AABBLike }
    | { type: 'polygon'; data: PolygonLike }
  )[]
): boolean {
  const dir = {
    x: target.x - origin.x,
    y: target.y - origin.y
  };

  const length = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
  const normalizedDir = {
    x: dir.x / length,
    y: dir.y / length
  };

  for (const obstacle of obstacles) {
    let objResult: RayCastResult;

    switch (obstacle.type) {
      case 'circle':
        objResult = rayVsCircle(origin, normalizedDir, obstacle.data);
        break;
      case 'aabb':
        objResult = rayVsAABB(origin, normalizedDir, obstacle.data);
        break;
      case 'polygon':
        objResult = rayVsPolygon(origin, normalizedDir, obstacle.data);
        break;
      default:
        objResult = { hit: false };
    }

    if (objResult.hit && objResult.t !== undefined && objResult.t < length) {
      return false;
    }
  }

  return true;
}
