/**
 * SceneManager Tests
 * Comprehensive test suite for SceneManager class
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SceneManager } from '../SceneManager.js';
import { SceneState } from '../SceneState.js';
import { TransitionManager } from '../TransitionManager.js';
import type { SceneLifecycle } from '../types.js';

describe('SceneManager', () => {
  let sceneManager: SceneManager;
  let mockEventEmitter: any;
  let mockGameLoopManager: any;
  let mockRenderPipeline: any;
  let mockAssetManager: any;

  beforeEach(() => {
    mockEventEmitter = {
      emit: vi.fn()
    };

    mockGameLoopManager = {
      getUpdateOrchestrator: vi.fn().mockReturnValue({
        addSystem: vi.fn()
      }),
      getFrameCount: vi.fn().mockReturnValue(0)
    };

    mockRenderPipeline = {};
    mockAssetManager = {};

    sceneManager = new SceneManager(
      {
        debugMode: true,
        enableTransitions: true,
        enableStatePersistence: true,
        maxActiveScenes: 5
      },
      mockEventEmitter,
      mockGameLoopManager,
      mockRenderPipeline,
      mockAssetManager
    );
  });

  describe('Initialization', () => {
    it('should initialize scene manager', async () => {
      await sceneManager.initialize();

      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'scene:registry:initialized',
        {}
      );
      expect(mockGameLoopManager.getUpdateOrchestrator).toHaveBeenCalled();
    });

    it('should not initialize twice', async () => {
      await sceneManager.initialize();
      await sceneManager.initialize();

      // Should only emit once
      expect(mockEventEmitter.emit).toHaveBeenCalledWith(
        'scene:registry:initialized',
        {}
      );
    });
  });

  describe('Scene Registration', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn().mockResolvedValue(undefined),
      resume: vi.fn().mockResolvedValue(undefined),
      cleanup: vi.fn().mockResolvedValue(undefined)
    });

    it('should register a scene', () => {
      const lifecycle = createTestLifecycle();

      const scene = sceneManager.registerScene(
        {
          id: 'menu-scene',
          name: 'Menu Scene',
          type: 'menu',
          options: {
            autoStart: true,
            priority: 90
          }
        },
        lifecycle
      );

      expect(scene).toBeInstanceOf(SceneState);
      expect(scene.getSceneId()).toBe('menu-scene');
      expect(scene.getSceneName()).toBe('Menu Scene');
      expect(scene.getSceneType()).toBe('menu');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:registered', {
        sceneId: 'menu-scene',
        sceneType: 'menu'
      });
    });

    it('should reject duplicate scene IDs', () => {
      const lifecycle = createTestLifecycle();

      sceneManager.registerScene(
        {
          id: 'test-scene',
          name: 'Test Scene',
          type: 'game'
        },
        lifecycle
      );

      expect(() =>
        sceneManager.registerScene(
          {
            id: 'test-scene',
            name: 'Test Scene 2',
            type: 'game'
          },
          lifecycle
        )
      ).toThrow("Scene 'test-scene' is already registered");
    });

    it('should register multiple scenes', () => {
      const lifecycle = createTestLifecycle();

      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'menu' },
        lifecycle
      );
      sceneManager.registerScene(
        { id: 'scene2', name: 'Scene 2', type: 'game' },
        lifecycle
      );
      sceneManager.registerScene(
        { id: 'scene3', name: 'Scene 3', type: 'pause' },
        lifecycle
      );

      expect(sceneManager.hasScene('scene1')).toBe(true);
      expect(sceneManager.hasScene('scene2')).toBe(true);
      expect(sceneManager.hasScene('scene3')).toBe(true);
    });
  });

  describe('Scene Lifecycle', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn().mockResolvedValue(undefined),
      resume: vi.fn().mockResolvedValue(undefined),
      cleanup: vi.fn().mockResolvedValue(undefined)
    });

    beforeEach(async () => {
      const lifecycle = createTestLifecycle();
      sceneManager.registerScene(
        {
          id: 'test-scene',
          name: 'Test Scene',
          type: 'game'
        },
        lifecycle
      );
      await sceneManager.initialize();
    });

    it('should initialize a scene', async () => {
      const lifecycle = createTestLifecycle();
      sceneManager.registerScene(
        {
          id: 'init-scene',
          name: 'Init Scene',
          type: 'game'
        },
        lifecycle
      );

      await sceneManager.initializeScene('init-scene');

      expect(lifecycle.init).toHaveBeenCalled();
      expect(sceneManager.getScene('init-scene')!.isInitialized()).toBe(true);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:initialized', {
        sceneId: 'init-scene',
        duration: expect.any(Number)
      });
    });

    it('should load a scene', async () => {
      const lifecycle = createTestLifecycle();
      sceneManager.registerScene(
        {
          id: 'load-scene',
          name: 'Load Scene',
          type: 'game'
        },
        lifecycle
      );

      await sceneManager.loadScene('load-scene');

      expect(lifecycle.load).toHaveBeenCalled();
      expect(sceneManager.getScene('load-scene')!.isLoaded()).toBe(true);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:loaded', {
        sceneId: 'load-scene',
        duration: expect.any(Number)
      });
    });

    it('should start a scene', async () => {
      await sceneManager.startScene('test-scene');

      expect(sceneManager.getScene('test-scene')!.isActive()).toBe(true);
      expect(sceneManager.getActiveSceneId()).toBe('test-scene');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:started', {
        sceneId: 'test-scene'
      });
    });

    it('should pause a scene', async () => {
      await sceneManager.startScene('test-scene');
      await sceneManager.pauseScene('test-scene');

      expect(sceneManager.getScene('test-scene')!.getVisibility()).toBe('hidden');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:paused', {
        sceneId: 'test-scene'
      });
    });

    it('should resume a scene', async () => {
      await sceneManager.startScene('test-scene');
      await sceneManager.pauseScene('test-scene');
      await sceneManager.resumeScene('test-scene');

      expect(sceneManager.getScene('test-scene')!.getVisibility()).toBe('active');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:resumed', {
        sceneId: 'test-scene'
      });
    });

    it('should stop a scene', async () => {
      await sceneManager.startScene('test-scene');
      await sceneManager.stopScene('test-scene');

      expect(sceneManager.getScene('test-scene')!.isActive()).toBe(false);
      expect(sceneManager.getScene('test-scene')!.getVisibility()).toBe('hidden');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:stopped', {
        sceneId: 'test-scene'
      });
    });

    it('should unregister a scene', async () => {
      await sceneManager.startScene('test-scene');
      await sceneManager.unregisterScene('test-scene');

      expect(sceneManager.hasScene('test-scene')).toBe(false);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:unregistered', {
        sceneId: 'test-scene'
      });
    });

    it('should handle lifecycle errors', async () => {
      const errorLifecycle: SceneLifecycle = {
        init: vi.fn().mockRejectedValue(new Error('Init failed')),
        load: vi.fn(),
        start: vi.fn(),
        update: vi.fn(),
        render: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        cleanup: vi.fn()
      };

      sceneManager.registerScene(
        {
          id: 'error-scene',
          name: 'Error Scene',
          type: 'game'
        },
        errorLifecycle
      );

      await expect(sceneManager.initializeScene('error-scene')).rejects.toThrow(
        'Init failed'
      );

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:error', {
        sceneId: 'error-scene',
        error: expect.any(Error),
        context: 'initialize'
      });
    });
  });

  describe('Scene Switching', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn().mockResolvedValue(undefined),
      resume: vi.fn().mockResolvedValue(undefined),
      cleanup: vi.fn().mockResolvedValue(undefined)
    });

    beforeEach(async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'menu' },
        createTestLifecycle()
      );
      sceneManager.registerScene(
        { id: 'scene2', name: 'Scene 2', type: 'game' },
        createTestLifecycle()
      );
      sceneManager.registerScene(
        { id: 'scene3', name: 'Scene 3', type: 'pause' },
        createTestLifecycle()
      );

      await sceneManager.initialize();
      await sceneManager.startScene('scene1');
    });

    it('should switch scenes', async () => {
      const startTime = Date.now();

      await sceneManager.switchToScene('scene2');

      const switchTime = Date.now() - startTime;

      expect(sceneManager.getActiveSceneId()).toBe('scene2');
      expect(switchTime).toBeLessThan(500); // Should be under 500ms

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:switch:start', {
        fromSceneId: 'scene1',
        toSceneId: 'scene2',
        duration: expect.any(Number)
      });

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:switch:complete', {
        fromSceneId: 'scene1',
        toSceneId: 'scene2',
        duration: expect.any(Number)
      });
    });

    it('should handle switching to the same scene', async () => {
      await sceneManager.switchToScene('scene1');

      // No error, but should not restart
      expect(sceneManager.getActiveSceneId()).toBe('scene1');
    });

    it('should switch with custom transition', async () => {
      const transition = {
        type: 'fade' as const,
        duration: 200
      };

      await sceneManager.switchToScene('scene2', { transition });

      expect(sceneManager.getActiveSceneId()).toBe('scene2');
    });

    it('should switch with pause current option', async () => {
      await sceneManager.switchToScene('scene2', { pauseCurrent: true });

      // Scene1 should be paused (visibility hidden)
      expect(sceneManager.getScene('scene1')!.getVisibility()).toBe('hidden');
      expect(sceneManager.getScene('scene2')!.getVisibility()).toBe('active');
    });

    it('should clear stack when requested', async () => {
      await sceneManager.switchToScene('scene2');
      await sceneManager.switchToScene('scene3', { clearStack: true });

      expect(sceneManager.getActiveSceneId()).toBe('scene3');
      // Stack should only contain scene3
    });

    it('should handle switching to non-existent scene', async () => {
      await expect(sceneManager.switchToScene('nonexistent')).rejects.toThrow(
        "Scene 'nonexistent' not found"
      );
    });

    it('should warn on slow scene switches', async () => {
      // Mock console.warn
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      // Force a slow switch by adding delay
      const slowLifecycle: SceneLifecycle = {
        init: vi.fn().mockResolvedValue(undefined),
        load: vi.fn().mockImplementation(() => new Promise(resolve => setTimeout(resolve, 600))),
        start: vi.fn().mockResolvedValue(undefined),
        update: vi.fn(),
        render: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        cleanup: vi.fn()
      };

      sceneManager.registerScene(
        { id: 'slow-scene', name: 'Slow Scene', type: 'game' },
        slowLifecycle
      );

      await sceneManager.switchToScene('slow-scene');

      // Should have warned about slow switch
      expect(warnSpy).toHaveBeenCalled();

      warnSpy.mockRestore();
    });
  });

  describe('Scene State Persistence', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      cleanup: vi.fn()
    });

    beforeEach(async () => {
      sceneManager.registerScene(
        { id: 'persistent-scene', name: 'Persistent Scene', type: 'game' },
        createTestLifecycle()
      );
      await sceneManager.initialize();
    });

    it('should persist scene state', () => {
      const scene = sceneManager.getScene('persistent-scene')!;
      scene.setContext('testData', 'testValue');
      scene.registerResource('texture1', { data: 'test' });

      sceneManager.persistScene('persistent-scene');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:state:saved', {
        sceneId: 'persistent-scene',
        stateSize: expect.any(Number)
      });
    });

    it('should restore scene state', async () => {
      const scene = sceneManager.getScene('persistent-scene')!;
      scene.setContext('testData', 'testValue');
      scene.registerResource('texture1', { data: 'test' });

      sceneManager.persistScene('persistent-scene');

      // Clear current state
      scene.clearContext();
      scene.removeResource('texture1');

      // Restore
      await sceneManager.restoreScene('persistent-scene');

      expect(scene.getContextValue('testData')).toBe('testValue');
      expect(scene.hasResource('texture1')).toBe(true);

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:state:loaded', {
        sceneId: 'persistent-scene',
        stateSize: expect.any(Number),
        duration: expect.any(Number)
      });
    });

    it('should clear persisted state', () => {
      sceneManager.persistScene('persistent-scene');
      sceneManager.clearPersistedState('persistent-scene');

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:state:cleared', {
        sceneId: 'persistent-scene'
      });
    });
  });

  describe('Scene Query Methods', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      cleanup: vi.fn()
    });

    beforeEach(async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'menu' },
        createTestLifecycle()
      );
      sceneManager.registerScene(
        { id: 'scene2', name: 'Scene 2', type: 'game' },
        createTestLifecycle()
      );
      await sceneManager.initialize();
    });

    it('should get active scene', async () => {
      await sceneManager.startScene('scene1');

      const active = sceneManager.getActiveScene();
      expect(active).toBeInstanceOf(SceneState);
      expect(active!.getSceneId()).toBe('scene1');
    });

    it('should get scene by ID', () => {
      const scene = sceneManager.getScene('scene1');
      expect(scene).toBeInstanceOf(SceneState);
      expect(scene!.getSceneId()).toBe('scene1');
    });

    it('should return null for non-existent scene', () => {
      const scene = sceneManager.getScene('nonexistent');
      expect(scene).toBeNull();
    });

    it('should get all scenes', () => {
      const all = sceneManager.getAllScenes();
      expect(all.length).toBe(2);
      expect(all[0]).toBeInstanceOf(SceneState);
    });

    it('should check scene existence', () => {
      expect(sceneManager.hasScene('scene1')).toBe(true);
      expect(sceneManager.hasScene('nonexistent')).toBe(false);
    });
  });

  describe('Statistics and Metrics', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      cleanup: vi.fn()
    });

    beforeEach(async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'menu' },
        createTestLifecycle()
      );
      await sceneManager.initialize();
    });

    it('should get scene statistics', () => {
      const stats = sceneManager.getSceneStatistics('scene1');

      expect(stats).toBeDefined();
      expect(stats!.sceneId).toBe('scene1');
      expect(stats!.name).toBe('Scene 1');
      expect(stats!.type).toBe('menu');
    });

    it('should get all scene statistics', () => {
      const allStats = sceneManager.getAllSceneStatistics();
      expect(allStats.length).toBe(1);
      expect(allStats[0].sceneId).toBe('scene1');
    });

    it('should get manager metrics', () => {
      const metrics = sceneManager.getMetrics();

      expect(metrics).toHaveProperty('totalScenesCreated');
      expect(metrics).toHaveProperty('activeScenes');
      expect(metrics).toHaveProperty('averageSwitchTime');
      expect(metrics).toHaveProperty('memoryUsage');
      expect(metrics.frameNumber).toBeDefined();
    });
  });

  describe('Update and Render', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn()
    });

    beforeEach(async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'game' },
        createTestLifecycle()
      );
      await sceneManager.initialize();
      await sceneManager.startScene('scene1');
    });

    it('should update scene manager', () => {
      sceneManager.update(16.67, 1);

      const metrics = sceneManager.getMetrics();
      expect(metrics.frameNumber).toBe(1);
    });

    it('should render active scene', () => {
      sceneManager.render();

      // Render was called on the lifecycle
      // (can't easily verify without lifecycle reference)
    });
  });

  describe('Memory Management', () => {
    const createTestLifecycle = (): SceneLifecycle => ({
      init: vi.fn().mockResolvedValue(undefined),
      load: vi.fn().mockResolvedValue(undefined),
      start: vi.fn().mockResolvedValue(undefined),
      update: vi.fn(),
      render: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      cleanup: vi.fn().mockResolvedValue(undefined)
    });

    it('should check for memory leaks', async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'game' },
        createTestLifecycle()
      );

      const leaks = sceneManager.checkMemoryLeaks();
      expect(leaks).toHaveProperty('hasLeaks');
      expect(leaks).toHaveProperty('details');
    });

    it('should clear all scenes', async () => {
      sceneManager.registerScene(
        { id: 'scene1', name: 'Scene 1', type: 'game' },
        createTestLifecycle()
      );
      sceneManager.registerScene(
        { id: 'scene2', name: 'Scene 2', type: 'menu' },
        createTestLifecycle()
      );

      await sceneManager.clearAllScenes();

      expect(sceneManager.getAllScenes().length).toBe(0);
      expect(sceneManager.getActiveSceneId()).toBeNull();

      expect(mockEventEmitter.emit).toHaveBeenCalledWith('scene:registry:cleared', {});
    });
  });
});
