/**
 * SceneState Tests
 * Comprehensive test suite for SceneState class
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { SceneState } from '../SceneState.js';

describe('SceneState', () => {
  let sceneState: SceneState;

  beforeEach(() => {
    sceneState = new SceneState('test-scene', 'Test Scene', 'game', {
      priority: 50,
      metadata: { version: '1.0.0' }
    });
  });

  describe('Initialization', () => {
    it('should create scene state with correct properties', () => {
      expect(sceneState.getSceneId()).toBe('test-scene');
      expect(sceneState.getSceneName()).toBe('Test Scene');
      expect(sceneState.getSceneType()).toBe('game');
      expect(sceneState.getPriority()).toBe(50);
      expect(sceneState.isInitialized()).toBe(false);
      expect(sceneState.isLoaded()).toBe(false);
      expect(sceneState.isActive()).toBe(false);
      expect(sceneState.getVisibility()).toBe('hidden');
      expect(sceneState.getTransitionState()).toBe('idle');
    });

    it('should handle parent scene relationships', () => {
      sceneState.setParentSceneId('parent-scene');
      expect(sceneState.getParentSceneId()).toBe('parent-scene');

      sceneState.setParentSceneId();
      expect(sceneState.getParentSceneId()).toBeUndefined();
    });

    it('should handle child scene relationships', () => {
      sceneState.addChildScene('child-1');
      expect(sceneState.getChildSceneIds()).toEqual(['child-1']);

      sceneState.addChildScene('child-2');
      expect(sceneState.getChildSceneIds()).toEqual(['child-1', 'child-2']);

      sceneState.removeChildScene('child-1');
      expect(sceneState.getChildSceneIds()).toEqual(['child-2']);
    });

    it('should handle context data', () => {
      sceneState.setContext('key1', 'value1');
      expect(sceneState.getContextValue('key1')).toBe('value1');
      expect(sceneState.getContext().key1).toBe('value1');

      sceneState.clearContext();
      expect(sceneState.getContext()).toEqual({});
    });

    it('should handle metadata', () => {
      sceneState.setMetadata('version', '2.0.0');
      expect(sceneState.getMetadata().version).toBe('2.0.0');
    });
  });

  describe('Entity Management', () => {
    beforeEach(() => {
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: { x: 0, y: 0 },
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    it('should register entities', () => {
      expect(sceneState.hasEntity('entity1')).toBe(true);
      expect(sceneState.getEntityCount()).toBe(1);
    });

    it('should get entities', () => {
      const entity = sceneState.getEntity('entity1');
      expect(entity).toBeDefined();
      expect(entity!.id).toBe('entity1');
      expect(entity!.type).toBe('sprite');
    });

    it('should filter entities by type', () => {
      sceneState.registerEntity({
        id: 'entity2',
        type: 'audio',
        data: {},
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      const sprites = sceneState.getEntitiesByType('sprite');
      const audio = sceneState.getEntitiesByType('audio');

      expect(sprites.length).toBe(1);
      expect(sprites[0].id).toBe('entity1');
      expect(audio.length).toBe(1);
      expect(audio[0].id).toBe('entity2');
    });

    it('should update entities', () => {
      const updated = sceneState.updateEntity('entity1', {
        data: { x: 100, y: 200 }
      });

      expect(updated).toBe(true);
      const entity = sceneState.getEntity('entity1');
      expect(entity!.data.x).toBe(100);
      expect(entity!.data.y).toBe(200);
    });

    it('should activate and deactivate entities', () => {
      sceneState.deactivateEntity('entity1');
      let entity = sceneState.getEntity('entity1');
      expect(entity!.active).toBe(false);

      sceneState.activateEntity('entity1');
      entity = sceneState.getEntity('entity1');
      expect(entity!.active).toBe(true);
    });

    it('should remove entities', () => {
      const removed = sceneState.removeEntity('entity1');
      expect(removed).toBe(true);
      expect(sceneState.hasEntity('entity1')).toBe(false);
      expect(sceneState.getEntityCount()).toBe(0);
    });

    it('should get all entities', () => {
      sceneState.registerEntity({
        id: 'entity2',
        type: 'sprite',
        data: {},
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      const all = sceneState.getAllEntities();
      expect(all.length).toBe(2);
    });
  });

  describe('Resource Management', () => {
    it('should register and retrieve resources', () => {
      sceneState.registerResource('texture1', { src: 'image.png', width: 100 });
      expect(sceneState.hasResource('texture1')).toBe(true);

      const resource = sceneState.getResource('texture1');
      expect(resource.src).toBe('image.png');
      expect(resource.width).toBe(100);
    });

    it('should remove resources', () => {
      sceneState.registerResource('texture1', {});
      const removed = sceneState.removeResource('texture1');

      expect(removed).toBe(true);
      expect(sceneState.hasResource('texture1')).toBe(false);
    });

    it('should count resources', () => {
      sceneState.registerResource('resource1', {});
      sceneState.registerResource('resource2', {});
      sceneState.registerResource('resource3', {});

      expect(sceneState.getResourceCount()).toBe(3);
    });

    it('should get all resources', () => {
      sceneState.registerResource('resource1', { data: 'value1' });
      sceneState.registerResource('resource2', { data: 'value2' });

      const all = sceneState.getAllResources();
      expect(all.size).toBe(2);
      expect(all.get('resource1').data).toBe('value1');
      expect(all.get('resource2').data).toBe('value2');
    });
  });

  describe('State Persistence', () => {
    beforeEach(() => {
      sceneState.setContext('playerName', 'John');
      sceneState.registerResource('texture1', { data: 'test' });
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: { x: 10, y: 20 },
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    });

    it('should persist state', () => {
      const state = sceneState.persistState();

      expect(state.sceneId).toBe('test-scene');
      expect(state.data.playerName).toBe('John');
      expect(state.resources.length).toBe(1);
      expect(state.entities.length).toBe(1);
    });

    it('should restore state', () => {
      const state = sceneState.persistState();

      // Clear current state
      sceneState.clearContext();
      sceneState.removeResource('texture1');
      sceneState.removeEntity('entity1');

      // Restore state
      sceneState.restoreState(state);

      expect(sceneState.getContextValue('playerName')).toBe('John');
      expect(sceneState.hasResource('texture1')).toBe(true);
      expect(sceneState.hasEntity('entity1')).toBe(true);

      const entity = sceneState.getEntity('entity1');
      expect(entity!.data.x).toBe(10);
      expect(entity!.data.y).toBe(20);
    });
  });

  describe('Statistics and Metrics', () => {
    it('should track statistics', () => {
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: {},
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      sceneState.registerResource('resource1', {});

      const stats = sceneState.getStatistics();

      expect(stats.sceneId).toBe('test-scene');
      expect(stats.entityCount).toBe(1);
      expect(stats.resourceCount).toBe(1);
    });

    it('should estimate memory usage', () => {
      sceneState.registerResource('texture1', { data: 'x'.repeat(1000) });
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: { x: 0, y: 0 },
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      const memoryUsage = sceneState.getMemoryUsage();
      expect(memoryUsage).toBeGreaterThan(0);
    });
  });

  describe('Lifecycle', () => {
    it('should update scene state', () => {
      sceneState.update(16.67, 1);

      const stats = sceneState.getStatistics();
      expect(stats.updateCount).toBe(1);
    });

    it('should reset scene state', () => {
      sceneState.setContext('key', 'value');
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: {},
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      sceneState.reset();

      expect(sceneState.getContext()).toEqual({});
      expect(sceneState.getEntityCount()).toBe(0);
      expect(sceneState.isActive()).toBe(false);
      expect(sceneState.isInitialized()).toBe(false);
    });

    it('should track event history', () => {
      sceneState.setContext('key', 'value');

      const history = sceneState.getEventHistory();
      expect(history.length).toBeGreaterThan(0);
      expect(history.some((e) => e.type === 'context-updated')).toBe(true);

      sceneState.clearEventHistory();
      expect(sceneState.getEventHistory().length).toBe(0);
    });
  });

  describe('Memory Leak Detection', () => {
    it('should detect inactive entities', () => {
      sceneState.registerEntity({
        id: 'entity1',
        type: 'sprite',
        data: {},
        components: new Map(),
        active: true,
        sceneId: 'test-scene',
        createdAt: Date.now(),
        updatedAt: Date.now() - 120000 // 2 minutes ago
      });

      const result = sceneState.checkMemoryLeaks();
      expect(result.hasLeaks).toBe(true);
      expect(result.details.length).toBeGreaterThan(0);
    });
  });
});
