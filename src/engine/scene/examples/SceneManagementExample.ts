/**
 * Scene Management System - Usage Examples
 * Comprehensive examples showing how to use the Scene Management System
 */

import { SceneManager } from '../SceneManager.js';
import type { SceneLifecycle, SceneConfig } from '../types.js';

// Example 1: Basic Scene Registration and Switching
export async function basicSceneExample() {
  const sceneManager = new SceneManager({
    debugMode: true,
    enableTransitions: true
  });

  await sceneManager.initialize();

  // Create menu scene lifecycle
  const menuLifecycle: SceneLifecycle = {
    async init() {
      console.log('Menu scene initialized');
    },

    async load() {
      console.log('Menu scene loaded');
    },

    async start() {
      console.log('Menu scene started');
    },

    update(deltaTime: number, frameNumber: number) {
      // Handle per-frame updates
    },

    render() {
      // Render menu UI
    },

    async pause() {
      console.log('Menu scene paused');
    },

    async resume() {
      console.log('Menu scene resumed');
    },

    async cleanup() {
      console.log('Menu scene cleaned up');
    }
  };

  // Register menu scene
  sceneManager.registerScene(
    {
      id: 'menu',
      name: 'Main Menu',
      type: 'menu',
      options: {
        autoStart: true,
        priority: 90
      }
    },
    menuLifecycle
  );

  // Create game scene lifecycle
  const gameLifecycle: SceneLifecycle = {
    async init() {
      console.log('Game scene initialized');
    },

    async load() {
      // Load game assets
      console.log('Loading game assets...');
    },

    async start() {
      console.log('Game scene started');
    },

    update(deltaTime: number, frameNumber: number) {
      // Update game logic
    },

    render() {
      // Render game graphics
    },

    async pause() {
      console.log('Game scene paused');
    },

    async resume() {
      console.log('Game scene resumed');
    },

    async cleanup() {
      console.log('Game scene cleaned up');
    }
  };

  // Register game scene
  sceneManager.registerScene(
    {
      id: 'game',
      name: 'Game Scene',
      type: 'game',
      options: {
        priority: 50
      }
    },
    gameLifecycle
  );

  // Start menu scene
  await sceneManager.startScene('menu');

  // Switch to game scene with fade transition
  await sceneManager.switchToScene('game', {
    transition: {
      type: 'fade',
      duration: 300,
      easing: 'easeInOut'
    }
  });

  // Pause game and return to menu
  await sceneManager.switchToScene('menu', {
    transition: {
      type: 'slide-left',
      duration: 250,
      easing: 'easeOut'
    }
  });
}

// Example 2: Scene with State Persistence
export function sceneStatePersistenceExample() {
  const sceneManager = new SceneManager({
    enableStatePersistence: true
  });

  // Register a game scene that saves state
  const gameSceneLifecycle: SceneLifecycle = {
    async start() {
      const scene = sceneManager.getScene('game')!;
      // Set player data in context
      scene.setContext('playerName', 'Player1');
      scene.setContext('score', 0);
      scene.setContext('level', 1);
    },

    update(deltaTime: number, frameNumber: number) {
      const scene = sceneManager.getScene('game')!;
      // Update score in context
      const score = scene.getContextValue<number>('score') || 0;
      scene.setContext('score', score + 1);
    },

    async cleanup() {
      // Persist state before cleanup
      sceneManager.persistScene('game');
    }
  };

  sceneManager.registerScene(
    {
      id: 'game',
      name: 'Game',
      type: 'game'
    },
    gameSceneLifecycle
  );

  // Later, restore the scene state
  sceneManager.restoreScene('game').then(() => {
    const scene = sceneManager.getScene('game')!;
    console.log('Restored player name:', scene.getContextValue('playerName'));
    console.log('Restored score:', scene.getContextValue('score'));
    console.log('Restored level:', scene.getContextValue('level'));
  });
}

