/**
 * Point-in-shape detection utilities
 * Fast point containment tests for various shapes
 */

import { Point, PointLike } from '../geometry';
import { Rectangle, RectangleLike } from '../geometry';
import { Circle, CircleLike } from '../geometry';
import { Polygon, PolygonLike } from '../geometry';

/**
 * Point in rectangle (AABB)
 */
export function pointInRectangle(point: PointLike, rect: RectangleLike): boolean {
  return (
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height
  );
}

/**
 * Point in circle
 */
export function pointInCircle(point: PointLike, circle: CircleLike): boolean {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  return dx * dx + dy * dy <= circle.radius * circle.radius;
}

/**
 * Point in polygon (ray casting algorithm)
 */
export function pointInPolygon(point: PointLike, polygon: PolygonLike): boolean {
  let inside = false;

  for (let i = 0, j = polygon.points.length - 1; i < polygon.points.length; j = i++) {
    const xi = polygon.points[i].x;
    const yi = polygon.points[i].y;
    const xj = polygon.points[j].x;
    const yj = polygon.points[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

/**
 * Point in convex polygon (faster method)
 */
export function pointInConvexPolygon(point: PointLike, polygon: PolygonLike): boolean {
  let sign = 0;

  for (let i = 0; i < polygon.points.length; i++) {
    const a = polygon.points[i];
    const b = polygon.points[(i + 1) % polygon.points.length];

    const cross = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);

    if (cross !== 0) {
      if (sign === 0) {
        sign = Math.sign(cross);
      } else if (Math.sign(cross) !== sign) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Point on line segment
 */
export function pointOnLineSegment(
  point: PointLike,
  lineStart: PointLike,
  lineEnd: PointLike,
  epsilon: number = 0.0001
): boolean {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;

  const crossProduct = (point.x - lineStart.x) * dy - (point.y - lineStart.y) * dx;

  if (Math.abs(crossProduct) > epsilon) {
    return false;
  }

  const dotProduct = (point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy;

  if (dotProduct < -epsilon) {
    return false;
  }

  const lengthSq = dx * dx + dy * dy;

  if (dotProduct > lengthSq + epsilon) {
    return false;
  }

  return true;
}

/**
 * Point on rectangle edge
 */
export function pointOnRectangle(
  point: PointLike,
  rect: RectangleLike,
  epsilon: number = 0.0001
): boolean {
  const onLeft = Math.abs(point.x - rect.x) < epsilon && point.y >= rect.y && point.y <= rect.y + rect.height;
  const onRight = Math.abs(point.x - (rect.x + rect.width)) < epsilon && point.y >= rect.y && point.y <= rect.y + rect.height;
  const onTop = Math.abs(point.y - rect.y) < epsilon && point.x >= rect.x && point.x <= rect.x + rect.width;
  const onBottom = Math.abs(point.y - (rect.y + rect.height)) < epsilon && point.x >= rect.x && point.x <= rect.x + rect.width;

  return onLeft || onRight || onTop || onBottom;
}

/**
 * Point on circle edge
 */
export function pointOnCircle(
  point: PointLike,
  circle: CircleLike,
  epsilon: number = 0.0001
): boolean {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return Math.abs(distance - circle.radius) < epsilon;
}

/**
 * Point in rounded rectangle (rectangle with rounded corners)
 */
export function pointInRoundedRectangle(
  point: PointLike,
  rect: RectangleLike,
  cornerRadius: number
): boolean {
  const { x, y, width, height } = rect;

  // Quick AABB check
  if (!pointInRectangle(point, rect)) {
    return false;
  }

  // Check if point is in a corner (rounded section)
  const corners = [
    { cx: x + cornerRadius, cy: y + cornerRadius, r: cornerRadius },
    { cx: x + width - cornerRadius, cy: y + cornerRadius, r: cornerRadius },
    { cx: x + width - cornerRadius, cy: y + height - cornerRadius, r: cornerRadius },
    { cx: x + cornerRadius, cy: y + height - cornerRadius, r: cornerRadius }
  ];

  for (const corner of corners) {
    const dx = point.x - corner.cx;
    const dy = point.y - corner.cy;
    if (dx * dx + dy * dy <= corner.r * corner.r) {
      return true;
    }
  }

  // Check if point is in the main rectangular area
  const centerX = x + cornerRadius;
  const centerY = y + cornerRadius;
  const centerW = width - 2 * cornerRadius;
  const centerH = height - 2 * cornerRadius;

  return pointInRectangle(point, { x: centerX, y: centerY, width: centerW, height: centerH });
}

/**
 * Get distance from point to rectangle
 */
export function distancePointToRectangle(point: PointLike, rect: RectangleLike): number {
  const dx = Math.max(rect.x - point.x, 0, point.x - (rect.x + rect.width));
  const dy = Math.max(rect.y - point.y, 0, point.y - (rect.y + rect.height));
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Get distance from point to circle
 */
export function distancePointToCircle(point: PointLike, circle: CircleLike): number {
  const dx = point.x - circle.x;
  const dy = point.y - circle.y;
  return Math.sqrt(dx * dx + dy * dy) - circle.radius;
}

/**
 * Get distance from point to polygon edge
 */
export function distancePointToPolygon(point: PointLike, polygon: PolygonLike): number {
  let minDistance = Infinity;

  for (let i = 0; i < polygon.points.length; i++) {
    const a = polygon.points[i];
    const b = polygon.points[(i + 1) % polygon.points.length];

    const distance = pointToLineSegmentDistance(point, a, b);
    minDistance = Math.min(minDistance, distance);
  }

  return minDistance;
}

/**
 * Helper: Distance from point to line segment
 */
function pointToLineSegmentDistance(
  point: PointLike,
  lineStart: PointLike,
  lineEnd: PointLike
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;

  if (dx === 0 && dy === 0) {
    return Math.sqrt(Math.pow(point.x - lineStart.x, 2) + Math.pow(point.y - lineStart.y, 2));
  }

  const t = Math.max(0, Math.min(1, ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / (dx * dx + dy * dy)));

  const projX = lineStart.x + t * dx;
  const projY = lineStart.y + t * dy;

  return Math.sqrt(Math.pow(point.x - projX, 2) + Math.pow(point.y - projY, 2));
}
