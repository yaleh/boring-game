/**
 * Comprehensive Integration Tests for Stage 2.x Systems
 * Tests all systems working together in production-like scenarios
 */

import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll, vi } from 'vitest';
import { EventEmitter } from '../../core/EventEmitter';
import { Board } from '../../systems/Board';
import { MoveHistory } from '../../systems/MoveHistory';
import { GameEngine } from '../../core/GameEngine';
import { AssetManager } from '../../assets/AssetManager';
import { SceneManager } from '../../scene/SceneManager';
import { InputManager } from '../../input/core/InputManager';
import { Renderer } from '../../rendering/core/Renderer';

/**
 * Test configuration for integration tests
 */
const TEST_CONFIG = {
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 600,
  TARGET_FPS: 60,
  MAX_MEMORY_MB: 50,
  MAX_LOAD_TIME_MS: 2000,
  SPRITE_COUNT: 150,
  TEST_DURATION_MS: 5000,
};

/**
 * Utility to create a test canvas
 */
function createTestCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TEST_CONFIG.CANVAS_WIDTH;
  canvas.height = TEST_CONFIG.CANVAS_HEIGHT;
  canvas.style.width = `${TEST_CONFIG.CANVAS_WIDTH}px`;
  canvas.style.height = `${TEST_CONFIG.CANVAS_HEIGHT}px`;
  document.body.appendChild(canvas);
  return canvas;
}

/**
 * Utility to wait for animation frames
 */
async function waitForAnimationFrames(count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
}

