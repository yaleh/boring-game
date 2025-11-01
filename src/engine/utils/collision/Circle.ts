/**
 * Circle collision detection
 * High-performance circle vs circle and circle vs other shapes
 */

import { Circle, CircleLike } from '../geometry';
import { Point, PointLike } from '../geometry';
import { Rectangle, RectangleLike } from '../geometry';

export interface CircleCollisionResult {
  collided: boolean;
  distance?: number;
  normal?: {
    x: number;
    y: number;
  };
  penetration?: number;
  closestPoint?: {
    x: number;
    y: number;
  };
}

/**
 * Check circle vs circle collision
 */
export function circleVsCircle(
  a: CircleLike,
  b: CircleLike
): CircleCollisionResult {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distanceSq = dx * dx + dy * dy;
  const radius = a.radius + b.radius;

  if (distanceSq > radius * radius) {
    return { collided: false };
  }

  const distance = Math.sqrt(distanceSq);

  return {
    collided: true,
    distance,
    normal: distance > 0 ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 },
    penetration: radius - distance,
    closestPoint: {
      x: b.x,
      y: b.y
    }
  };
}

/**
 * Check if circle contains point
 */
export function circleContainsPoint(circle: CircleLike, point: PointLike): boolean {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Check if circle contains another circle
 */
export function circleContainsCircle(container: CircleLike, contained: CircleLike): boolean {
  const dx = contained.x - container.x;
  const dy = contained.y - container.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance + contained.radius <= container.radius;
}

/**
 * Circle vs Rectangle collision
 */
export function circleVsRectangle(
  circle: CircleLike,
  rect: RectangleLike
): CircleCollisionResult {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distanceSq = dx * dx + dy * dy;

  if (distanceSq > circle.radius * circle.radius) {
    return { collided: false };
  }

  const distance = Math.sqrt(distanceSq);

  return {
    collided: true,
    distance,
    normal: distance > 0 ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 },
    penetration: circle.radius - distance,
    closestPoint: {
      x: closestX,
      y: closestY
    }
  };
}

/**
 * Get closest point on circle to point
 */
export function circleClosestPoint(circle: CircleLike, point: PointLike): { x: number; y: number } {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance === 0) {
    return { x: circle.x, y: circle.y };
  }

  return {
    x: circle.x + (dx / distance) * circle.radius,
    y: circle.y + (dy / distance) * circle.radius
  };
}

/**
 * Expand circle
 */
export function circleExpand(circle: CircleLike, margin: number): CircleLike {
  return {
    x: circle.x,
    y: circle.y,
    radius: circle.radius + margin
  };
}

/**
 * Circle vs Ray intersection
 */
export function circleRayIntersect(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  circle: CircleLike
): boolean {
  const ocx = originX - circle.x;
  const ocy = originY - circle.y;

  const a = dirX * dirX + dirY * dirY;
  const b = 2 * (ocx * dirX + ocy * dirY);
  const c = ocx * ocx + ocy * ocy - circle.radius * circle.radius;

  const discriminant = b * b - 4 * a * c;

  return discriminant >= 0;
}

/**
 * Circle vs Ray intersection with hit point
 */
export function circleRayHit(
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  circle: CircleLike
): { x: number; y: number; t: number } | null {
  const ocx = originX - circle.x;
  const ocy = originY - circle.y;

  const a = dirX * dirX + dirY * dirY;
  const b = 2 * (ocx * dirX + ocy * dirY);
  const c = ocx * ocx + ocy * ocy - circle.radius * circle.radius;

  const discriminant = b * b - 4 * a * c;

  if (discriminant < 0) {
    return null;
  }

  const t = (-b - Math.sqrt(discriminant)) / (2 * a);

  if (t < 0) {
    return null;
  }

  return {
    x: originX + dirX * t,
    y: originY + dirY * t,
    t
  };
}

/**
 * Batch circle collision check
 */
export function circleBatchCheck(circles: CircleLike[]): { a: number; b: number }[] {
  const collisions: { a: number; b: number }[] = [];

  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      if (circleVsCircle(circles[i], circles[j]).collided) {
        collisions.push({ a: i, b: j });
      }
    }
  }

  return collisions;
}

/**
 * Get tangent points from external point
 */
export function circleGetTangentsFromPoint(
  circle: CircleLike,
  point: PointLike
): { x: number; y: number }[] {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  const distSq = dx * dx + dy * dy;
  const dist = Math.sqrt(distSq);

  if (dist <= circle.radius) {
    return [];
  }

  const angle = Math.atan2(dy, dx);
  const offset = Math.acos(circle.radius / dist);
  const a1 = angle + offset;
  const a2 = angle - offset;

  return [
    { x: circle.x + circle.radius * Math.cos(a1), y: circle.y + circle.radius * Math.sin(a1) },
    { x: circle.x + circle.radius * Math.cos(a2), y: circle.y + circle.radius * Math.sin(a2) }
  ];
}

/**
 * Create circle from two points (diameter)
 */
export function circleFromDiameter(p1: PointLike, p2: PointLike): CircleLike {
  const x = (p1.x + p2.x) / 2;
  const y = (p1.y + p2.y) / 2;
  const radius = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2)) / 2;
  return { x, y, radius };
}
