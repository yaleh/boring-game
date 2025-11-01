/**
 * SceneState - Manages scene data, entities, and resources
 * Handles entity registration, resource tracking, and state persistence
 */

import type {
  SceneData,
  SceneEntity,
  SceneVisibility,
  TransitionState,
  PersistedSceneState,
  SceneContext
} from './types.js';

export class SceneState {
  private scene: SceneData;
  private entityMap = new Map<string, SceneEntity>();
  private resourceMap = new Map<string, any>();
  private eventHistory: Array<{ type: string; timestamp: number; data?: any }> = [];
  private lastUpdateTime = 0;
  private updateCount = 0;

  constructor(
    sceneId: string,
    sceneName: string,
    sceneType: string,
    options: {
      priority?: number;
      parentSceneId?: string;
      metadata?: Record<string, any>;
    } = {}
  ) {
    this.scene = {
      id: sceneId,
      name: sceneName,
      type: sceneType as any,
      entities: new Map(),
      resources: new Map(),
      visibility: 'hidden',
      isInitialized: false,
      isLoaded: false,
      isActive: false,
      context: {},
      priority: options.priority ?? 50,
      transitionState: 'idle',
      parentSceneId: options.parentSceneId,
      childSceneIds: [],
      metadata: options.metadata
    };
  }

  /**
   * Get scene data
   */
  getScene(): SceneData {
    return this.scene;
  }

  /**
   * Get scene ID
   */
  getSceneId(): string {
    return this.scene.id;
  }

  /**
   * Get scene name
   */
  getSceneName(): string {
    return this.scene.name;
  }

  /**
   * Get scene type
   */
  getSceneType(): string {
    return this.scene.type;
  }

  /**
   * Get visibility state
   */
  getVisibility(): SceneVisibility {
    return this.scene.visibility;
  }

  /**
   * Set visibility state
   */
  setVisibility(visibility: SceneVisibility): void {
    this.scene.visibility = visibility;
    this.logEvent('visibility-changed', { visibility });
  }

  /**
   * Get transition state
   */
  getTransitionState(): TransitionState {
    return this.scene.transitionState;
  }

  /**
   * Set transition state
   */
  setTransitionState(state: TransitionState): void {
    this.scene.transitionState = state;
    this.logEvent('transition-state-changed', { state });
  }

  /**
   * Check if scene is initialized
   */
  isInitialized(): boolean {
    return this.scene.isInitialized;
  }

  /**
   * Mark scene as initialized
   */
  setInitialized(initialized: boolean): void {
    this.scene.isInitialized = initialized;
    this.logEvent('initialized', { initialized });
  }

  /**
   * Check if scene is loaded
   */
  isLoaded(): boolean {
    return this.scene.isLoaded;
  }

  /**
   * Mark scene as loaded
   */
  setLoaded(loaded: boolean): void {
    this.scene.isLoaded = loaded;
    this.logEvent('loaded', { loaded });
  }

  /**
   * Check if scene is active
   */
  isActive(): boolean {
    return this.scene.isActive;
  }

  /**
   * Set scene active state
   */
  setActive(active: boolean): void {
    this.scene.isActive = active;
    this.logEvent('active-changed', { active });
  }

  /**
   * Get priority
   */
  getPriority(): number {
    return this.scene.priority;
  }

  /**
   * Set priority
   */
  setPriority(priority: number): void {
    this.scene.priority = priority;
    this.logEvent('priority-changed', { priority });
  }

  /**
   * Get parent scene ID
   */
  getParentSceneId(): string | undefined {
    return this.scene.parentSceneId;
  }

  /**
   * Set parent scene ID
   */
  setParentSceneId(parentId?: string): void {
    this.scene.parentSceneId = parentId;
    this.logEvent('parent-scene-changed', { parentId });
  }

  /**
   * Get child scene IDs
   */
  getChildSceneIds(): string[] {
    return [...this.scene.childSceneIds];
  }

  /**
   * Add child scene
   */
  addChildScene(childId: string): void {
    if (!this.scene.childSceneIds.includes(childId)) {
      this.scene.childSceneIds.push(childId);
      this.logEvent('child-scene-added', { childId });
    }
  }

  /**
   * Remove child scene
   */
  removeChildScene(childId: string): void {
    const index = this.scene.childSceneIds.indexOf(childId);
    if (index >= 0) {
      this.scene.childSceneIds.splice(index, 1);
      this.logEvent('child-scene-removed', { childId });
    }
  }

  /**
   * Get context data
   */
  getContext(): Record<string, any> {
    return this.scene.context || {};
  }

