/**
 * Usage examples for utility libraries
 * Demonstrates common patterns and best practices
 */

import {
  Vector2,
  Vector3,
  Matrix3,
  Matrix4,
  Random,
  lerp,
  Easing,
  clamp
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
  circleVsCircle,
  pointInRectangle,
  rayCastFirst
} from '../collision';
import {
  SpatialHashGrid
} from '../collision/SpatialHash';

/**
 * Example 1: Vector operations for movement
 */
export function vectorMovementExample() {
  console.log('=== Vector Movement Example ===');

  const position = new Vector2(0, 0);
  const velocity = new Vector2(5, 3);
  const acceleration = new Vector2(0, -9.8);

  // Update position with velocity
  position.add(velocity);

  // Add acceleration to velocity
  velocity.add(acceleration);

  console.log(`Position: ${position.toString()}`);
  console.log(`Velocity: ${velocity.toString()}`);
  console.log(`Speed: ${velocity.magnitude().toFixed(2)}`);

  // Normalize velocity to get direction
  const direction = velocity.normalized();
  console.log(`Direction: ${direction.toString()}`);
}

/**
 * Example 2: Smooth animations with lerp and easing
 */
export function animationExample() {
  console.log('\n=== Animation Example ===');

  const start = new Vector2(0, 0);
  const end = new Vector2(100, 100);
  const duration = 1.0; // seconds
  const startTime = 0;

  for (let t = 0; t <= 1.0; t += 0.1) {
    const eased = Easing.easeInOutCubic(t);
    const current = start.lerped(end, eased);
    console.log(`t=${t.toFixed(1)}, eased=${eased.toFixed(3)}, pos=${current.toString()}`);
  }
}

/**
 * Example 3: Circle collision detection
 */
export function circleCollisionExample() {
  console.log('\n=== Circle Collision Example ===');

  const player = { x: 100, y: 100, radius: 20 };
  const enemy = { x: 150, y: 100, radius: 15 };
  const enemy2 = { x: 300, y: 300, radius: 20 };

  const collision1 = circleVsCircle(player, enemy);
  console.log(`Player vs Enemy 1: ${collision1.collided ? 'COLLISION!' : 'Safe'}`);
  if (collision1.collided) {
    console.log(`  Penetration: ${collision1.penetration?.toFixed(2)}`);
    console.log(`  Normal: (${collision1.normal?.x.toFixed(2)}, ${collision1.normal?.y.toFixed(2)})`);
  }

  const collision2 = circleVsCircle(player, enemy2);
  console.log(`Player vs Enemy 2: ${collision2.collided ? 'COLLISION!' : 'Safe'}`);
}

/**
 * Example 4: AABB collision for platforms
 */
export function aabbCollisionExample() {
  console.log('\n=== AABB Collision Example ===');

  const player = { x: 50, y: 50, width: 32, height: 32 };
  const platform1 = { x: 0, y: 100, width: 200, height: 20 };
  const platform2 = { x: 300, y: 200, width: 100, height: 20 };

  const collision1 = aabbVsAabb(player, platform1);
  console.log(`Player vs Platform 1: ${collision1.collided ? 'On platform!' : 'In air'}`);

  const collision2 = aabbVsAabb(player, platform2);
  console.log(`Player vs Platform 2: ${collision2.collided ? 'On platform!' : 'In air'}`);
}

/**
 * Example 5: Point-in-shape detection for mouse interaction
 */
export function pointInShapeExample() {
  console.log('\n=== Point-in-Shape Example ===');

  const clickPoint = { x: 150, y: 150 };

  // Rectangle button
  const button = new Rectangle(100, 100, 100, 50);
  console.log(`Click in button: ${button.containsPoint(clickPoint) ? 'CLICKED!' : 'Miss'}`);

  // Circular target
  const target = new Circle(150, 150, 30);
  console.log(`Click in target: ${pointInCircle(clickPoint, target) ? 'HIT!' : 'Miss'}`);

  // Polygon region
  const polygon = new Polygon([
    { x: 100, y: 100 },
    { x: 200, y: 100 },
    { x: 200, y: 200 },
    { x: 100, y: 200 }
  ]);
  console.log(`Click in polygon: ${polygon.containsPoint(clickPoint) ? 'INSIDE!' : 'Outside'}`);
}