// Example 3: Scene with Entities and Resources
export function sceneEntitiesExample() {
  const sceneManager = new SceneManager();
  const sceneLifecycle: SceneLifecycle = {
    async load() {
      const scene = sceneManager.getScene('game')!;

      // Register resources
      scene.registerResource('playerTexture', {
        src: '/assets/player.png',
        width: 64,
        height: 64
      });

      scene.registerResource('enemyTexture', {
        src: '/assets/enemy.png',
        width: 64,
        height: 64
      });

      // Register entities
      scene.registerEntity({
        id: 'player',
        type: 'sprite',
        data: {
          x: 100,
          y: 100,
          texture: 'playerTexture'
        },
        components: new Map(),
        active: true,
        sceneId: 'game',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });

      scene.registerEntity({
        id: 'enemy1',
        type: 'sprite',
        data: {
          x: 300,
          y: 200,
          texture: 'enemyTexture'
        },
        components: new Map(),
        active: true,
        sceneId: 'game',
        createdAt: Date.now(),
        updatedAt: Date.now()
      });
    },

    update(deltaTime: number, frameNumber: number) {
      const scene = sceneManager.getScene('game')!;

      // Get and update player entity
      const player = scene.getEntity('player');
      if (player) {
        player.data.x += 1; // Move right
        scene.updateEntity('player', { data: player.data });
      }

      // Get all entities of a certain type
      const enemies = scene.getEntitiesByType('sprite');
      console.log(`Total sprites: ${enemies.length}`);

      // Get resource
      const texture = scene.getResource('playerTexture');
      console.log('Player texture:', texture);
    },

    cleanup() {
      const scene = sceneManager.getScene('game')!;
      console.log(`Scene had ${scene.getEntityCount()} entities`);
      console.log(`Scene had ${scene.getResourceCount()} resources`);
    }
  };

  sceneManager.registerScene(
    {
      id: 'game',
      name: 'Game with Entities',
      type: 'game'
    },
    sceneLifecycle
  );
}

// Example 4: Scene with Custom Transitions
export function sceneTransitionExample() {
  const sceneManager = new SceneManager({
    enableTransitions: true,
    defaultTransitionDuration: 500
  });

  // Register scenes
  sceneManager.registerScene(
    { id: 'scene1', name: 'Scene 1', type: 'menu' },
    { start: async () => {} }
  );

  sceneManager.registerScene(
    { id: 'scene2', name: 'Scene 2', type: 'game' },
    { start: async () => {} }
  );

  sceneManager.registerScene(
    { id: 'scene3', name: 'Scene 3', type: 'pause' },
    { start: async () => {} }
  );

  // Different transition styles
  async function demonstrateTransitions() {
    // Fade transition
    await sceneManager.switchToScene('scene1', {
      transition: {
        type: 'fade',
        duration: 300
      }
    });

    // Slide transition
    await sceneManager.switchToScene('scene2', {
      transition: {
        type: 'slide-right',
        duration: 400,
        easing: 'easeInOut'
      }
    });

    // Scale transition
    await sceneManager.switchToScene('scene3', {
      transition: {
        type: 'scale',
        duration: 350,
        easing: 'easeOut'
      }
    });

    // Zoom transition
    await sceneManager.switchToScene('scene1', {
      transition: {
        type: 'zoom',
        duration: 450,
        easing: 'easeInOut'
      }
    });
  }
}

// Example 5: Nested Scenes (Parent-Child)
export function nestedScenesExample() {
  const sceneManager = new SceneManager();

  // Register parent scene (main game)
  sceneManager.registerScene(
    {
      id: 'main-game',
      name: 'Main Game',
      type: 'game',
      options: {
        priority: 100
      }
    },
    {
      async start() {
        const scene = sceneManager.getScene('main-game')!;
        console.log('Main game started');
      },

      async cleanup() {
        console.log('Main game cleaned up');
      }
    }
  );

  // Register child scene (HUD overlay)
  sceneManager.registerScene(
    {
      id: 'hud',
      name: 'HUD Overlay',
      type: 'custom',
      options: {
        parentSceneId: 'main-game',
        priority: 90,
        transparent: true
      }
    },
    {
      async load() {
        const scene = sceneManager.getScene('hud')!;
        scene.setParentSceneId('main-game');
      },

      render() {
        // Render HUD overlay
        console.log('Rendering HUD');
      },

      async cleanup() {
        console.log('HUD cleaned up');
      }
    }
  );
}

