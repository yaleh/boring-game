/**
 * Scene Management System Types
 * Defines all types for scene management, transitions, and lifecycle hooks
 */

// Lifecycle hook methods
export interface SceneLifecycle {
  init?(): Promise<void> | void;
  load?(): Promise<void> | void;
  start?(): Promise<void> | void;
  update?(deltaTime: number, frameNumber: number): Promise<void> | void;
  render?(): Promise<void> | void;
  pause?(): Promise<void> | void;
  resume?(): Promise<void> | void;
  cleanup?(): Promise<void> | void;
}

// Scene transition states
export type TransitionState = 'idle' | 'starting' | 'in-progress' | 'complete';

// Scene visibility states
export type SceneVisibility = 'active' | 'hidden' | 'background';

// Scene data structure
export interface SceneData extends SceneLifecycle {
  id: string;
  name: string;
  type: SceneType;
  entities: Map<string, any>;
  resources: Map<string, any>;
  visibility: SceneVisibility;
  isInitialized: boolean;
  isLoaded: boolean;
  isActive: boolean;
  context?: Record<string, any>;
  priority: number;
  transitionState: TransitionState;
  parentSceneId?: string;
  childSceneIds: string[];
  metadata?: Record<string, any>;
}

// Scene types
export type SceneType = 'menu' | 'game' | 'pause' | 'gameover' | 'settings' | 'loading' | 'transitional' | 'custom';

// Scene configuration
export interface SceneConfig {
  id: string;
  name: string;
  type: SceneType;
  options?: SceneOptions;
}

// Scene options
export interface SceneOptions {
  autoStart?: boolean;
  persistent?: boolean;
  transparent?: boolean;
  allowMultiple?: boolean;
  transitionIn?: TransitionConfig;
  transitionOut?: TransitionConfig;
  priority?: number;
  parentSceneId?: string;
  backgroundColor?: string;
  preloadAssets?: string[];
}

// Transition configuration
export interface TransitionConfig {
  type: TransitionType;
  duration: number;
  easing?: EasingFunction;
  delay?: number;
  animationProps?: Record<string, any>;
  onComplete?: () => void;
}

// Transition types
export type TransitionType =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'scale'
  | 'zoom'
  | 'dissolve'
  | 'wipe'
  | 'flip'
  | 'rotate'
  | 'custom';

// Easing function type
export type EasingFunction = (
  t: number,
  duration: number
) => number;

// Transition progress
export interface TransitionProgress {
  sceneId: string;
  fromSceneId?: string;
  toSceneId?: string;
  progress: number; // 0-1
  duration: number;
  elapsed: number;
  state: TransitionState;
  timestamp: number;
}

// Scene Manager configuration
export interface SceneManagerConfig {
  defaultTransitionDuration?: number;
  enableTransitions?: boolean;
  enableStatePersistence?: boolean;
  maxActiveScenes?: number;
  enableMemoryManagement?: boolean;
  debugMode?: boolean;
}

// Scene Manager events
export interface SceneManagerEvents {
  'scene:registered': { sceneId: string; sceneType: SceneType };
  'scene:initialized': { sceneId: string; duration: number };
  'scene:loaded': { sceneId: string; duration: number };
  'scene:started': { sceneId: string };
  'scene:paused': { sceneId: string };
  'scene:resumed': { sceneId: string };
  'scene:stopped': { sceneId: string };
  'scene:cleanup': { sceneId: string };
  'scene:error': { sceneId: string; error: Error; context: string };
  'scene:switch:start': { fromSceneId?: string; toSceneId: string; duration: number };
  'scene:switch:progress': TransitionProgress;
  'scene:switch:complete': { fromSceneId?: string; toSceneId: string; duration: number };
  'scene:transition:start': { sceneId: string; type: TransitionType };
  'scene:transition:progress': TransitionProgress;
  'scene:transition:complete': { sceneId: string; type: TransitionType };
  'scene:registry:cleared': {};
  'scene:memory:warning': { sceneId: string; memoryUsage: number };
  'scene:state:saved': { sceneId: string; stateSize: number };
  'scene:state:loaded': { sceneId: string; stateSize: number; duration: number };
  'scene:state:cleared': { sceneId: string };
}

// Scene state for persistence
export interface PersistedSceneState {
  sceneId: string;
  timestamp: number;
  data: Record<string, any>;
  resources: Array<{
    resourceId: string;
    data: any;
    ttl?: number;
  }>;
  entities: Array<{
    entityId: string;
    data: any;
  }>;
  metadata?: Record<string, any>;
}

// Scene statistics
export interface SceneStats {
  sceneId: string;
  name: string;
  type: SceneType;
  loadTime: number;
  memoryUsage: number;
  entityCount: number;
  resourceCount: number;
  activeTime: number;
  switchCount: number;
  isActive: boolean;
  isPersistent: boolean;
  lastAccess: number;
}

// Scene Manager performance metrics
export interface SceneManagerMetrics {
  totalScenesCreated: number;
  totalScenesDestroyed: number;
  activeScenes: number;
  averageSwitchTime: number;
  totalTransitionTime: number;
  memoryUsage: number;
  cacheHitRate: number;
  entityCount: number;
  resourceCount: number;
  frameNumber: number;
  timestamp: number;
}

// Scene registry entry
export interface SceneRegistryEntry {
  scene: SceneData;
  config: SceneConfig;
  stats: SceneStats;
  createdAt: number;
  lastAccessed: number;
}

// Entity management
export interface SceneEntity {
  id: string;
  type: string;
  data: Record<string, any>;
  components: Map<string, any>;
  active: boolean;
  sceneId: string;
  createdAt: number;
  updatedAt: number;
}

// Scene context data
export interface SceneContext {
  sceneId: string;
  timestamp: number;
  data: Record<string, any>;
  version: string;
}

// Default easing functions
export const EasingFunctions: Record<string, EasingFunction> = {
  linear: (t: number) => t,
  easeIn: (t: number) => t * t,
  easeOut: (t: number) => t * (2 - t),
  easeInOut: (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: (t: number) => t * t * t,
  easeOutCubic: (t: number) => --t * t * t + 1,
  easeInOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  bounce: (t: number) => {
    if (t < 1 / 2.75) {
      return 7.5625 * t * t;
    }
    if (t < 2 / 2.75) {
      return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    }
    if (t < 2.5 / 2.75) {
      return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    }
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  }
};

// Scene priority levels
export const ScenePriority = {
  BACKGROUND: 0,
  LOW: 10,
  NORMAL: 50,
  HIGH: 90,
  CRITICAL: 100
} as const;

// Default transition configuration
export const DEFAULT_TRANSITION_DURATION = 300; // ms
export const MAX_ACTIVE_SCENES = 10;
export const SCENE_SWITCH_TIMEOUT = 500; // ms
