/**
 * Game State Inspector
 * Real-time game state inspection and debugging
 */

import type { GameStateData } from './types.js';
import { Logger } from './Logger.js';

export class GameStateInspector {
	private static instance: GameStateInspector;
	private logger: Logger;
	private enabled = false;

	// Game state data
	private entities: Map<string, unknown> = new Map();
	private systems: Set<string> = new Set();
	private sceneName = '';
	private observers: ((state: GameStateData) => void)[] = [];

	private constructor() {
		this.logger = Logger.getInstance();
	}

	static getInstance(): GameStateInspector {
		if (!GameStateInspector.instance) {
			GameStateInspector.instance = new GameStateInspector();
		}
		return GameStateInspector.instance;
	}

	/**
	 * Configure inspector
	 */
	configure(config: { enabled?: boolean }): void {
		if (config.enabled !== undefined) this.enabled = config.enabled;
	}

	/**
	 * Start inspection
	 */
	start(): void {
		this.enabled = true;
		this.logger.debug('GameStateInspector', 'Game state inspection started');
	}

	/**
	 * Stop inspection
	 */
	stop(): void {
		this.enabled = false;
		this.logger.debug('GameStateInspector', 'Game state inspection stopped');
	}

	/**
	 * Check if inspector is enabled
	 */
	isEnabled(): boolean {
		return this.enabled;
	}

	/**
	 * Register entity
	 */
	registerEntity(id: string, entity: unknown): void {
		if (!this.enabled) return;

		this.entities.set(id, entity);
		this.logger.trace('GameStateInspector', `Entity registered: ${id}`);

		this.notifyObservers();
	}

	/**
	 * Unregister entity
	 */
	unregisterEntity(id: string): void {
		if (!this.enabled) return;

		this.entities.delete(id);
		this.logger.trace('GameStateInspector', `Entity unregistered: ${id}`);

		this.notifyObservers();
	}

	/**
	 * Update entity
	 */
	updateEntity(id: string, updates: Partial<unknown>): void {
		if (!this.enabled) return;

		const entity = this.entities.get(id);
		if (entity) {
			Object.assign(entity, updates);
			this.logger.trace('GameStateInspector', `Entity updated: ${id}`);
		}
	}

	/**
	 * Get entity by ID
	 */
	getEntity(id: string): unknown | null {
		return this.entities.get(id) || null;
	}

	/**
	 * Get all entities
	 */
	getEntities(): Map<string, unknown> {
		return new Map(this.entities);
	}

	/**
	 * Register system
	 */
	registerSystem(systemName: string): void {
		if (!this.enabled) return;

		this.systems.add(systemName);
		this.logger.trace('GameStateInspector', `System registered: ${systemName}`);

		this.notifyObservers();
	}

	/**
	 * Unregister system
	 */
	unregisterSystem(systemName: string): void {
		if (!this.enabled) return;

		this.systems.delete(systemName);
		this.logger.trace('GameStateInspector', `System unregistered: ${systemName}`);

		this.notifyObservers();
	}

	/**
	 * Get all systems
	 */
	getSystems(): Set<string> {
		return new Set(this.systems);
	}

	/**
	 * Set current scene
	 */
	setScene(sceneName: string): void {
		if (!this.enabled) return;

		const oldScene = this.sceneName;
		this.sceneName = sceneName;

		this.logger.info('GameStateInspector', `Scene changed: ${oldScene} -> ${sceneName}`);

		this.notifyObservers();
	}

	/**
	 * Get current scene
	 */
	getScene(): string {
		return this.sceneName;
	}

	/**
	 * Add observer for state changes
	 */
	addObserver(observer: (state: GameStateData) => void): void {
		this.observers.push(observer);
	}

	/**
	 * Remove observer
	 */
	removeObserver(observer: (state: GameStateData) => void): void {
		this.observers = this.observers.filter(o => o !== observer);
	}

	/**
	 * Notify all observers
	 */
	private notifyObservers(): void {
		if (!this.enabled) return;

		const state = this.getStateSnapshot();
		this.observers.forEach(observer => {
			try {
				observer(state);
			} catch (err) {
				this.logger.error('GameStateInspector', 'Error in state observer', err as Error);
			}
		});
	}

	/**
	 * Get current state snapshot
	 */
	getStateSnapshot(): GameStateData {
		return {
			entities: this.entities.size,
			activeSystems: Array.from(this.systems),
			currentScene: this.sceneName,
			fps: 0, // Would be populated from PerformanceProfiler
			memoryUsage: 0, // Would be populated from MemoryProfiler
			frameTime: 0, // Would be populated from PerformanceProfiler
			updateTime: 0, // Would be populated from systems
			renderTime: 0 // Would be populated from renderer
		};
	}

