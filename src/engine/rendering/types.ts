/**
 * Core type definitions for Rendering Pipeline
 * Defines types for Renderer, Sprite, Camera, and Render Queue
 */

/**
 * 2D Vector
 */
export interface Vector2 {
  x: number;
  y: number;
}

/**
 * 2D Rectangle bounds
 */
export interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Sprite interface - represents a renderable object
 */
export interface Sprite {
  /** Unique identifier */
  id: string;

  /** Position */
  position: Vector2;

  /** Size */
  size: Vector2;

  /** Z-order for rendering (higher = on top) */
  zOrder: number;

  /** Visibility flag */
  visible: boolean;

  /** Rotation in radians */
  rotation: number;

  /** Scale factors */
  scale: Vector2;

  /** Texture atlas identifier */
  textureId: string;

  /** UV coordinates in texture atlas */
  uvRect?: Rectangle;

  /** World bounds for culling */
  bounds: Rectangle;

  /** Whether sprite is dirty and needs re-rendering */
  isDirty: boolean;

  /** Last frame rendered */
  lastFrame: number;

  /** Sprite priority in render queue (lower = higher priority) */
  renderPriority: number;
}

/**
 * Camera 2D interface
 */
export interface Camera2D {
  /** Camera position */
  position: Vector2;

  /** Zoom level (1 = 100%, 2 = 200%, etc.) */
  zoom: number;

  /** Viewport size */
  viewportSize: Vector2;

  /** Viewport offset */
  viewportOffset: Vector2;

  /** Whether camera is dirty and needs transformation update */
  isDirty: boolean;

  /** View matrix for transformations */
  viewMatrix: Float32Array;
}

/**
 * Render context interface - abstracted rendering context
 */
export interface RenderContext {
  /** Context identifier */
  id: string;

  /** Canvas element (for Canvas renderer) */
  canvas?: HTMLCanvasElement;

  /** Rendering context (CanvasRenderingContext2D or WebGL2RenderingContext) */
  context?: CanvasRenderingContext2D | WebGL2RenderingContext;

  /** Clear color */
  clearColor: string;

  /** Whether to use alpha blending */
  alphaEnabled: boolean;
}

/**
 * Render strategy interface
 */
export interface RenderStrategy {
  /** Initialize the renderer */
  initialize(config: RenderConfig): Promise<void>;

  /** Begin rendering frame */
  beginFrame(): void;

  /** End rendering frame */
  endFrame(): void;

  /** Clear the render target */
  clear(): void;

  /** Render a sprite */
  renderSprite(sprite: Sprite, camera: Camera2D): void;

  /** Render multiple sprites with batching */
  renderBatch(sprites: Sprite[], camera: Camera2D): void;

  /** Apply camera transformations */
  applyCameraTransform(camera: Camera2D): void;

  /** Reset transformations */
  resetTransforms(): void;

  /** Get renderer info */
  getRendererInfo(): RendererInfo;

  /** Cleanup resources */
  dispose(): void;
}

/**
 * Render configuration
 */
export interface RenderConfig {
  /** Canvas element */
  canvas: HTMLCanvasElement;

  /** Renderer type ('canvas' or 'webgl') */
  type: 'canvas' | 'webgl';

  /** Enable alpha blending */
  alpha: boolean;

  /** Clear color */
  clearColor: string;

  /** Antialiasing */
  antialias: boolean;

  /** Enable image smoothing */
  imageSmoothing: boolean;

  /** Target pixel ratio */
  pixelRatio?: number;
}

/**
 * Renderer information
 */
export interface RendererInfo {
  /** Renderer type */
  type: 'canvas' | 'webgl';

  /** Renderer name */
  name: string;

  /** WebGL version (if WebGL) */
  webglVersion?: string;

  /** Max texture size */
  maxTextureSize: number;

  /** Max texture units (if WebGL) */
  maxTextureUnits?: number;

  /** Supported features */
  features: string[];
}

/**
 * Texture atlas entry
 */
export interface TextureAtlasEntry {
  /** Texture identifier */
  id: string;

  /** Source rectangle in texture */
  sourceRect: Rectangle;

  /** Original size */
  originalSize: Vector2;

  /** Pivots/padding info */
  pivot?: Vector2;
}