  /**
   * Set context data
   */
  setContext(key: string, value: any): void {
    if (!this.scene.context) {
      this.scene.context = {};
    }
    this.scene.context[key] = value;
    this.logEvent('context-updated', { key, value });
  }

  /**
   * Get context value
   */
  getContextValue<T>(key: string): T | undefined {
    return this.scene.context?.[key] as T | undefined;
  }

  /**
   * Clear context
   */
  clearContext(): void {
    this.scene.context = {};
    this.logEvent('context-cleared', {});
  }

  /**
   * Get metadata
   */
  getMetadata(): Record<string, any> {
    return this.scene.metadata || {};
  }

  /**
   * Set metadata
   */
  setMetadata(key: string, value: any): void {
    if (!this.scene.metadata) {
      this.scene.metadata = {};
    }
    this.scene.metadata[key] = value;
  }

  /**
   * ========== Entity Management ==========
   */

  /**
   * Register an entity
   */
  registerEntity(entity: SceneEntity): void {
    this.entityMap.set(entity.id, entity);
    this.scene.entities.set(entity.id, entity);
    this.logEvent('entity-registered', { entityId: entity.id, entityType: entity.type });
  }

  /**
   * Get entity by ID
   */
  getEntity(entityId: string): SceneEntity | undefined {
    return this.entityMap.get(entityId);
  }

  /**
   * Check if entity exists
   */
  hasEntity(entityId: string): boolean {
    return this.entityMap.has(entityId);
  }

  /**
   * Remove entity
   */
  removeEntity(entityId: string): boolean {
    const removed = this.entityMap.delete(entityId);
    if (removed) {
      this.scene.entities.delete(entityId);
      this.logEvent('entity-removed', { entityId });
    }
    return removed;
  }

  /**
   * Get all entities
   */
  getAllEntities(): SceneEntity[] {
    return Array.from(this.entityMap.values());
  }

  /**
   * Get entities by type
   */
  getEntitiesByType(type: string): SceneEntity[] {
    return Array.from(this.entityMap.values()).filter((e) => e.type === type);
  }

  /**
   * Update entity
   */
  updateEntity(entityId: string, data: Partial<SceneEntity>): boolean {
    const entity = this.entityMap.get(entityId);
    if (!entity) {
      return false;
    }

    Object.assign(entity, data);
    entity.updatedAt = Date.now();
    this.scene.entities.set(entityId, entity);
    this.logEvent('entity-updated', { entityId, data });
    return true;
  }

  /**
   * Activate entity
   */
  activateEntity(entityId: string): boolean {
    return this.updateEntity(entityId, { active: true });
  }

  /**
   * Deactivate entity
   */
  deactivateEntity(entityId: string): boolean {
    return this.updateEntity(entityId, { active: false });
  }

  /**
   * Get entity count
   */
  getEntityCount(): number {
    return this.entityMap.size;
  }

  /**
   * ========== Resource Management ==========
   */

  /**
   * Register a resource
   */
  registerResource(resourceId: string, data: any): void {
    this.resourceMap.set(resourceId, data);
    this.scene.resources.set(resourceId, data);
    this.logEvent('resource-registered', { resourceId });
  }

  /**
   * Get resource
   */
  getResource(resourceId: string): any {
    const resource = this.resourceMap.get(resourceId);
    if (resource) {
      this.logEvent('resource-accessed', { resourceId });
    }
    return resource;
  }

  /**
   * Check if resource exists
   */
  hasResource(resourceId: string): boolean {
    return this.resourceMap.has(resourceId);
  }

  /**
   * Remove resource
   */
  removeResource(resourceId: string): boolean {
    const removed = this.resourceMap.delete(resourceId);
    if (removed) {
      this.scene.resources.delete(resourceId);
      this.logEvent('resource-removed', { resourceId });
    }
    return removed;
  }

  /**
   * Get all resources
   */
  getAllResources(): Map<string, any> {
    return new Map(this.resourceMap);
  }

  /**
   * Get resource count
   */
  getResourceCount(): number {
    return this.resourceMap.size;
  }

  /**
   * ========== State Persistence ==========
   */

  /**
   * Persist scene state
   */
  persistState(): PersistedSceneState {
    const state: PersistedSceneState = {
      sceneId: this.scene.id,
      timestamp: Date.now(),
      data: { ...this.scene.context },
      resources: Array.from(this.resourceMap.entries()).map(([resourceId, data]) => ({
        resourceId,
        data
      })),
      entities: Array.from(this.entityMap.entries()).map(([entityId, entity]) => ({
        entityId,
        data: entity.data
      })),
      metadata: this.scene.metadata
    };

    this.logEvent('state-persisted', { stateSize: JSON.stringify(state).length });
    return state;
  }

