/**
 * Preloading System - Priority-based loading with dependency resolution
 * Loads critical game assets before gameplay starts
 */

import type {
  PreloadGroup,
  PreloadProgress,
  PreloadGroupResult,
  AssetDependency,
  LoadResult,
  AssetPriority
} from './types.js';

import {
  AssetPriority as Priority
} from './types.js';

export class PreloadingSystem {
  private groups: Map<string, PreloadGroup> = new Map();
  private progress: Map<string, PreloadProgress> = new Map();
  private activeGroups: Set<string> = new Set();
  private completedGroups: Set<string> = new Set();
  private failedGroups: Set<string> = new Set();

  /**
   * Register a preload group
   */
  registerGroup(group: PreloadGroup): void {
    if (this.groups.has(group.id)) {
      throw new Error(`Preload group '${group.id}' already exists`);
    }

    this.groups.set(group.id, { ...group });
    this.initializeProgress(group.id, group.assets.length);
  }

  /**
   * Unregister a preload group
   */
  unregisterGroup(groupId: string): void {
    this.groups.delete(groupId);
    this.progress.delete(groupId);
    this.activeGroups.delete(groupId);
    this.completedGroups.delete(groupId);
    this.failedGroups.delete(groupId);
  }

  /**
   * Start loading a preload group
   */
  async loadGroup(
    groupId: string,
    loadFn: (assetId: string) => Promise<LoadResult>
  ): Promise<PreloadGroupResult> {
    const group = this.groups.get(groupId);
    if (!group) {
      throw new Error(`Preload group '${groupId}' not found`);
    }

    if (this.activeGroups.has(groupId)) {
      throw new Error(`Preload group '${groupId}' is already loading`);
    }

    this.activeGroups.add(groupId);
    this.updateProgress(groupId, 'initializing', 0, group.assets);

    const startTime = Date.now();
    const results = new Map<string, LoadResult>();
    const errors: Error[] = [];

    try {
      this.updateProgress(groupId, 'resolving-dependencies', 0, group.assets);

      // Resolve dependencies and create load order
      const loadOrder = await this.resolveDependencies(group);

      this.updateProgress(groupId, 'loading', 0, group.assets, loadOrder[0]);

      // Load assets based on strategy
      if (group.parallel) {
        // Load in parallel
        const loadPromises = loadOrder.map(async (assetId) => {
          try {
            const result = await loadFn(assetId);
            results.set(assetId, result);
            this.updateProgress(
              groupId,
              'loading',
              results.size,
              group.assets,
              assetId
            );
            return result;
          } catch (error) {
            const err = error as Error;
            errors.push(err);
            throw err;
          }
        });

        await Promise.allSettled(loadPromises);
      } else {
        // Load sequentially
        for (const assetId of loadOrder) {
          try {
            const result = await loadFn(assetId);
            results.set(assetId, result);
            this.updateProgress(
              groupId,
              'loading',
              results.size,
              group.assets,
              assetId
            );
          } catch (error) {
            const err = error as Error;
            errors.push(err);
            throw err;
          }
        }
      }

      this.updateProgress(groupId, 'complete', group.assets.length, group.assets);
      this.completedGroups.add(groupId);
      this.activeGroups.delete(groupId);

      const duration = Date.now() - startTime;

      return {
        group,
        success: errors.length === 0,
        errors,
        duration,
        results
      };
    } catch (error) {
      const err = error as Error;
      errors.push(err);
      this.failedGroups.add(groupId);
      this.activeGroups.delete(groupId);
      this.updateProgress(groupId, 'error', 0, group.assets, undefined, errors);

      return {
        group,
        success: false,
        errors,
        duration: Date.now() - startTime,
        results
      };
    }
  }

  /**
   * Load multiple groups with priority ordering
   */
  async loadGroups(
    groupIds: string[],
    loadFn: (assetId: string) => Promise<LoadResult>
  ): Promise<Map<string, PreloadGroupResult>> {
    const results = new Map<string, PreloadGroupResult>();

    // Sort groups by priority
    const sortedGroups = groupIds.sort((a, b) => {
      const groupA = this.groups.get(a)!;
      const groupB = this.groups.get(b)!;
      return groupA.priority - groupB.priority;
    });

    // Load groups sequentially or in parallel based on configuration
    // For critical groups, load sequentially to avoid bandwidth contention
    // For non-critical groups, can load in parallel

    for (const groupId of sortedGroups) {
      const group = this.groups.get(groupId)!;

      if (group.priority === Priority.CRITICAL || group.priority === Priority.HIGH) {
        // Load high priority groups sequentially
        const result = await this.loadGroup(groupId, loadFn);
        results.set(groupId, result);
      } else {
        // Load lower priority groups in the background
        // We'll implement background loading separately
        const result = await this.loadGroup(groupId, loadFn);
        results.set(groupId, result);
      }
    }

    return results;
  }

  /**
   * Get progress for a group
   */
  getProgress(groupId: string): PreloadProgress | undefined {
    return this.progress.get(groupId);
  }

  /**
   * Get all group progress
   */
  getAllProgress(): Map<string, PreloadProgress> {
    return new Map(this.progress);
  }

  /**
   * Check if group is active
   */
  isActive(groupId: string): boolean {
    return this.activeGroups.has(groupId);
  }

  /**
   * Check if group is completed
   */
  isCompleted(groupId: string): boolean {
    return this.completedGroups.has(groupId);
  }

  /**
   * Check if group failed
   */
  hasFailed(groupId: string): boolean {
    return this.failedGroups.has(groupId);
  }