/**
 * Texture atlas
 */
export interface TextureAtlas {
  /** Atlas identifier */
  id: string;

  /** Texture data or canvas */
  texture: HTMLCanvasElement | ImageBitmap | WebGLTexture;

  /** Entries map */
  entries: Map<string, TextureAtlasEntry>;

  /** Total size */
  size: Vector2;
}

/**
 * Batched sprite data for rendering
 */
export interface BatchedSprite {
  /** Sprite reference */
  sprite: Sprite;

  /** Batch key for sorting */
  batchKey: string;

  /** Z-order for rendering */
  zOrder: number;
}

/**
 * Render queue item
 */
export interface RenderQueueItem {
  /** Sprite reference */
  sprite: Sprite;

  /** Sort key (priority, z-order, texture) */
  sortKey: string;

  /** Whether to render */
  visible: boolean;
}

/**
 * Sprite culling result
 */
export interface CullingResult {
  /** Visible sprites */
  visible: Sprite[];

  /** Culled sprites count */
  culledCount: number;

  /** Culling efficiency percentage */
  efficiency: number;
}

/**
 * Batching statistics
 */
export interface BatchingStats {
  /** Original sprite count */
  originalCount: number;

  /** Batched sprite count */
  batchedCount: number;

  /** Number of draw calls */
  drawCalls: number;

  /** Reduction percentage */
  reductionPercent: number;

  /** Batching efficiency */
  efficiency: number;
}

/**
 * Render statistics
 */
export interface RenderStats {
  /** Total sprites rendered */
  spritesRendered: number;

  /** Total draw calls */
  drawCalls: number;

  /** Batching statistics */
  batching: BatchingStats;

  /** Frame render time in ms */
  renderTime: number;

  /** Culling statistics */
  culling: CullingResult;

  /** FPS */
  fps: number;

  /** Frame timestamp */
  timestamp: number;
}

/**
 * Viewport configuration
 */
export interface ViewportConfig {
  /** Viewport position */
  position: Vector2;

  /** Viewport size */
  size: Vector2;

  /** Zoom level */
  zoom: number;

  /** Minimum zoom */
  minZoom: number;

  /** Maximum zoom */
  maxZoom: number;

  /** Padding for bounds */
  padding: number;
}

/**
 * Rendering events
 */
export type RenderEvent =
  | 'render:init'
  | 'render:begin'
  | 'render:end'
  | 'render:sprite:added'
  | 'render:sprite:removed'
  | 'render:sprite:updated'
  | 'render:camera:changed'
  | 'render:batch:created'
  | 'render:cull:complete'
  | 'render:stats';

/**
 * Event data for rendering events
 */
export interface RenderEventData {
  'render:init': {
    rendererType: string;
    timestamp: number;
  };

  'render:begin': {
    frameNumber: number;
    timestamp: number;
  };

  'render:end': {
    frameNumber: number;
    timestamp: number;
    stats: RenderStats;
  };

  'render:sprite:added': {
    spriteId: string;
    sprite: Sprite;
  };

  'render:sprite:removed': {
    spriteId: string;
  };

  'render:sprite:updated': {
    spriteId: string;
    sprite: Sprite;
  };

  'render:camera:changed': {
    camera: Camera2D;
  };

  'render:batch:created': {
    batchCount: number;
    stats: BatchingStats;
  };

  'render:cull:complete': {
    result: CullingResult;
  };

  'render:stats': RenderStats;
}

/**
 * Default constants
 */
export const RENDER_CONSTANTS = {
  /** Default Z-order layers */
  Z_ORDER: {
    BACKGROUND: -100,
    DEFAULT: 0,
    FOREGROUND: 100,
    UI: 1000
  },

  /** Default camera settings */
  CAMERA: {
    DEFAULT_ZOOM: 1,
    MIN_ZOOM: 0.1,
    MAX_ZOOM: 10,
    PAN_SPEED: 1
  },

  /** Batching defaults */
  BATCHING: {
    MAX_BATCH_SIZE: 1000,
    BATCH_SORT_FACTOR: 1000
  },

  /** Culling defaults */
  CULLING: {
    ENABLE_CULLING: true,
    PADDING: 50
  }
};
