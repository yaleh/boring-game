/**
 * Asset Registry - Tracks and manages all game assets
 * Maintains asset metadata, load state, and dependencies
 */

import type {
  Asset,
  AssetRegistryEntry,
  AssetLoadState,
  AssetProgress,
  LoadOptions,
  DependencyNode,
  AssetDependency
} from './types.js';

export class AssetRegistry {
  private assets: Map<string, AssetRegistryEntry> = new Map();
  private dependencyGraph: Map<string, DependencyNode> = new Map();
  private loadQueue: string[] = [];
  private loading: Set<string> = new Set();
  private loaded: Set<string> = new Set();
  private errors: Map<string, Error> = new Map();

  /**
   * Register an asset
   */
  register(asset: Asset, options: LoadOptions = {}): void {
    if (this.assets.has(asset.id)) {
      throw new Error(`Asset with ID '${asset.id}' already registered`);
    }

    const entry: AssetRegistryEntry = {
      asset,
      state: AssetLoadState.UNLOADED,
      loadOptions: {
        priority: 2, // Default to NORMAL
        strategy: 'asynchronous' as const,
        cache: true,
        ...options
      },
      dependencies: options.dependencies ?? [],
      loadCount: 0
    };

    this.assets.set(asset.id, entry);

    // Build dependency graph
    this.buildDependencyNode(asset.id, entry.dependencies);
  }

  /**
   * Unregister an asset
   */
  unregister(assetId: string): void {
    this.assets.delete(assetId);
    this.dependencyGraph.delete(assetId);
    this.loadQueue = this.loadQueue.filter(id => id !== assetId);
    this.loading.delete(assetId);
    this.loaded.delete(assetId);
    this.errors.delete(assetId);
  }

  /**
   * Get an asset entry
   */
  get(assetId: string): AssetRegistryEntry | undefined {
    return this.assets.get(assetId);
  }

  /**
   * Get all registered assets
   */
  getAll(): Map<string, AssetRegistryEntry> {
    return new Map(this.assets);
  }

  /**
   * Get assets by type
   */
  getByType(type: Asset['type']): Asset[] {
    return Array.from(this.assets.values())
      .filter(entry => entry.asset.type === type)
      .map(entry => entry.asset);
  }

  /**
   * Update asset state
   */
  updateState(
    assetId: string,
    state: AssetLoadState,
    data?: unknown,
    progress?: AssetProgress
  ): void {
    const entry = this.assets.get(assetId);
    if (!entry) {
      throw new Error(`Asset '${assetId}' not found`);
    }

    entry.state = state;
    entry.progress = progress;

    if (state === AssetLoadState.LOADED && data !== undefined) {
      entry.data = data;
      entry.lastLoaded = Date.now();
    }

    // Update loading sets
    if (state === AssetLoadState.LOADING) {
      this.loading.add(assetId);
      this.loaded.delete(assetId);
    } else if (state === AssetLoadState.LOADED) {
      this.loading.delete(assetId);
      this.loaded.add(assetId);
    } else if (state === AssetLoadState.ERROR) {
      this.loading.delete(assetId);
      this.loaded.delete(assetId);
    }
  }

  /**
   * Mark asset as error
   */
  markError(assetId: string, error: Error): void {
    const entry = this.assets.get(assetId);
    if (!entry) {
      throw new Error(`Asset '${assetId}' not found`);
    }

    entry.state = AssetLoadState.ERROR;
    entry.error = error;
    this.errors.set(assetId, error);
    this.loading.delete(assetId);
  }

  /**
   * Check if asset is loaded
   */
  isLoaded(assetId: string): boolean {
    return this.loaded.has(assetId);
  }

  /**
   * Check if asset is loading
   */
  isLoading(assetId: string): boolean {
    return this.loading.has(assetId);
  }

  /**
   * Get load state
   */
  getState(assetId: string): AssetLoadState | undefined {
    return this.assets.get(assetId)?.state;
  }

  /**
   * Get all loaded assets
   */
  getLoaded(): string[] {
    return Array.from(this.loaded);
  }

  /**
   * Get all loading assets
   */
  getLoading(): string[] {
    return Array.from(this.loading);
  }

  /**
   * Get all errors
   */
  getErrors(): Map<string, Error> {
    return new Map(this.errors);
  }

