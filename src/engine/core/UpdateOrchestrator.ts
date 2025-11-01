/**
 * Update Orchestrator - Manages system updates with priority-based scheduling
 * Handles dependency resolution, error recovery, and organized update cycles
 */

import type {
  RegisteredSystem,
  SystemUpdateFn,
  SystemUpdateData,
  GameLoopEventData
} from './GameLoopTypes';
import type { EventEmitter } from './EventEmitter';

export class UpdateOrchestrator {
  private systems = new Map<string, RegisteredSystem>();
  private updateOrder: string[] = [];
  private isDirty = false;

  constructor(private eventEmitter: EventEmitter) {}

  /**
   * Add a system to the update orchestrator
   */
  addSystem(
    id: string,
    priority: number,
    updateFn: SystemUpdateFn,
    options?: {
      enabled?: boolean;
      runWhenPaused?: boolean;
    }
  ): void {
    const system: RegisteredSystem = {
      id,
      priority,
      updateFn,
      enabled: options?.enabled ?? true,
      runWhenPaused: options?.runWhenPaused ?? false
    };

    this.systems.set(id, system);
    this.isDirty = true;

    // Emit event
    this.eventEmitter.emit('game:loop:system:added', {
      systemId: id,
      priority
    });
  }

  /**
   * Remove a system from the update orchestrator
   */
  removeSystem(id: string): void {
    if (this.systems.has(id)) {
      this.systems.delete(id);
      this.isDirty = true;

      // Emit event
      this.eventEmitter.emit('game:loop:system:removed', {
        systemId: id
      });
    }
  }

  /**
   * Update a system's priority
   */
  updatePriority(id: string, priority: number): void {
    const system = this.systems.get(id);
    if (system) {
      system.priority = priority;
      this.isDirty = true;

      // Emit event
      this.eventEmitter.emit('game:loop:system:priorityChanged', {
        systemId: id,
        priority
      });
    }
  }

  /**
   * Enable a system
   */
  enableSystem(id: string): void {
    const system = this.systems.get(id);
    if (system) {
      system.enabled = true;
    }
  }

  /**
   * Disable a system
   */
  disableSystem(id: string): void {
    const system = this.systems.get(id);
    if (system) {
      system.enabled = false;
    }
  }

  /**
   * Check if a system exists
   */
  hasSystem(id: string): boolean {
    return this.systems.has(id);
  }

  /**
   * Get a system by ID
   */
  getSystem(id: string): RegisteredSystem | undefined {
    return this.systems.get(id);
  }

  /**
   * Get all systems
   */
  getSystems(): RegisteredSystem[] {
    return Array.from(this.systems.values());
  }

  /**
   * Get all systems sorted by priority
   */
  getSystemsByPriority(): RegisteredSystem[] {
    this.rebuildUpdateOrderIfNeeded();

    return this.updateOrder
      .map(id => this.systems.get(id))
      .filter((system): system is RegisteredSystem => system !== undefined);
  }

  /**
   * Update all systems
   */
  update(deltaTime: number, isPaused: boolean, frameNumber: number): void {
    this.rebuildUpdateOrderIfNeeded();

    for (const systemId of this.updateOrder) {
      const system = this.systems.get(systemId);

      if (!system || !system.enabled) {
        continue;
      }

      // Skip system if game is paused and system doesn't run when paused
      if (isPaused && !system.runWhenPaused) {
        continue;
      }

      try {
        // Emit system update event
        this.eventEmitter.emit('game:loop:system:update', {
          systemId: system.id,
          deltaTime,
          isPaused,
          frameNumber
        } as SystemUpdateData);

        // Call system update function
        system.updateFn(deltaTime);
      } catch (error) {
        // Emit error event but continue with other systems
        this.eventEmitter.emit('game:loop:system:error', {
          frameNumber,
          systemId: system.id,
          error: error as Error
        });

        // Log error for debugging
        console.error(`Error in system '${system.id}':`, error);
      }
    }
  }

