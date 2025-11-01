/**
 * Axis-Aligned Bounding Box (AABB) collision detection
 * High-performance collision detection optimized for 60fps gaming
 */

import { Rectangle, RectangleLike } from '../geometry';

export interface AABBLike {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AABBCollisionResult {
  collided: boolean;
  overlap?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  penetration?: {
    x: number;
    y: number;
  };
  normal?: {
    x: number;
    y: number;
  };
}

/**
 * Check AABB vs AABB collision
 */
export function aabbVsAabb(
  a: AABBLike,
  b: AABBLike
): AABBCollisionResult {
  const aLeft = a.x;
  const aRight = a.x + a.width;
  const aTop = a.y;
  const aBottom = a.y + a.height;

  const bLeft = b.x;
  const bRight = b.x + b.width;
  const bTop = b.y;
  const bBottom = b.y + b.height;

  const collided =
    aLeft < bRight &&
    aRight > bLeft &&
    aTop < bBottom &&
    aBottom > bTop;

  if (!collided) {
    return { collided: false };
  }

  const overlapX =
    aRight > bLeft && aLeft < bRight
      ? Math.min(aRight - bLeft, bRight - aLeft)
      : 0;

  const overlapY =
    aBottom > bTop && aTop < bBottom
      ? Math.min(aBottom - bTop, bBottom - aTop)
      : 0;

  return {
    collided: true,
    overlap: {
      x: Math.max(aLeft, bLeft),
      y: Math.max(aTop, bTop),
      width: overlapX,
      height: overlapY
    },
    penetration: {
      x: overlapX,
      y: overlapY
    },
    normal: {
      x: overlapX < overlapY ? (a.x + a.width / 2 < b.x + b.width / 2 ? -1 : 1) : 0,
      y: overlapY < overlapX ? (a.y + a.height / 2 < b.y + b.height / 2 ? -1 : 1) : 0
    }
  };
}

/**
 * Check if AABB contains point
 */
export function aabbContainsPoint(a: AABBLike, x: number, y: number): boolean {
  return (
    x >= a.x &&
    x <= a.x + a.width &&
    y >= a.y &&
    y <= a.y + a.height
  );
}

/**
 * Check if AABB contains another AABB
 */
export function aabbContainsAabb(container: AABBLike, contained: AABBLike): boolean {
  return (
    contained.x >= container.x &&
    contained.x + contained.width <= container.x + container.width &&
    contained.y >= container.y &&
    contained.y + contained.height <= container.y + container.height
  );
}

/**
 * Get closest point on AABB to a point
 */
export function aabbClosestPoint(a: AABBLike, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(a.x, Math.min(x, a.x + a.width)),
    y: Math.max(a.y, Math.min(y, a.y + a.height))
  };
}

/**
 * Expand AABB by margin
 */
export function aabbExpand(a: AABBLike, margin: number): AABBLike {
  return {
    x: a.x - margin,
    y: a.y - margin,
    width: a.width + margin * 2,
    height: a.height + margin * 2
  };
}

/**
 * Get AABB from multiple objects
 */
export function aabbFromObjects(objects: AABBLike[]): AABBLike {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const obj of objects) {
    minX = Math.min(minX, obj.x);
    minY = Math.min(minY, obj.y);
    maxX = Math.max(maxX, obj.x + obj.width);
    maxY = Math.max(maxY, obj.y + obj.height);
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  };
}

/**
 * Check if ray intersects AABB (slab method)
 */
export function aabbRayIntersect(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  aabb: AABBLike
): boolean {
  let tmin = 0;
  let tmax = Infinity;

  // X-axis
  if (Math.abs(dirX) < 0.0001) {
    if (originX < aabb.x || originX > aabb.x + aabb.width) {
      return false;
    }
  } else {
    const tx1 = (aabb.x - originX) / dirX;
    const tx2 = (aabb.x + aabb.width - originX) / dirX;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  }

  // Y-axis
  if (Math.abs(dirY) < 0.0001) {
    if (originY < aabb.y || originY > aabb.y + aabb.height) {
      return false;
    }
  } else {
    const ty1 = (aabb.y - originY) / dirY;
    const ty2 = (aabb.y + aabb.height - originY) / dirY;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  }

  return tmax >= tmin;
}

/**
 * Get ray-AABB intersection point
 */
export function aabbRayHit(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  aabb: AABBLike
): { x: number; y: number; t: number } | null {
  let tmin = 0;
  let tmax = Infinity;
  let hitX = 0;
  let hitY = 0;

  // X-axis
  if (Math.abs(dirX) < 0.0001) {
    if (originX < aabb.x || originX > aabb.x + aabb.width) {
      return null;
    }
  } else {
    const tx1 = (aabb.x - originX) / dirX;
    const tx2 = (aabb.x + aabb.width - originX) / dirX;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));

    if (tx1 > tx2) {
      hitX = tx2;
    } else {
      hitX = tx1;
    }
  }

  // Y-axis
  if (Math.abs(dirY) < 0.0001) {
    if (originY < aabb.y || originY > aabb.y + aabb.height) {
      return null;
    }
  } else {
    const ty1 = (aabb.y - originY) / dirY;
    const ty2 = (aabb.y + aabb.height - originY) / dirY;
    const tyMin = Math.min(ty1, ty2);
    const tyMax = Math.max(ty1, ty2);

    if (tyMin > tmin) {
      tmin = tyMin;
      hitY = ty1 < ty2 ? ty1 : ty2;
    } else {
      hitY = ty1 < ty2 ? ty2 : ty1;
    }

    tmax = Math.min(tmax, tyMax);
  }

  if (tmax < tmin) {
    return null;
  }

  return {
    x: originX + dirX * tmin,
    y: originY + dirY * tmin,
    t: tmin
  };
}

/**
 * Batch AABB collision check
 */
export function aabbBatchCheck(objects: AABBLike[]): { a: number; b: number }[] {
  const collisions: { a: number; b: number }[] = [];

  for (let i = 0; i < objects.length; i++) {
    for (let j = i + 1; j < objects.length; j++) {
      if (aabbVsAabb(objects[i], objects[j]).collided) {
        collisions.push({ a: i, b: j });
      }
    }
  }

  return collisions;
}

/**
 * Check if two AABBs are adjacent
 */
export function aabbIsAdjacent(a: AABBLike, b: AABBLike, tolerance: number = 0): boolean {
  const aRight = a.x + a.width;
  const aBottom = a.y + a.height;
  const bLeft = b.x;
  const bTop = b.y;

  return (
    Math.abs(aRight - bLeft) <= tolerance ||
    Math.abs(aBottom - bTop) <= tolerance ||
    Math.abs(a.x - (b.x + b.width)) <= tolerance ||
    Math.abs(a.y - (b.y + b.height)) <= tolerance
  );
}