/**
 * Example 6: Spatial hashing for efficient collision detection
 */
export function spatialHashExample() {
  console.log('\n=== Spatial Hash Example ===');

  const grid = new SpatialHashGrid(64);

  // Add 1000 game objects
  for (let i = 0; i < 1000; i++) {
    grid.insert({
      id: i,
      bounds: {
        x: Math.random() * 800,
        y: Math.random() * 600,
        width: 20,
        height: 20
      }
    });
  }

  const stats = grid.getStats();
  console.log(`Grid stats:`);
  console.log(`  Objects: ${stats.objectCount}`);
  console.log(`  Cells: ${stats.cellCount}`);
  console.log(`  Efficiency: ${(stats.efficiency * 100).toFixed(1)}% reduction`);

  // Query objects in a region
  const queryRegion = { x: 400, y: 300, width: 100, height: 100 };
  const nearbyObjects = grid.query(queryRegion);
  console.log(`Found ${nearbyObjects.length} objects near (400, 300)`);

  // Get potential collisions
  const potentialCollisions = grid.getPotentialCollisions();
  console.log(`Potential collisions: ${potentialCollisions.length}`);
}

/**
 * Example 7: Ray casting for line-of-sight
 */
export function rayCastingExample() {
  console.log('\n=== Ray Casting Example ===');

  const origin = { x: 0, y: 0 };
  const target = { x: 500, y: 0 };

  // Create some obstacles
  const obstacles = [
    { type: 'aabb' as const, data: { x: 200, y: -50, width: 100, height: 100 } },
    { type: 'circle' as const, data: { x: 400, y: 0, radius: 30 } }
  ];

  const dir = {
    x: target.x - origin.x,
    y: target.y - origin.y
  };

  const length = Math.sqrt(dir.x * dir.x + dir.y * dir.y);
  const normalizedDir = {
    x: dir.x / length,
    y: dir.y / length
  };

  const hit = rayCastFirst(origin, normalizedDir, obstacles);

  if (hit.hit) {
    console.log(`Ray blocked at distance ${hit.distance?.toFixed(2)}`);
    console.log(`Hit point: (${hit.point?.x.toFixed(2)}, ${hit.point?.y.toFixed(2)})`);
  } else {
    console.log('Clear line of sight!');
  }
}

/**
 * Example 8: Geometry transformations with matrices
 */
export function matrixTransformExample() {
  console.log('\n=== Matrix Transform Example ===');

  // Create transformation matrix: translate(100, 100) * rotate(45°) * scale(2, 2)
  const translation = Matrix3.translation(100, 100);
  const rotation = Matrix3.rotation(Math.PI / 4);
  const scale = Matrix3.scale(2, 2);

  const transform = translation.multiply(rotation).multiply(scale);

  console.log('Transformation matrix:');
  console.log(transform.elements);

  // Transform a point
  const point = { x: 10, y: 10 };
  const transformedX = transform.elements[0] * point.x + transform.elements[1] * point.y + transform.elements[2];
  const transformedY = transform.elements[3] * point.x + transform.elements[4] * point.y + transform.elements[5];

  console.log(`Original point: (${point.x}, ${point.y})`);
  console.log(`Transformed point: (${transformedX.toFixed(2)}, ${transformedY.toFixed(2)})`);
}

/**
 * Example 9: Random number generation for procedural content
 */
export function randomGenerationExample() {
  console.log('\n=== Random Generation Example ===');

  const rng = new Random(12345);

  // Generate random positions for stars
  const stars = Array.from({ length: 100 }, () => ({
    x: rng.nextFloat(0, 800),
    y: rng.nextFloat(0, 600),
    brightness: rng.nextFloat(0.3, 1.0),
    size: rng.nextFloat(1, 3)
  }));

  console.log(`Generated ${stars.length} stars`);

  // Generate random enemy spawn positions
  const spawnPoints = Array.from({ length: 10 }, () => ({
    x: rng.nextInt(0, 10) * 80,
    y: rng.nextInt(0, 10) * 60
  }));

  console.log('Spawn points:', spawnPoints);

  // Weighted random choice
  const items = [
    { item: 'Health Potion', weight: 5 },
    { item: 'Mana Potion', weight: 3 },
    { item: 'Sword', weight: 1 },
    { item: 'Shield', weight: 1 }
  ];

  console.log('Loot drops:', Array.from({ length: 10 }, () => rng.weightedChoice(items)));
}