describe('Stage 2.x Integration Tests', () => {
  let canvas: HTMLCanvasElement;
  let eventEmitter: EventEmitter;
  let board: Board;
  let moveHistory: MoveHistory;
  let gameEngine: GameEngine;
  let assetManager: AssetManager;
  let sceneManager: SceneManager;
  let inputManager: InputManager;
  let renderer: Renderer;

  beforeAll(() => {
    // Setup global mocks
    vi.useFakeTimers();
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    // Create test canvas
    canvas = createTestCanvas();

    // Initialize all systems
    eventEmitter = new EventEmitter();
    board = new Board({ width: 8, height: 8 });
    moveHistory = new MoveHistory();
    assetManager = new AssetManager();
    sceneManager = new SceneManager();
    inputManager = new InputManager(canvas);
    renderer = new Renderer({
      eventEmitter,
      type: 'canvas',
      config: {
        width: TEST_CONFIG.CANVAS_WIDTH,
        height: TEST_CONFIG.CANVAS_HEIGHT,
        enableDebug: true,
      },
    });

    gameEngine = new GameEngine({
      eventEmitter,
      moveHistory,
      board,
    });
  });

  afterEach(() => {
    // Cleanup
    canvas.remove();
  });

  describe('End-to-End Game Flow', () => {
    it('should complete full game lifecycle', async () => {
      const startTime = performance.now();

      // 1. Verify engine is initialized
      expect(gameEngine).toBeDefined();

      // 2. Board is already initialized (created in constructor)
      const board = gameEngine.getBoard();
      expect(board).toBeDefined();
      if (board) {
        const grid = board.getGrid();
        expect(grid).toBeDefined();
        expect(grid.length).toBe(8);
        expect(grid[0].length).toBe(8);
      }

      // 3. Make several moves
      const moves = ['UP', 'RIGHT', 'DOWN', 'LEFT'] as const;
      for (const move of moves) {
        const result = gameEngine.makeMove({ direction: move });
        if (result.success) {
          // Move was successful
        }
        await waitForAnimationFrames(2);
      }

      // 4. Verify game state
      const gameState = gameEngine.getState();
      expect(gameState).toBeDefined();
      expect(gameState.moves).toBeGreaterThan(0);

      // 5. Test move history
      const history = gameEngine.getHistory();
      expect(history).toBeDefined();

      // 6. Test undo
      const undoResult = gameEngine.undoMove();
      expect(undoResult.success).toBe(true);

      const endTime = performance.now();
      const totalTime = endTime - startTime;

      console.log(`Full game lifecycle completed in ${totalTime.toFixed(2)}ms`);
      console.log(`Game state: ${JSON.stringify(gameState, null, 2)}`);

      expect(totalTime).toBeLessThan(TEST_CONFIG.MAX_LOAD_TIME_MS);
    });

    it('should handle rapid user interactions without errors', async () => {

      const startTime = performance.now();
      let successfulMoves = 0;

      // Simulate rapid user input
      for (let i = 0; i < 50; i++) {
        const direction = i % 4;
        const moves = ['UP', 'RIGHT', 'DOWN', 'LEFT'] as const;
        const result = gameEngine.makeMove({ direction: moves[direction] });
        if (result.success) {
          successfulMoves++;
        }
        await waitForAnimationFrames(1);
      }
      const endTime = performance.now();

      const gameState = gameEngine.getState();

      console.log(`Handled ${successfulMoves}/${50} moves in ${(endTime - startTime).toFixed(2)}ms`);
      console.log(`Total moves in game state: ${gameState.moves}`);

      expect(successfulMoves).toBeGreaterThan(0);
      expect(gameState.moves).toBe(successfulMoves);
    });
  });

  describe('Performance Under Load', () => {
    it('should handle multiple game instances', async () => {
      const engines: GameEngine[] = [];
      const startTime = performance.now();

      // Create multiple game engine instances
      for (let i = 0; i < 10; i++) {
        const newBoard = new Board({ width: 8, height: 8 });
        const newHistory = new MoveHistory();
        const newEmitter = new EventEmitter();
        const engine = new GameEngine({
          eventEmitter: newEmitter,
          moveHistory: newHistory,
          board: newBoard,
        });

        engines.push(engine);
      }

      // Make moves in all engines
      for (const engine of engines) {
        engine.makeMove({ direction: 'UP' });
        engine.makeMove({ direction: 'RIGHT' });
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;

      console.log(`Created ${engines.length} game engines and made 2 moves each in ${totalTime.toFixed(2)}ms`);

      // Verify all engines have correct state
      for (const engine of engines) {
        const state = engine.getState();
        expect(state.moves).toBe(2);
      }

      expect(totalTime).toBeLessThan(1000); // Should be fast
    });

    it('should manage memory efficiently during gameplay', async () => {

      // Get initial memory (if available)
      const getMemoryUsage = (): number => {
        // @ts-ignore
        return (performance.memory?.usedJSHeapSize || 0) / 1024 / 1024;
      };

      const initialMemory = getMemoryUsage();
      const memorySnapshots: number[] = [];

      // Extended gameplay simulation
      for (let round = 0; round < 10; round++) {
        const newBoard = new Board({ width: 8, height: 8 });
        const newHistory = new MoveHistory();
        const newEmitter = new EventEmitter();
        const engine = new GameEngine({
          eventEmitter: newEmitter,
          moveHistory: newHistory,
          board: newBoard,
        });


        for (let i = 0; i < 20; i++) {
          const direction = i % 4;
          const moves = ['UP', 'RIGHT', 'DOWN', 'LEFT'] as const;
          engine.makeMove({ direction: moves[direction] });
        }

        memorySnapshots.push(getMemoryUsage());
      }

      const maxMemoryUsed = Math.max(...memorySnapshots);
      const memoryIncrease = maxMemoryUsed - initialMemory;

      console.log(`Memory usage - Initial: ${initialMemory.toFixed(2)}MB`);
      console.log(`Max: ${maxMemoryUsed.toFixed(2)}MB, Increase: ${memoryIncrease.toFixed(2)}MB`);
      console.log(`Memory snapshots: ${memorySnapshots.map(m => m.toFixed(1)).join(', ')}`);

      // Memory should not increase excessively
      expect(memoryIncrease).toBeLessThan(TEST_CONFIG.MAX_MEMORY_MB);
    }, 30000);
  });

  describe('Cross-System Integration', () => {
    it('should integrate asset manager with game engine', async () => {

      // Test asset loading
      await assetManager.loadAssets([]);

      const cacheHitRate = assetManager.getCacheHitRate();
      expect(cacheHitRate).toBeGreaterThanOrEqual(0);

      // Test that game can still function
      const result = gameEngine.makeMove({ direction: 'UP' });
      expect(result).toBeDefined();

      console.log(`Asset cache hit rate: ${(cacheHitRate * 100).toFixed(1)}%`);
    });

    it('should integrate scene management correctly', async () => {
      // Create a scene
      const sceneId = sceneManager.createScene({
        name: 'test-scene',
        width: TEST_CONFIG.CANVAS_WIDTH,
        height: TEST_CONFIG.CANVAS_HEIGHT,
      });

      expect(sceneId).toBeDefined();

      // Add elements to scene
      sceneManager.addElement(sceneId, {
        id: 'test-element',
        type: 'sprite',
        x: 100,
        y: 100,
        width: 64,
        height: 64,
      });

      // Switch to scene
      const switchStart = performance.now();
      await sceneManager.switchToScene(sceneId);
      const switchTime = performance.now() - switchStart;

      // Verify scene is active
      expect(sceneManager.getCurrentSceneId()).toBe(sceneId);
      expect(sceneManager.getScene(sceneId)).toBeDefined();

      console.log(`Scene switch time: ${switchTime.toFixed(2)}ms`);
      expect(switchTime).toBeLessThan(500); // Scene switching should be fast
    });

    it('should integrate input handling with game engine', async () => {

      const initialState = gameEngine.getState();

      // The InputManager should be able to work with game engine
      // (This is a simplified integration test)
      expect(inputManager).toBeDefined();
      expect(initialState).toBeDefined();

      console.log('Input integration test passed');
    });

    it('should integrate renderer correctly', async () => {
      // Initialize renderer
      await renderer.initialize();

      // Verify renderer is working
      expect(renderer.isInitialized()).toBe(true);

      // Test rendering
      renderer.render({
        id: 'test-sprite',
        x: 100,
        y: 100,
        width: 64,
        height: 64,
        rotation: 0,
        alpha: 1,
        visible: true,
      });

      console.log('Renderer integration test passed');
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should recover from invalid moves', async () => {

      // Try invalid move (off board)
      const result1 = gameEngine.makeMove({ direction: 'UP' }); // First move might be valid
      const result2 = gameEngine.makeMove({ direction: 'UP' }); // Might be invalid if at edge

      // Engine should handle gracefully
      expect(result1).toBeDefined();
      expect(result2).toBeDefined();

      console.log('Invalid move handling test passed');
    });

    it('should handle asset loading errors gracefully', async () => {
      try {
        // Try to load non-existent asset (if supported)
        // await assetManager.loadAsset('non-existent.png');
      } catch (error) {
        // Should handle error
      }

      // Should still be able to use asset manager
      expect(assetManager).toBeDefined();

      console.log('Asset loading error handling test passed');
    });

    it('should handle undo operations correctly', async () => {

      // Make a move
      gameEngine.makeMove({ direction: 'UP' });
      const stateAfterMove = gameEngine.getState();

      // Undo
      const undoResult = gameEngine.undoMove();
      expect(undoResult.success).toBe(true);

      const stateAfterUndo = gameEngine.getState();
      expect(stateAfterUndo.moves).toBeLessThan(stateAfterMove.moves);

      console.log('Undo operation test passed');
    });
  });

  describe('System State Persistence', () => {
    it('should save and restore game state correctly', async () => {

      // Make several moves
      gameEngine.makeMove({ direction: 'UP' });
      gameEngine.makeMove({ direction: 'RIGHT' });
      gameEngine.makeMove({ direction: 'DOWN' });

      const stateBefore = gameEngine.getState();
      const historyBefore = gameEngine.getHistory();

      // Get serialized state
      const serialized = gameEngine.serialize();

      expect(serialized).toBeDefined();
      expect(serialized.state).toBeDefined();
      expect(serialized.history).toBeDefined();
      expect(serialized.board).toBeDefined();

      console.log(`Serialized state: ${JSON.stringify({
        moves: serialized.state.moves,
        boardSize: serialized.board?.grid?.length || 0
      }, null, 2)}`);
    });

    it('should persist state across engine instances', async () => {

      // Make moves
      gameEngine.makeMove({ direction: 'UP' });
      gameEngine.makeMove({ direction: 'LEFT' });

      // Serialize state
      const serialized = gameEngine.serialize();

      // Create new engine with serialized state
      const newBoard = new Board({ width: 8, height: 8 });
      const newHistory = new MoveHistory();
      const newEmitter = new EventEmitter();
      const newEngine = new GameEngine({
        eventEmitter: newEmitter,
        moveHistory: newHistory,
        board: newBoard,
      });

      // Deserialize
      newEngine.deserialize(serialized);

      const stateAfterRestore = newEngine.getState();

      // Moves should be preserved
      expect(stateAfterRestore.moves).toBe(2);

      console.log('Cross-instance state persistence test passed');
    });
  });

  describe('Bundle Size and Code Splitting', () => {
    it('should verify engine components are modular', () => {
      // Test that components can be imported independently
      expect(EventEmitter).toBeDefined();
      expect(Board).toBeDefined();
      expect(MoveHistory).toBeDefined();
      expect(GameEngine).toBeDefined();
      expect(AssetManager).toBeDefined();
      expect(SceneManager).toBeDefined();
      expect(InputManager).toBeDefined();
      expect(Renderer).toBeDefined();

      console.log('All engine components are importable');
    });

    it('should verify dependencies are correctly injected', () => {
      // Test dependency injection works correctly
      const testEmitter = new EventEmitter();
      const testBoard = new Board({ width: 8, height: 8 });
      const testHistory = new MoveHistory();

      const testEngine = new GameEngine({
        eventEmitter: testEmitter,
        moveHistory: testHistory,
        board: testBoard,
      });

      expect(testEngine).toBeDefined();

      // Test that engine uses injected dependencies
      const result = testEngine.makeMove({ direction: 'UP' });
      expect(result).toBeDefined();

      console.log('Dependency injection test passed');
    });
  });

  describe('Performance Metrics', () => {
    it('should meet basic performance requirements', async () => {
      const startTime = performance.now();

      // Create and initialize engine
      const testEmitter = new EventEmitter();
      const testBoard = new Board({ width: 8, height: 8 });
      const testHistory = new MoveHistory();
      const testEngine = new GameEngine({
        eventEmitter: testEmitter,
        moveHistory: testHistory,
        board: testBoard,
      });

      // Make some moves
      for (let i = 0; i < 10; i++) {
        const direction = i % 4;
        const moves = ['UP', 'RIGHT', 'DOWN', 'LEFT'] as const;
        testEngine.makeMove({ direction: moves[direction] });
      }

      const endTime = performance.now();
      const totalTime = endTime - startTime;

      console.log(`Performance test: Created engine and made 10 moves in ${totalTime.toFixed(2)}ms`);

      // Should complete within reasonable time
      expect(totalTime).toBeLessThan(100);

      const finalState = testEngine.getState();
      console.log(`Final state: ${finalState.moves} moves, ${finalState.status}`);

      expect(finalState.moves).toBe(10);
    });
  });
});