	/**
	 * Get entity statistics
	 */
	getEntityStats(): {
		total: number;
		byType: Record<string, number>;
	} {
		const typeCount: Record<string, number> = {};

		this.entities.forEach(entity => {
			const type = this.getEntityType(entity);
			typeCount[type] = (typeCount[type] || 0) + 1;
		});

		return {
			total: this.entities.size,
			byType: typeCount
		};
	}

	/**
	 * Get entity type
	 */
	private getEntityType(entity: unknown): string {
		if (entity === null || entity === undefined) return 'unknown';

		if (typeof entity === 'object') {
			const obj = entity as { constructor?: { name?: string }; type?: string };

			if (obj.type) return obj.type;
			if (obj.constructor?.name) return obj.constructor.name;

			return 'Object';
		}

		return typeof entity;
	}

	/**
	 * Find entities by predicate
	 */
	findEntities(predicate: (entity: unknown, id: string) => boolean): Array<{ id: string; entity: unknown }> {
		const results: Array<{ id: string; entity: unknown }> = [];

		this.entities.forEach((entity, id) => {
			if (predicate(entity, id)) {
				results.push({ id, entity });
			}
		});

		return results;
	}

	/**
	 * Get entity details
	 */
	getEntityDetails(id: string): {
		id: string;
		type: string;
		properties: Record<string, unknown>;
		methods: string[];
	} | null {
		const entity = this.entities.get(id);
		if (!entity) return null;

		const type = this.getEntityType(entity);
		const properties: Record<string, unknown> = {};
		const methods: string[] = [];

		if (typeof entity === 'object' && entity !== null) {
			const obj = entity as Record<string, unknown>;

			Object.keys(obj).forEach(key => {
				const descriptor = Object.getOwnPropertyDescriptor(obj, key);
				if (descriptor) {
					if (descriptor.get || descriptor.set) {
						methods.push(key);
					} else {
						properties[key] = obj[key];
					}
				}
			});
		}

		return {
			id,
			type,
			properties,
			methods
		};
	}

	/**
	 * Export game state
	 */
	exportState(): string {
		const state = {
			timestamp: Date.now(),
			scene: this.sceneName,
			entities: Object.fromEntries(this.entities),
			systems: Array.from(this.systems),
			stats: this.getEntityStats()
		};

		return JSON.stringify(state, null, 2);
	}

	/**
	 * Compare two states
	 */
	compareStates(state1: GameStateData, state2: GameStateData): {
		entitiesChanged: number;
		systemsChanged: number;
		sceneChanged: boolean;
	} {
		return {
			entitiesChanged: Math.abs(state1.entities - state2.entities),
			systemsChanged: Math.abs(state1.activeSystems.length - state2.activeSystems.length),
			sceneChanged: state1.currentScene !== state2.currentScene
		};
	}

	/**
	 * Get debug report
	 */
	getDebugReport(): {
		entities: {
			total: number;
			byType: Record<string, number>;
			details: Array<{ id: string; type: string }>;
		};
		systems: {
			total: number;
			active: string[];
		};
		scene: {
			current: string;
		};
		performance: {
			// Would be populated from other profilers
		};
	} {
		const entityDetails = Array.from(this.entities.entries()).map(([id, entity]) => ({
			id,
			type: this.getEntityType(entity)
		}));

		return {
			entities: {
				total: this.entities.size,
				byType: this.getEntityStats().byType,
				details: entityDetails
			},
			systems: {
				total: this.systems.size,
				active: Array.from(this.systems)
			},
			scene: {
				current: this.sceneName
			},
			performance: {}
		};
	}

	/**
	 * Clear all data
	 */
	clear(): void {
		this.entities.clear();
		this.systems.clear();
		this.sceneName = '';

		this.logger.debug('GameStateInspector', 'All game state data cleared');

		this.notifyObservers();
	}

	/**
	 * Check for anomalies
	 */
	detectAnomalies(): {
		highEntityCount: boolean;
		suspiciousSystems: string[];
		unknownEntities: number;
	} {
		const anomalies = {
			highEntityCount: this.entities.size > 1000,
			suspiciousSystems: [] as string[],
			unknownEntities: 0
		};

		// Check for suspicious systems
		this.systems.forEach(system => {
			// Add logic to detect suspicious system patterns
			if (system.includes('Leak') || system.includes('Orphan')) {
				anomalies.suspiciousSystems.push(system);
			}
		});

		// Count unknown entities
		this.entities.forEach(entity => {
			if (this.getEntityType(entity) === 'unknown') {
				anomalies.unknownEntities++;
			}
		});

		return anomalies;
	}
}