  /**
   * Get all registered groups
   */
  getGroups(): Map<string, PreloadGroup> {
    return new Map(this.groups);
  }

  /**
   * Get overall progress across all groups
   */
  getOverallProgress(): {
    totalGroups: number;
    activeGroups: number;
    completedGroups: number;
    failedGroups: number;
    overallPercentage: number;
  } {
    const totalGroups = this.groups.size;
    const activeGroups = this.activeGroups.size;
    const completedGroups = this.completedGroups.size;
    const failedGroups = this.failedGroups.size;

    // Calculate overall percentage
    let totalAssets = 0;
    let loadedAssets = 0;

    for (const [groupId, group] of this.groups) {
      totalAssets += group.assets.length;
      const progress = this.progress.get(groupId);
      if (progress) {
        loadedAssets += progress.loadedAssets;
      }
    }

    const overallPercentage = totalAssets > 0
      ? (loadedAssets / totalAssets) * 100
      : 0;

    return {
      totalGroups,
      activeGroups,
      completedGroups,
      failedGroups,
      overallPercentage
    };
  }

  /**
   * Cancel a loading group
   */
  cancel(groupId: string): void {
    if (this.activeGroups.has(groupId)) {
      this.activeGroups.delete(groupId);
      this.failedGroups.add(groupId);
      const progress = this.progress.get(groupId);
      if (progress) {
        progress.stage = 'error';
        progress.errors.push(new Error('Group loading cancelled'));
      }
    }
  }

  /**
   * Clear all groups
   */
  clear(): void {
    this.groups.clear();
    this.progress.clear();
    this.activeGroups.clear();
    this.completedGroups.clear();
    this.failedGroups.clear();
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalGroups: number;
    activeGroups: number;
    completedGroups: number;
    failedGroups: number;
    totalAssets: number;
    loadedAssets: number;
    failedAssets: number;
  } {
    let totalAssets = 0;
    let loadedAssets = 0;
    let failedAssets = 0;

    for (const progress of this.progress.values()) {
      totalAssets += progress.totalAssets;
      loadedAssets += progress.loadedAssets;
      failedAssets += progress.failedAssets;
    }

    return {
      totalGroups: this.groups.size,
      activeGroups: this.activeGroups.size,
      completedGroups: this.completedGroups.size,
      failedGroups: this.failedGroups.size,
      totalAssets,
      loadedAssets,
      failedAssets
    };
  }

  /**
   * Initialize progress tracking for a group
   */
  private initializeProgress(groupId: string, totalAssets: number): void {
    this.progress.set(groupId, {
      groupId,
      totalAssets,
      loadedAssets: 0,
      failedAssets: 0,
      stage: 'initializing',
      errors: [],
      startTime: Date.now()
    });
  }

  /**
   * Update progress for a group
   */
  private updateProgress(
    groupId: string,
    stage: PreloadProgress['stage'],
    loadedAssets: number,
    allAssets: string[],
    currentAsset?: string,
    errors?: Error[]
  ): void {
    const progress = this.progress.get(groupId);
    if (!progress) {
      return;
    }

    progress.stage = stage;
    progress.loadedAssets = loadedAssets;
    progress.failedAssets = errors?.length ?? 0;
    progress.currentAsset = currentAsset;
    progress.errors = errors ?? [];

    // Estimate time remaining
    const elapsed = Date.now() - progress.startTime;
    if (progress.loadedAssets > 0 && progress.loadedAssets < progress.totalAssets) {
      const avgTimePerAsset = elapsed / progress.loadedAssets;
      const remaining = progress.totalAssets - progress.loadedAssets;
      progress.estimatedTimeRemaining = avgTimePerAsset * remaining;
    }
  }

  /**
   * Resolve dependencies and determine load order
   */
  private async resolveDependencies(group: PreloadGroup): Promise<string[]> {
    // Kahn's algorithm for topological sort
    const assetIds = [...group.assets];
    const dependencies = new Map<string, Set<string>>();

    // Build dependency map
    for (const dep of group.dependencies) {
      if (!dependencies.has(dep.assetId)) {
        dependencies.set(dep.assetId, new Set());
      }
      if (dep.loadAfter) {
        for (const parentId of dep.loadAfter) {
          dependencies.get(dep.assetId)!.add(parentId);
        }
      }
    }

    // Topological sort
    const result: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (assetId: string): void => {
      if (visited.has(assetId)) {
        return;
      }

      if (visiting.has(assetId)) {
        throw new Error(`Circular dependency detected for asset '${assetId}'`);
      }

      visiting.add(assetId);

      // Visit dependencies first
      const deps = dependencies.get(assetId);
      if (deps) {
        for (const depId of deps) {
          visit(depId);
        }
      }

      visiting.delete(assetId);
      visited.add(assetId);
      result.push(assetId);
    };

    // Visit all assets
    for (const assetId of assetIds) {
      if (!visited.has(assetId)) {
        visit(assetId);
      }
    }

    return result;
  }

  /**
   * Calculate estimated load time for a group
   */
  estimateLoadTime(groupId: string, avgLoadTime = 100): number {
    const group = this.groups.get(groupId);
    if (!group) {
      return 0;
    }

    const assetCount = group.assets.length;

    if (group.parallel) {
      // Parallel loading - estimate based on bandwidth and network
      // For simplicity, assume 3 parallel connections
      const parallelFactor = Math.min(3, assetCount);
      return (assetCount / parallelFactor) * avgLoadTime;
    }

    // Sequential loading
    return assetCount * avgLoadTime;
  }
}