/**
 * Example 10: Physics integration
 */
export function physicsIntegrationExample() {
  console.log('\n=== Physics Integration Example ===');

  const position = new Vector2(0, 0);
  const velocity = new Vector2(100, 0);
  const acceleration = new Vector2(0, -9.8);
  const deltaTime = 1 / 60; // 60 FPS

  // Update velocity with acceleration
  velocity.add(acceleration.clone().multiplyScalar(deltaTime));

  // Update position with velocity
  position.add(velocity.clone().multiplyScalar(deltaTime));

  console.log(`Position: ${position.toString()}`);
  console.log(`Velocity: ${velocity.toString()}`);

  // Apply damping (air resistance)
  velocity.multiplyScalar(0.99);
  console.log(`Velocity after damping: ${velocity.toString()}`);
}

/**
 * Example 11: Bounding boxes for culling
 */
export function boundingBoxCullingExample() {
  console.log('\n=== Bounding Box Culling Example ===');

  const camera = new Rectangle(0, 0, 800, 600);

  // Generate game objects
  const objects = Array.from({ length: 100 }, (_, i) => {
    const x = Math.random() * 2000;
    const y = Math.random() * 2000;
    return {
      id: i,
      bounds: { x, y, width: 50, height: 50 }
    };
  });

  // Cull objects outside camera view
  const visibleObjects = objects.filter(obj =>
    aabbVsAabb(obj.bounds, camera).collided
  );

  console.log(`Total objects: ${objects.length}`);
  console.log(`Visible objects: ${visibleObjects.length}`);
  console.log(`Culled: ${objects.length - visibleObjects.length}`);
}

/**
 * Example 12: Polygon operations for complex shapes
 */
export function polygonOperationsExample() {
  console.log('\n=== Polygon Operations Example ===');

  // Create a star polygon
  const star = new Polygon([
    { x: 0, y: -50 },
    { x: 14, y: -16 },
    { x: 47, y: -15 },
    { x: 23, y: 7 },
    { x: 29, y: 40 },
    { x: 0, y: 20 },
    { x: -29, y: 40 },
    { x: -23, y: 7 },
    { x: -47, y: -15 },
    { x: -14, y: -16 }
  ]);

  const center = new Point(100, 100);

  console.log(`Star vertices: ${star.vertexCount}`);
  console.log(`Star area: ${star.area.toFixed(2)}`);
  console.log(`Star centroid: (${star.centroid.x.toFixed(2)}, ${star.centroid.y.toFixed(2)})`);
  console.log(`Point in star: ${star.containsPoint(center) ? 'INSIDE' : 'OUTSIDE'}`);

  // Get bounding box
  const bbox = star.getBoundingBox();
  console.log(`Bounding box: (${bbox.min.x.toFixed(2)}, ${bbox.min.y.toFixed(2)}) to (${bbox.max.x.toFixed(2)}, ${bbox.max.y.toFixed(2)})`);
}

/**
 * Run all examples
 */
export function runAllExamples() {
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║   Utility Libraries Usage Examples        ║');
  console.log('╚═══════════════════════════════════════════╝');

  vectorMovementExample();
  animationExample();
  circleCollisionExample();
  aabbCollisionExample();
  pointInShapeExample();
  spatialHashExample();
  rayCastingExample();
  matrixTransformExample();
  randomGenerationExample();
  physicsIntegrationExample();
  boundingBoxCullingExample();
  polygonOperationsExample();

  console.log('\n╔═══════════════════════════════════════════╗');
  console.log('║   All examples completed successfully!    ║');
  console.log('╚═══════════════════════════════════════════╝');
}
