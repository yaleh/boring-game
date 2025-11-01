/**
 * SceneManager - Central orchestrator for scene management
 * Handles scene registration, switching, lifecycle management, and transitions
 */

import type { EventEmitter } from '../core/EventEmitter.js';
import type { GameLoopManager } from '../core/GameLoopManager.js';
import type { RenderPipeline } from '../rendering/core/RenderPipeline.js';
import type { AssetManager } from '../assets/AssetManager.js';

import type {
  SceneConfig,
  SceneOptions,
  SceneType,
  SceneManagerConfig,
  SceneManagerEvents,
  SceneStats,
  SceneManagerMetrics,
  SceneLifecycle,
  TransitionConfig,
  PersistedSceneState,
  SceneEntity
} from './types.js';

import { SceneState } from './SceneState.js';
import { TransitionManager } from './TransitionManager.js';
import {
  DEFAULT_TRANSITION_DURATION,
  MAX_ACTIVE_SCENES,
  SCENE_SWITCH_TIMEOUT
} from './types.js';

export class SceneManager {
  private config: Required<SceneManagerConfig>;
  private eventEmitter: EventEmitter | null = null;
  private gameLoopManager: GameLoopManager | null = null;
  private renderPipeline: RenderPipeline | null = null;
  private assetManager: AssetManager | null = null;

  private scenes = new Map<string, SceneState>();
  private activeSceneId: string | null = null;
  private pendingSceneId: string | null = null;
  private sceneStack: string[] = [];
  private persistedStates = new Map<string, PersistedSceneState>();

  private transitionManager: TransitionManager;
  private metrics: SceneManagerMetrics;
  private initialized = false;

  constructor(
    config: SceneManagerConfig = {},
    eventEmitter?: EventEmitter,
    gameLoopManager?: GameLoopManager,
    renderPipeline?: RenderPipeline,
    assetManager?: AssetManager
  ) {
    this.config = {
      defaultTransitionDuration: config.defaultTransitionDuration ?? DEFAULT_TRANSITION_DURATION,
      enableTransitions: config.enableTransitions ?? true,
      enableStatePersistence: config.enableStatePersistence ?? true,
      maxActiveScenes: config.maxActiveScenes ?? MAX_ACTIVE_SCENES,
      enableMemoryManagement: config.enableMemoryManagement ?? true,
      debugMode: config.debugMode ?? false
    };

    this.eventEmitter = eventEmitter || null;
    this.gameLoopManager = gameLoopManager || null;
    this.renderPipeline = renderPipeline || null;
    this.assetManager = assetManager || null;

    this.transitionManager = new TransitionManager();

    // Initialize metrics
    this.metrics = {
      totalScenesCreated: 0,
      totalScenesDestroyed: 0,
      activeScenes: 0,
      averageSwitchTime: 0,
      totalTransitionTime: 0,
      memoryUsage: 0,
      cacheHitRate: 0,
      entityCount: 0,
      resourceCount: 0,
      frameNumber: 0,
      timestamp: Date.now()
    };
  }

  /**
   * Initialize the Scene Manager
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    this.initialized = true;
    this.emit('scene:registry:initialized', {});

    // Integrate with game loop if available
    if (this.gameLoopManager) {
      const updateOrchestrator = this.gameLoopManager.getUpdateOrchestrator();

      updateOrchestrator.addSystem('scene-manager', 50, (deltaTime: number) => {
        this.update(deltaTime, this.gameLoopManager!.getFrameCount());
      });
    }

    this.log('SceneManager initialized');
  }

  /**
   * Register a scene
   */
  registerScene(config: SceneConfig, lifecycle: SceneLifecycle): SceneState {
    if (this.scenes.has(config.id)) {
      throw new Error(`Scene '${config.id}' is already registered`);
    }

    const sceneState = new SceneState(config.id, config.name, config.type, {
      priority: config.options?.priority,
      parentSceneId: config.options?.parentSceneId,
      metadata: config.options
    });

    this.scenes.set(config.id, sceneState);
    this.metrics.totalScenesCreated++;
    this.metrics.activeScenes = this.scenes.size;

    // Store lifecycle hooks
    (sceneState as any)._lifecycle = lifecycle;

    this.emit('scene:registered', {
      sceneId: config.id,
      sceneType: config.type
    });

    this.log(`Scene '${config.id}' registered`);
    return sceneState;
  }

