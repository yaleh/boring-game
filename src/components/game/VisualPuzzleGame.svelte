/**
 * VisualPuzzleGame Component
 * Complete integration of PuzzleGame engine with VisualGameBoard
 * Iteration 3.2: Visual Assets Integration
 */

<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import VisualGameBoard from './VisualGameBoard.svelte';
  import type { PuzzleTile } from '@engine/puzzle/types';
  import type { Position } from '@engine/types';
  import type { PuzzleGrid } from '@engine/puzzle/types';

  // Props
  export let gameId: string = 'default';
  export let autoStart: boolean = true;
  export let tileSize: number = 64;

  // Component state
  let gameState: any = null;
  let scoreInfo: any = null;
  let levelInfo: any = null;
  let grid: PuzzleGrid = [];
  let selectedPosition: Position | null = null;
  let isProcessing = false;
  let gameStatus: 'playing' | 'won' | 'lost' = 'playing';

  // Game engine reference (provided via slot from PuzzleGame component)
  export let gameEngine: any = null;

  /**
   * Initialize the game
   */
  function initializeGame(): void {
    if (gameEngine && typeof gameEngine.initializeGame === 'function') {
      gameEngine.initializeGame();
      updateFromGameState();
    }
  }

  /**
   * Update component state from game engine
   */
  function updateFromGameState(): void {
    if (!gameEngine) return;

    const state = gameEngine.getGameState();
    gameState = state;

    // Convert engine grid to visual grid
    if (state.grid && Array.isArray(state.grid)) {
      grid = state.grid.map((row: any[], rowIndex: number) =>
        row.map((tile: any, colIndex: number) => {
          if (!tile) return null;
          return {
            id: tile.id || rowIndex * 100 + colIndex,
            type: tile.type,
            value: tile.value,
            state: tile.state || 'normal',
            position: { x: colIndex, y: rowIndex }
          } as PuzzleTile;
        })
      );
    }

    scoreInfo = gameEngine.getScoreInfo();
    levelInfo = gameEngine.getLevelInfo();
    gameStatus = state.gameStatus || 'playing';
  }

  /**
   * Handle tile selection and swapping
   */
  function handleTileClick(position: Position): void {
    if (!gameEngine || isProcessing || gameStatus !== 'playing') return;

    console.log('🖱️ Tile clicked:', position);

    // If no tile selected, select this one
    if (!selectedPosition) {
      selectedPosition = position;
      // Update grid to show selection
      highlightTile(position, true);
      return;
    }

    // If clicking the same tile, deselect
    if (selectedPosition.x === position.x && selectedPosition.y === position.y) {
      selectedPosition = null;
      highlightTile(position, false);
      return;
    }

    // Attempt to swap tiles
    isProcessing = true;
    const result = gameEngine.attemptSwap(selectedPosition, position);

    // Clear selection
    highlightTile(selectedPosition, false);
    selectedPosition = null;

    if (result.success) {
      console.log('✅ Swap successful!', result);
      // Update state after successful move
      setTimeout(() => {
        updateFromGameState();
        isProcessing = false;
      }, 100);
    } else {
      console.log('❌ Swap failed:', result.error);
      isProcessing = false;
    }
  }

  /**
   * Highlight a tile (selected state)
   */
  function highlightTile(position: Position, selected: boolean): void {
    const rowIndex = position.y;
    const colIndex = position.x;

    if (grid[rowIndex] && grid[rowIndex][colIndex]) {
      grid[rowIndex][colIndex].state = selected ? 'selected' : 'normal';
    }
  }

  /**
   * Restart the game
   */
  function restart(): void {
    selectedPosition = null;
    isProcessing = false;
    gameStatus = 'playing';

    if (gameEngine && typeof gameEngine.initializeGame === 'function') {
      gameEngine.initializeGame();
      updateFromGameState();
    }
  }

  onMount(() => {
    if (autoStart) {
      initializeGame();
    }
  });

  onDestroy(() => {
    // Cleanup is handled by the parent PuzzleGame component
  });
</script>