// Example 6: Scene Statistics and Metrics
export function sceneMetricsExample() {
  const sceneManager = new SceneManager();

  sceneManager.registerScene(
    { id: 'game', name: 'Game', type: 'game' },
    {}
  );

  sceneManager.registerScene(
    { id: 'menu', name: 'Menu', type: 'menu' },
    {}
  );

  sceneManager.registerScene(
    { id: 'pause', name: 'Pause', type: 'pause' },
    {}
  );

  // Get statistics
  const stats = sceneManager.getAllSceneStatistics();
  console.log('Scene Statistics:', stats);

  // Get manager metrics
  const metrics = sceneManager.getMetrics();
  console.log('Manager Metrics:', {
    totalScenes: metrics.totalScenesCreated,
    activeScenes: metrics.activeScenes,
    memoryUsage: `${(metrics.memoryUsage / 1024).toFixed(2)} KB`,
    averageSwitchTime: `${metrics.averageSwitchTime.toFixed(2)} ms`
  });

  // Check for memory leaks
  const leaks = sceneManager.checkMemoryLeaks();
  if (leaks.hasLeaks) {
    console.warn('Potential memory leaks detected:', leaks.details);
  } else {
    console.log('No memory leaks detected');
  }
}

// Example 7: Integration with GameLoop and RenderPipeline
export function integratedExample() {
  // This example shows how to integrate with the existing engine components
  import('../core/GameLoopManager.js').then(({ GameLoopManager }) => {
    import('../core/EventEmitter.js').then(({ EventEmitter }) => {
      import('../rendering/core/RenderPipeline.js').then(({ RenderPipeline }) => {
        import('../assets/AssetManager.js').then(({ AssetManager }) => {
          const eventEmitter = new EventEmitter();
          const gameLoopManager = new GameLoopManager({
            eventEmitter,
            timingSystem: {} as any,
            updateOrchestrator: {} as any
          });

          const sceneManager = new SceneManager(
            {
              debugMode: true,
              enableTransitions: true
            },
            eventEmitter,
            gameLoopManager
          );

          // Scene manager automatically integrates with game loop
          // Scenes will receive updates through their lifecycle hooks

          // The scene manager update is registered with the game loop
          // at priority 50, so scenes update before rendering (priority 100)
        });
      });
    });
  });
}

// Example 8: Error Handling
export function errorHandlingExample() {
  const sceneManager = new SceneManager({
    debugMode: true
  });

  // Listen for scene errors
  const eventEmitter: any = {}; // In real usage, this would be the actual EventEmitter
  eventEmitter.on = (event: string, handler: Function) => {
    // Register event handler
  };

  sceneManager['eventEmitter'] = eventEmitter;

  eventEmitter.on('scene:error', (data: any) => {
    console.error(`Scene error in ${data.sceneId}:`, data.error);
    console.error('Context:', data.context);

    // Handle error appropriately
    // e.g., show error dialog, switch to error scene, etc.
  });

  // Register a scene that might fail
  sceneManager.registerScene(
    {
      id: 'risky-scene',
      name: 'Risky Scene',
      type: 'custom'
    },
    {
      async init() {
        // This might throw an error
        throw new Error('Initialization failed!');
      },

      async load() {
        // This might fail to load resources
      },

      start() {},

      update() {},

      render() {},

      pause() {},

      resume() {},

      async cleanup() {}
    }
  );

  // Error will be caught and emitted as scene:error event
}

// Export all examples
export const examples = {
  basicScene: basicSceneExample,
  statePersistence: sceneStatePersistenceExample,
  entities: sceneEntitiesExample,
  transitions: sceneTransitionExample,
  nestedScenes: nestedScenesExample,
  metrics: sceneMetricsExample,
  integration: integratedExample,
  errorHandling: errorHandlingExample
};