  /**
   * Unregister a scene
   */
  async unregisterScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    // Stop scene if active
    if (this.activeSceneId === sceneId) {
      await this.stopScene(sceneId);
    }

    // Remove from stack
    this.sceneStack = this.sceneStack.filter((id) => id !== sceneId);

    // Clear persisted state
    this.persistedStates.delete(sceneId);

    // Cleanup scene
    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;
    if (lifecycle?.cleanup) {
      await lifecycle.cleanup();
    }

    scene.reset();

    this.scenes.delete(sceneId);
    this.metrics.totalScenesDestroyed++;
    this.metrics.activeScenes = this.scenes.size;

    this.emit('scene:unregistered', { sceneId });
    this.log(`Scene '${sceneId}' unregistered`);
  }

  /**
   * Initialize a scene
   */
  async initializeScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error(`Scene '${sceneId}' not found`);
    }

    if (scene.isInitialized()) {
      return;
    }

    const startTime = Date.now();
    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.init) {
        await lifecycle.init();
      }

      scene.setInitialized(true);

      const duration = Date.now() - startTime;
      this.emit('scene:initialized', { sceneId, duration });
      this.log(`Scene '${sceneId}' initialized in ${duration}ms`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'initialize'
      });
      throw error;
    }
  }

  /**
   * Load a scene
   */
  async loadScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error(`Scene '${sceneId}' not found`);
    }

    if (scene.isLoaded()) {
      return;
    }

    const startTime = Date.now();
    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.load) {
        await lifecycle.load();
      }

      scene.setLoaded(true);

      const duration = Date.now() - startTime;
      this.emit('scene:loaded', { sceneId, duration });
      this.log(`Scene '${sceneId}' loaded in ${duration}ms`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'load'
      });
      throw error;
    }
  }

  /**
   * Start a scene
   */
  async startScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error(`Scene '${sceneId}' not found`);
    }

    // Initialize and load if needed
    if (!scene.isInitialized()) {
      await this.initializeScene(sceneId);
    }

    if (!scene.isLoaded()) {
      await this.loadScene(sceneId);
    }

    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.start) {
        await lifecycle.start();
      }

      scene.setActive(true);
      scene.setVisibility('active');

      // Add to scene stack
      if (!this.sceneStack.includes(sceneId)) {
        this.sceneStack.push(sceneId);
      }

      this.activeSceneId = sceneId;

      this.emit('scene:started', { sceneId });
      this.log(`Scene '${sceneId}' started`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'start'
      });
      throw error;
    }
  }

  /**
   * Stop a scene
   */
  async stopScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.cleanup) {
        await lifecycle.cleanup();
      }

      scene.setActive(false);
      scene.setVisibility('hidden');

      // Remove from scene stack
      this.sceneStack = this.sceneStack.filter((id) => id !== sceneId);

      if (this.activeSceneId === sceneId) {
        this.activeSceneId = this.sceneStack.length > 0 ? this.sceneStack[0] : null;
      }

      this.emit('scene:stopped', { sceneId });
      this.log(`Scene '${sceneId}' stopped`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'stop'
      });
      throw error;
    }
  }

  /**
   * Pause a scene
   */
  async pauseScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene || !scene.isActive()) {
      return;
    }

    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.pause) {
        await lifecycle.pause();
      }

      scene.setVisibility('hidden');

      this.emit('scene:paused', { sceneId });
      this.log(`Scene '${sceneId}' paused`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'pause'
      });
      throw error;
    }
  }

  /**
   * Resume a scene
   */
  async resumeScene(sceneId: string): Promise<void> {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;

    try {
      if (lifecycle?.resume) {
        await lifecycle.resume();
      }

      scene.setVisibility('active');

      this.emit('scene:resumed', { sceneId });
      this.log(`Scene '${sceneId}' resumed`);
    } catch (error) {
      this.emit('scene:error', {
        sceneId,
        error: error as Error,
        context: 'resume'
      });
      throw error;
    }
  }

  /**
   * Switch to a different scene
   */
  async switchToScene(
    targetSceneId: string,
    options: {
      transition?: TransitionConfig;
      pauseCurrent?: boolean;
      clearStack?: boolean;
    } = {}
  ): Promise<void> {
    const startTime = Date.now();
    const fromSceneId = this.activeSceneId || undefined;

    if (fromSceneId === targetSceneId) {
      return;
    }

    const targetScene = this.scenes.get(targetSceneId);
    if (!targetScene) {
      throw new Error(`Scene '${targetSceneId}' not found`);
    }

    this.pendingSceneId = targetSceneId;

    const transition = options.transition || {
      type: 'fade',
      duration: this.config.defaultTransitionDuration
    };

    this.emit('scene:switch:start', {
      fromSceneId,
      toSceneId: targetSceneId,
      duration: transition.duration
    });

    try {
      // Pause current scene if requested
      if (fromSceneId && options.pauseCurrent !== false) {
        await this.pauseScene(fromSceneId);
      }

      // Start new scene
      await this.startScene(targetSceneId);

      const switchTime = Date.now() - startTime;
      this.metrics.averageSwitchTime =
        (this.metrics.averageSwitchTime + switchTime) / 2;

      // Clear stack if requested
      if (options.clearStack) {
        this.sceneStack = [targetSceneId];
      }

      this.emit('scene:switch:complete', {
        fromSceneId,
        toSceneId: targetSceneId,
        duration: switchTime
      });

      this.log(`Switched from '${fromSceneId || 'none'}' to '${targetSceneId}' in ${switchTime}ms`);

      // Check switch time
      if (switchTime > SCENE_SWITCH_TIMEOUT) {
        console.warn(`Scene switch took ${switchTime}ms (>${SCENE_SWITCH_TIMEOUT}ms)`);
      }
    } catch (error) {
      this.emit('scene:error', {
        sceneId: targetSceneId,
        error: error as Error,
        context: 'switch'
      });
      throw error;
    } finally {
      this.pendingSceneId = null;
    }
  }

  /**
   * Get active scene
   */
  getActiveScene(): SceneState | null {
    return this.activeSceneId ? this.scenes.get(this.activeSceneId) || null : null;
  }

  /**
   * Get active scene ID
   */
  getActiveSceneId(): string | null {
    return this.activeSceneId;
  }

  /**
   * Get scene by ID
   */
  getScene(sceneId: string): SceneState | null {
    return this.scenes.get(sceneId) || null;
  }

  /**
   * Check if scene exists
   */
  hasScene(sceneId: string): boolean {
    return this.scenes.has(sceneId);
  }

  /**
   * Get all scenes
   */
  getAllScenes(): SceneState[] {
    return Array.from(this.scenes.values());
  }

  /**
   * Get scene statistics
   */
  getSceneStatistics(sceneId: string): SceneStats | null {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return null;
    }

    const sceneData = scene.getScene();
    const stats = scene.getStatistics();

    return {
      sceneId: sceneData.id,
      name: sceneData.name,
      type: sceneData.type,
      loadTime: 0, // Would track this
      memoryUsage: scene.getMemoryUsage(),
      entityCount: stats.entityCount,
      resourceCount: stats.resourceCount,
      activeTime: 0, // Would track this
      switchCount: 0, // Would track this
      isActive: sceneData.isActive,
      isPersistent: false, // Would track this
      lastAccess: Date.now()
    };
  }

  /**
   * Get all scene statistics
   */
  getAllSceneStatistics(): SceneStats[] {
    return Array.from(this.scenes.keys()).map((id) => this.getSceneStatistics(id)!).filter(Boolean);
  }

  /**
   * Update scene manager (called per frame)
   */
  update(deltaTime: number, frameNumber: number): void {
    this.metrics.frameNumber = frameNumber;
    this.metrics.timestamp = Date.now();

    // Update active scene
    if (this.activeSceneId) {
      const scene = this.scenes.get(this.activeSceneId);
      if (scene) {
        const lifecycle = (scene as any)._lifecycle as SceneLifecycle;
        if (lifecycle?.update && scene.isActive()) {
          lifecycle.update(deltaTime, frameNumber);
        }
        scene.update(deltaTime, frameNumber);
      }
    }

    // Update transitions
    this.transitionManager.update(deltaTime, frameNumber);

    // Update metrics
    this.updateMetrics();
  }

  /**
   * Render scene (called per frame)
   */
  render(): void {
    if (!this.activeSceneId) {
      return;
    }

    const scene = this.scenes.get(this.activeSceneId);
    if (!scene || !scene.isActive()) {
      return;
    }

    const lifecycle = (scene as any)._lifecycle as SceneLifecycle;
    if (lifecycle?.render) {
      lifecycle.render();
    }
  }

  /**
   * Persist scene state
   */
  persistScene(sceneId: string): void {
    if (!this.config.enableStatePersistence) {
      return;
    }

    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    const state = scene.persistState();
    this.persistedStates.set(sceneId, state);

    this.emit('scene:state:saved', { sceneId, stateSize: JSON.stringify(state).length });
  }

  /**
   * Restore scene state
   */
  async restoreScene(sceneId: string): Promise<void> {
    const state = this.persistedStates.get(sceneId);
    if (!state) {
      return;
    }

    const scene = this.scenes.get(sceneId);
    if (!scene) {
      return;
    }

    const startTime = Date.now();
    scene.restoreState(state);

    const duration = Date.now() - startTime;
    this.emit('scene:state:loaded', { sceneId, stateSize: JSON.stringify(state).length, duration });
  }

  /**
   * Clear persisted state
   */
  clearPersistedState(sceneId: string): void {
    this.persistedStates.delete(sceneId);
    this.emit('scene:state:cleared', { sceneId });
  }

  /**
   * Get metrics
   */
  getMetrics(): SceneManagerMetrics {
    return { ...this.metrics };
  }

  /**
   * Check for memory leaks
   */
  checkMemoryLeaks(): { hasLeaks: boolean; details: string[] } {
    const details: string[] = [];

    this.scenes.forEach((scene, sceneId) => {
      const sceneLeaks = scene.checkMemoryLeaks();
      if (sceneLeaks.hasLeaks) {
        details.push(`Scene '${sceneId}': ${sceneLeaks.details.join(', ')}`);
      }
    });

    return {
      hasLeaks: details.length > 0,
      details
    };
  }

  /**
   * Clear all scenes
   */
  async clearAllScenes(): Promise<void> {
    for (const [sceneId] of this.scenes) {
      await this.unregisterScene(sceneId);
    }

    this.activeSceneId = null;
    this.pendingSceneId = null;
    this.sceneStack = [];
    this.persistedStates.clear();

    this.emit('scene:registry:cleared', {});
  }

  /**
   * ========== Internal Methods ==========
   */

  private updateMetrics(): void {
    let totalMemory = 0;
    let totalEntities = 0;
    let totalResources = 0;

    this.scenes.forEach((scene) => {
      totalMemory += scene.getMemoryUsage();
      totalEntities += scene.getStatistics().entityCount;
      totalResources += scene.getStatistics().resourceCount;
    });

    this.metrics.memoryUsage = totalMemory;
    this.metrics.entityCount = totalEntities;
    this.metrics.resourceCount = totalResources;
  }

  private emit<K extends keyof SceneManagerEvents>(
    event: K,
    data: SceneManagerEvents[K]
  ): void {
    if (this.eventEmitter) {
      this.eventEmitter.emit(event, data);
    }
  }

  private log(message: string): void {
    if (this.config.debugMode) {
      console.log(`[SceneManager] ${message}`);
    }
  }
}