  /**
   * Update a specific system
   */
  updateSystem(id: string, deltaTime: number, isPaused: boolean, frameNumber: number): boolean {
    const system = this.systems.get(id);

    if (!system || !system.enabled) {
      return false;
    }

    if (isPaused && !system.runWhenPaused) {
      return false;
    }

    try {
      this.eventEmitter.emit('game:loop:system:update', {
        systemId: system.id,
        deltaTime,
        isPaused,
        frameNumber
      } as SystemUpdateData);

      system.updateFn(deltaTime);
      return true;
    } catch (error) {
      this.eventEmitter.emit('game:loop:system:error', {
        frameNumber,
        systemId: system.id,
        error: error as Error
      });

      console.error(`Error in system '${system.id}':`, error);
      return false;
    }
  }

  /**
   * Rebuild update order when priorities change
   */
  private rebuildUpdateOrderIfNeeded(): void {
    if (!this.isDirty) {
      return;
    }

    this.updateOrder = Array.from(this.systems.keys()).sort((a, b) => {
      const systemA = this.systems.get(a);
      const systemB = this.systems.get(b);

      // Sort by priority (lower number = higher priority)
      if (systemA && systemB) {
        return systemA.priority - systemB.priority;
      }

      return 0;
    });

    this.isDirty = false;
  }

  /**
   * Get system count
   */
  getSystemCount(): number {
    return this.systems.size;
  }

  /**
   * Get enabled system count
   */
  getEnabledSystemCount(): number {
    let count = 0;
    for (const system of this.systems.values()) {
      if (system.enabled) {
        count++;
      }
    }
    return count;
  }

  /**
   * Check if any system is enabled
   */
  hasEnabledSystems(): boolean {
    for (const system of this.systems.values()) {
      if (system.enabled) {
        return true;
      }
    }
    return false;
  }

  /**
   * Enable all systems
   */
  enableAllSystems(): void {
    for (const system of this.systems.values()) {
      system.enabled = true;
    }
  }

  /**
   * Disable all systems
   */
  disableAllSystems(): void {
    for (const system of this.systems.values()) {
      system.enabled = false;
    }
  }

  /**
   * Get systems by priority range
   */
  getSystemsInPriorityRange(minPriority: number, maxPriority: number): RegisteredSystem[] {
    return this.getSystemsByPriority().filter(
      system => system.priority >= minPriority && system.priority <= maxPriority
    );
  }

  /**
   * Get systems that can run when paused
   */
  getSystemsRunningWhenPaused(): RegisteredSystem[] {
    return this.getSystemsByPriority().filter(system => system.runWhenPaused);
  }

  /**
   * Clear all systems
   */
  clear(): void {
    this.systems.clear();
    this.updateOrder = [];
    this.isDirty = false;

    // Emit event
    this.eventEmitter.emit('game:loop:system:cleared', {});
  }

  /**
   * Get update order (system IDs in priority order)
   */
  getUpdateOrder(): string[] {
    this.rebuildUpdateOrderIfNeeded();
    return [...this.updateOrder];
  }

  /**
   * Validate system configuration
   */
  validate(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check for duplicate priorities (warnings, not errors)
    const priorities = new Map<number, string[]>();
    for (const [id, system] of this.systems.entries()) {
      const priority = system.priority;
      if (!priorities.has(priority)) {
        priorities.set(priority, []);
      }
      priorities.get(priority)!.push(id);
    }

    // Report duplicate priorities
    for (const [priority, ids] of priorities.entries()) {
      if (ids.length > 1) {
        console.warn(`Multiple systems with priority ${priority}: ${ids.join(', ')}`);
      }
    }

    // Check for very high priorities (potential issues)
    for (const system of this.systems.values()) {
      if (system.priority < 0) {
        errors.push(`System '${system.id}' has negative priority: ${system.priority}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get statistics about systems
   */
  getStatistics(): {
    total: number;
    enabled: number;
    disabled: number;
    runWhenPaused: number;
    updateOrder: string[];
  } {
    let enabled = 0;
    let disabled = 0;
    let runWhenPaused = 0;

    for (const system of this.systems.values()) {
      if (system.enabled) {
        enabled++;
      } else {
        disabled++;
      }

      if (system.runWhenPaused) {
        runWhenPaused++;
      }
    }

    this.rebuildUpdateOrderIfNeeded();

    return {
      total: this.systems.size,
      enabled,
      disabled,
      runWhenPaused,
      updateOrder: [...this.updateOrder]
    };
  }
}
