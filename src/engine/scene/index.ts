/**
 * Scene Management System - Export all components
 */

export { SceneManager } from './SceneManager.js';
export { SceneState } from './SceneState.js';
export { TransitionManager } from './TransitionManager.js';

export type {
  SceneData,
  SceneType,
  SceneConfig,
  SceneOptions,
  SceneLifecycle,
  TransitionConfig,
  TransitionType,
  TransitionProgress,
  TransitionState,
  SceneVisibility,
  SceneManagerConfig,
  SceneManagerEvents,
  SceneStats,
  SceneManagerMetrics,
  SceneRegistryEntry,
  SceneEntity,
  PersistedSceneState,
  SceneContext,
  EasingFunction
} from './types.js';

export {
  EasingFunctions,
  ScenePriority,
  DEFAULT_TRANSITION_DURATION,
  MAX_ACTIVE_SCENES,
  SCENE_SWITCH_TIMEOUT
} from './types.js';