<div class="visual-puzzle-game" data-testid="visual-puzzle-game">
  {#if gameEngine}
    <!-- Game Header -->
    <div class="game-header" data-testid="game-header">
      <div class="game-info">
        <div class="info-item">
          <span class="label">Score</span>
          <span class="value">{scoreInfo?.score || 0}</span>
        </div>
        <div class="info-item">
          <span class="label">Level</span>
          <span class="value">{levelInfo?.currentLevel || 1}</span>
        </div>
        <div class="info-item">
          <span class="label">Moves</span>
          <span class="value">{levelInfo?.movesRemaining || 0}</span>
        </div>
        <div class="info-item">
          <span class="label">Combo</span>
          <span class="value">{scoreInfo?.currentCombo || 0}x</span>
        </div>
      </div>

      <button class="restart-btn" on:click={restart} data-testid="restart-btn">
        🔄 Restart
      </button>
    </div>

    <!-- Game Board -->
    <div class="game-board-container" data-testid="game-board-container">
      <VisualGameBoard
        {grid}
        {tileSize}
        on:tileclick={(e) => handleTileClick(e.detail.position)}
      />
    </div>

    <!-- Game Status Overlay -->
    {#if gameStatus !== 'playing'}
      <div class="game-status-overlay" data-testid="game-status-overlay">
        <div class="status-card">
          {#if gameStatus === 'won'}
            <h2>🎉 Level Complete!</h2>
            <p>Congratulations! You completed the level.</p>
            <div class="stats">
              <p>Score: <strong>{scoreInfo?.score || 0}</strong></p>
              <p>Moves: <strong>{levelInfo?.movesRemaining || 0}</strong></p>
            </div>
          {:else if gameStatus === 'lost'}
            <h2>💀 Game Over</h2>
            <p>Out of moves! Try again.</p>
            <div class="stats">
              <p>Score: <strong>{scoreInfo?.score || 0}</strong></p>
            </div>
          {/if}
          <button class="play-again-btn" on:click={restart}>
            Play Again
          </button>
        </div>
      </div>
    {/if}
  {:else}
    <div class="loading" data-testid="loading">
      <p>Loading game...</p>
    </div>
  {/if}
</div>

<style>
  .visual-puzzle-game {
    width: 100%;
    max-width: 900px;
    margin: 0 auto;
    padding: 1rem;
    box-sizing: border-box;
  }

  .game-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border-radius: 12px;
    margin-bottom: 1rem;
    color: white;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  }

  .game-info {
    display: flex;
    gap: 2rem;
  }

  .info-item {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .info-item .label {
    font-size: 0.75rem;
    opacity: 0.8;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .info-item .value {
    font-size: 1.5rem;
    font-weight: bold;
    margin-top: 0.25rem;
  }

  .restart-btn {
    padding: 0.5rem 1rem;
    font-size: 1rem;
    background: white;
    color: #667eea;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    transition: all 150ms ease;
  }

  .restart-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  }

  .restart-btn:active {
    transform: translateY(0);
  }

  .game-board-container {
    position: relative;
  }

  .game-status-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .status-card {
    background: white;
    padding: 3rem;
    border-radius: 16px;
    text-align: center;
    max-width: 400px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  }

  .status-card h2 {
    margin: 0 0 1rem 0;
    font-size: 2rem;
  }

  .status-card p {
    margin: 0 0 1.5rem 0;
    color: #666;
  }

  .stats {
    margin: 1.5rem 0;
    padding: 1rem;
    background: #f5f5f5;
    border-radius: 8px;
  }

  .stats p {
    margin: 0.5rem 0;
    font-size: 1.1rem;
  }

  .play-again-btn {
    padding: 0.75rem 2rem;
    font-size: 1.1rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-weight: 600;
    transition: all 150ms ease;
  }

  .play-again-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  }

  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 400px;
    color: #666;
    font-size: 1.2rem;
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .visual-puzzle-game {
      padding: 0.5rem;
    }

    .game-header {
      flex-direction: column;
      gap: 1rem;
    }

    .game-info {
      gap: 1rem;
    }

    .info-item .value {
      font-size: 1.2rem;
    }

    .status-card {
      padding: 2rem;
      margin: 1rem;
    }

    .status-card h2 {
      font-size: 1.5rem;
    }
  }

  @media (max-width: 480px) {
    .game-info {
      gap: 0.75rem;
    }

    .info-item .label {
      font-size: 0.65rem;
    }

    .info-item .value {
      font-size: 1rem;
    }
  }
</style>