  /**
   * Add to load queue
   */
  enqueue(assetId: string, priority: number = 2): void {
    if (!this.assets.has(assetId)) {
      throw new Error(`Asset '${assetId}' not registered`);
    }

    // Insert based on priority (lower number = higher priority)
    const insertIndex = this.loadQueue.findIndex(id => {
      const entry = this.assets.get(id);
      const entryPriority = entry?.loadOptions.priority ?? 2;
      return entryPriority > priority;
    });

    if (insertIndex === -1) {
      this.loadQueue.push(assetId);
    } else {
      this.loadQueue.splice(insertIndex, 0, assetId);
    }
  }

  /**
   * Remove from load queue
   */
  dequeue(assetId: string): void {
    this.loadQueue = this.loadQueue.filter(id => id !== assetId);
  }

  /**
   * Get next asset from queue
   */
  nextFromQueue(): string | undefined {
    while (this.loadQueue.length > 0) {
      const assetId = this.loadQueue.shift()!;
      const entry = this.assets.get(assetId);

      if (!entry) {
        continue; // Asset was unregistered
      }

      // Check if already loaded or loading
      if (this.loaded.has(assetId) || this.loading.has(assetId)) {
        continue;
      }

      return assetId;
    }

    return undefined;
  }

  /**
   * Check if queue has assets
   */
  hasQueued(): boolean {
    return this.loadQueue.length > 0;
  }

  /**
   * Clear load queue
   */
  clearQueue(): void {
    this.loadQueue = [];
  }

  /**
   * Get dependencies for an asset
   */
  getDependencies(assetId: string): AssetDependency[] {
    return this.dependencyGraph.get(assetId)?.dependencies ?? [];
  }

  /**
   * Get dependents for an asset
   */
  getDependents(assetId: string): string[] {
    return this.dependencyGraph.get(assetId)?.dependents ?? [];
  }

  /**
   * Check if dependencies are met
   */
  areDependenciesMet(assetId: string): boolean {
    const dependencies = this.getDependencies(assetId);
    return dependencies.every(dep => {
      if (!dep.required) {
        return true;
      }
      return this.isLoaded(dep.assetId);
    });
  }

  /**
   * Get assets with unmet dependencies
   */
  getAssetsWithUnmetDependencies(): string[] {
    return Array.from(this.assets.keys()).filter(
      id => !this.areDependenciesMet(id)
    );
  }

  /**
   * Increment load count
   */
  incrementLoadCount(assetId: string): void {
    const entry = this.assets.get(assetId);
    if (entry) {
      entry.loadCount++;
    }
  }

  /**
   * Reset asset
   */
  reset(assetId: string): void {
    const entry = this.assets.get(assetId);
    if (entry) {
      entry.state = AssetLoadState.UNLOADED;
      entry.data = undefined;
      entry.error = undefined;
      entry.progress = undefined;
      this.loaded.delete(assetId);
      this.loading.delete(assetId);
      this.errors.delete(assetId);
    }
  }

  /**
   * Clear all assets
   */
  clear(): void {
    this.assets.clear();
    this.dependencyGraph.clear();
    this.loadQueue = [];
    this.loading.clear();
    this.loaded.clear();
    this.errors.clear();
  }

  /**
   * Get statistics
   */
  getStats(): {
    total: number;
    loaded: number;
    loading: number;
    error: number;
    unloaded: number;
  } {
    const total = this.assets.size;
    let loaded = 0;
    let loading = 0;
    let error = 0;

    for (const entry of this.assets.values()) {
      switch (entry.state) {
        case AssetLoadState.LOADED:
          loaded++;
          break;
        case AssetLoadState.LOADING:
          loading++;
          break;
        case AssetLoadState.ERROR:
          error++;
          break;
      }
    }

    const unloaded = total - loaded - loading - error;

    return { total, loaded, loading, error, unloaded };
  }

  /**
   * Build dependency node
   */
  private buildDependencyNode(
    assetId: string,
    dependencies: AssetDependency[]
  ): void {
    // Create or update node
    const node: DependencyNode = {
      assetId,
      dependencies: [...dependencies],
      dependents: [],
      loadOrder: 0,
      priority: this.assets.get(assetId)?.loadOptions.priority ?? 2
    };

    this.dependencyGraph.set(assetId, node);

    // Update dependents for each dependency
    for (const dep of dependencies) {
      const depNode = this.dependencyGraph.get(dep.assetId);
      if (depNode) {
        if (!depNode.dependents.includes(assetId)) {
          depNode.dependents.push(assetId);
        }
      }
    }
  }
}