  /**
   * Restore scene state
   */
  restoreState(state: PersistedSceneState): void {
    // Clear current state
    this.entityMap.clear();
    this.resourceMap.clear();

    // Restore data
    this.scene.context = { ...state.data };

    // Restore resources
    state.resources.forEach(({ resourceId, data }) => {
      this.resourceMap.set(resourceId, data);
      this.scene.resources.set(resourceId, data);
    });

    // Restore entities
    state.entities.forEach(({ entityId, data: entityData }) => {
      // Handle both formats: {data: {...}} and direct entity data
      const actualData = entityData && typeof entityData === 'object' && 'data' in entityData
        ? (entityData as any).data
        : entityData;

      const components = entityData && typeof entityData === 'object' && 'components' in entityData
        ? (entityData as any).components
        : {};

      const entity: SceneEntity = {
        id: entityId,
        type: (entityData as any).type || 'unknown',
        data: actualData || {},
        components: new Map(Object.entries(components || {})),
        active: (entityData as any).active !== false,
        sceneId: this.scene.id,
        createdAt: (entityData as any).createdAt || Date.now(),
        updatedAt: Date.now()
      };
      this.entityMap.set(entityId, entity);
      this.scene.entities.set(entityId, entity);
    });

    // Restore metadata
    if (state.metadata) {
      this.scene.metadata = { ...state.metadata };
    }

    this.logEvent('state-restored', { stateSize: JSON.stringify(state).length });
  }

  /**
   * ========== Statistics and Metrics ==========
   */

  /**
   * Get scene statistics
   */
  getStatistics() {
    return {
      sceneId: this.scene.id,
      entityCount: this.entityMap.size,
      resourceCount: this.resourceMap.size,
      eventCount: this.eventHistory.length,
      updateCount: this.updateCount,
      lastUpdateTime: this.lastUpdateTime,
      visibility: this.scene.visibility,
      active: this.scene.isActive,
      initialized: this.scene.isInitialized,
      loaded: this.scene.isLoaded
    };
  }

  /**
   * Get memory usage estimate (bytes)
   */
  getMemoryUsage(): number {
    let size = 0;

    // Estimate entity memory
    this.entityMap.forEach((entity) => {
      size += JSON.stringify(entity).length * 2; // UTF-16
    });

    // Estimate resource memory
    this.resourceMap.forEach((resource) => {
      size += JSON.stringify(resource).length * 2;
    });

    // Estimate context memory
    size += JSON.stringify(this.scene.context).length * 2;

    // Estimate event history memory
    size += JSON.stringify(this.eventHistory).length * 2;

    return size;
  }

  /**
   * ========== Lifecycle ==========
   */

  /**
   * Update scene state (called per frame)
   */
  update(deltaTime: number, frameNumber: number): void {
    this.lastUpdateTime = deltaTime;
    this.updateCount++;
    this.logEvent('updated', { deltaTime, frameNumber });
  }

  /**
   * Reset scene state
   */
  reset(): void {
    this.entityMap.clear();
    this.resourceMap.clear();
    this.scene.context = {};
    this.scene.isActive = false;
    this.scene.isInitialized = false;
    this.scene.isLoaded = false;
    this.scene.visibility = 'hidden';
    this.scene.transitionState = 'idle';
    this.scene.childSceneIds = [];
    this.eventHistory = [];
    this.updateCount = 0;
    this.lastUpdateTime = 0;
    this.logEvent('reset', {});
  }

  /**
   * ========== Internal Methods ==========
   */

  /**
   * Log event
   */
  private logEvent(type: string, data?: any): void {
    this.eventHistory.push({
      type,
      timestamp: Date.now(),
      data
    });

    // Keep only last 100 events to prevent memory bloat
    if (this.eventHistory.length > 100) {
      this.eventHistory.shift();
    }
  }

  /**
   * Get event history
   */
  getEventHistory(): Array<{ type: string; timestamp: number; data?: any }> {
    return [...this.eventHistory];
  }

  /**
   * Clear event history
   */
  clearEventHistory(): void {
    this.eventHistory = [];
  }

  /**
   * Check for memory leaks
   */
  checkMemoryLeaks(): { hasLeaks: boolean; details: string[] } {
    const details: string[] = [];
    let hasLeaks = false;

    // Check for entities that haven't been accessed recently
    this.entityMap.forEach((entity) => {
      const age = Date.now() - entity.updatedAt;
      if (age > 60000 && entity.active) { // 1 minute
        details.push(`Entity ${entity.id} has been inactive for ${age}ms`);
      }
    });

    if (details.length > 0) {
      hasLeaks = true;
    }

    return { hasLeaks, details };
  }
}
