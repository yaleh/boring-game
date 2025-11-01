/**
 * PuzzleGame Component
 * Integrates PuzzleGame engine with Svelte reactive system
 * Phase 3.1 - PuzzleGame Integration Completion
 */

<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { PuzzleGame } from '@engine/puzzle/demo/PuzzleGameDemo';
  import type { Position } from '@engine/puzzle/types';
  import { gameEngineBridge } from '@svelte-bridge/GameEngineBridge';
  import VisualPuzzleGame from './VisualPuzzleGame.svelte';

  // Props
  export let gameId: string = 'default';
  export let autoStart: boolean = true;
  export let enableVisualMode: boolean = true;

  // Component state
  let puzzleGame: PuzzleGame;
  let isInitialized = false;
  let error: string | null = null;

  /**
   * Initialize the puzzle game
   */
  function initializeGame(): void {
    try {
      console.log('🎮 Initializing PuzzleGame component...');

      // Create puzzle game instance
      puzzleGame = new PuzzleGame();

      // Initialize the game
      puzzleGame.initializeGame();

      // Register event listeners
      puzzleGame.on('game:state', handleGameStateUpdate);
      puzzleGame.on('tile:match', handleTileMatch);
      puzzleGame.on('score:update', handleScoreUpdate);
      puzzleGame.on('game:over', handleGameOver);

      // Initialize the game engine bridge
      gameEngineBridge.initialize(puzzleGame);

      isInitialized = true;
      console.log('✅ PuzzleGame component initialized successfully');
    } catch (err) {
      console.error('❌ Failed to initialize PuzzleGame:', err);
      error = err instanceof Error ? err.message : 'Unknown error';
    }
  }

  /**
   * Handle game state updates from engine
   */
  function handleGameStateUpdate(state: any): void {
    console.log('🔄 Game state updated:', state);
  }

  /**
   * Handle tile match events
   */
  function handleTileMatch(positions: Position[]): void {
    console.log('✨ Tiles matched:', positions.length);
  }

  /**
   * Handle score updates
   */
  function handleScoreUpdate(scoreData: any): void {
    console.log('🎯 Score updated:', scoreData);
  }

  /**
   * Handle game over events
   */
  function handleGameOver(result: { won: boolean; stats: any }): void {
    console.log(`${result.won ? '🎉' : '💀'} Game Over:`, result);
  }

  /**
   * Handle tile click from UI
   */
  export function handleTileClick(position: Position): void {
    if (!isInitialized || !puzzleGame) {
      console.warn('Game not initialized');
      return;
    }

    console.log('🖱️ Tile clicked:', position);
    // TODO: Implement tile selection logic for UI interaction
  }

  /**
   * Attempt a swap move
   */
  export function attemptSwap(from: Position, to: Position): void {
    if (!isInitialized || !puzzleGame) {
      console.warn('Game not initialized');
      return;
    }

    console.log(`🔄 Attempting swap: ${JSON.stringify(from)} -> ${JSON.stringify(to)}`);
    const result = puzzleGame.attemptSwap(from, to);

    if (!result.success) {
      console.warn('Swap failed:', result.error);
    } else {
      console.log('✅ Swap successful:', result);
    }
  }

  /**
   * Get current game state (for parent components)
   */
  export function getCurrentState(): any {
    if (!puzzleGame) return null;
    return puzzleGame.getGameState();
  }

  /**
   * Get score information
   */
  export function getScoreInfo(): any {
    if (!puzzleGame) return null;
    return puzzleGame.getScoreInfo();
  }

  /**
   * Get level information
   */
  export function getLevelInfo(): any {
    if (!puzzleGame) return null;
    return puzzleGame.getLevelInfo();
  }

  /**
   * Get valid moves (for hints)
   */
  export function getValidMoves(): any[] {
    if (!puzzleGame) return [];
    return puzzleGame.getValidMoves();
  }

  /**
   * Restart the game
   */
  export function restart(): void {
    if (!puzzleGame) return;
    puzzleGame.initializeGame();
  }

  onMount(() => {
    if (autoStart) {
      initializeGame();
    }
  });

  onDestroy(() => {
    if (puzzleGame) {
      // Clean up event listeners
      puzzleGame.off('game:state', handleGameStateUpdate);
      puzzleGame.off('tile:match', handleTileMatch);
      puzzleGame.off('score:update', handleScoreUpdate);
      puzzleGame.off('game:over', handleGameOver);
    }

    // Clean up bridge
    gameEngineBridge.dispose();
  });
</script>

<!-- Game Container -->
<div class="puzzle-game-container" data-testid="puzzle-game">
  {#if error}
    <div class="error-message" data-testid="error-message">
      <h2>Error</h2>
      <p>{error}</p>
    </div>
  {:else if !isInitialized}
    <div class="loading-message" data-testid="loading-message">
      <p>Initializing game...</p>
    </div>
  {:else if enableVisualMode}
    <!-- Visual mode with full UI -->
    <VisualPuzzleGame
      {gameId}
      gameEngine={puzzleGame}
      autoStart={autoStart}
      tileSize={64}
      on:gameOver
    >
      <!-- Pass through slot props if needed -->
      <slot {puzzleGame} />
    </VisualPuzzleGame>
  {:else}
    <!-- Classic mode - render children -->
    <div class="game-content" data-testid="game-content">
      <slot {puzzleGame} {handleTileClick} {attemptSwap} {getCurrentState} {getScoreInfo} {getLevelInfo} {getValidMoves} {restart} />
    </div>
  {/if}
</div>

<style>
  .puzzle-game-container {
    width: 100%;
    height: 100%;
    position: relative;
  }

  .error-message {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 2rem;
    text-align: center;
    color: #d32f2f;
    background: #ffebee;
    border-radius: 8px;
  }

  .error-message h2 {
    margin: 0 0 1rem 0;
    font-size: 1.5rem;
  }

  .error-message p {
    margin: 0;
    font-size: 1rem;
  }

  .loading-message {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: #666;
    font-size: 1rem;
  }

  .game-content {
    width: 100%;
    height: 100%;
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .error-message,
    .loading-message {
      padding: 1rem;
    }
  }
</style>
