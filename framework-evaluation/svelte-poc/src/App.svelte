<script lang="ts">
  import Grid from './components/Grid.svelte';
  import {
    initializeGrid,
    shuffleGrid,
    moveTile,
    isSolved,
    saveGameState,
    loadGameState,
  } from './utils/gameLogic';
  import type { GameState } from './types';

  let gameState: GameState = {
    grid: initializeGrid(),
    isWon: false,
    moves: 0,
  };

  // Load saved state on mount
  if (typeof window !== 'undefined') {
    const saved = loadGameState();
    if (saved) {
      gameState = {
        grid: saved.grid,
        isWon: isSolved(saved.grid),
        moves: saved.moves,
      };
    } else {
      newGame();
    }
  }

  // Save state on change
  $: {
    if (typeof window !== 'undefined') {
      saveGameState(gameState.grid, gameState.moves);
    }
  }

  function newGame() {
    const newGrid = shuffleGrid(initializeGrid());
    gameState = {
      grid: newGrid,
      isWon: false,
      moves: 0,
    };
  }

  function handleTileClick(row: number, col: number) {
    if (gameState.isWon) return;

    const newGrid = moveTile(gameState.grid, row, col);
    if (newGrid) {
      const moves = gameState.moves + 1;
      const won = isSolved(newGrid);

      gameState = {
        grid: newGrid,
        isWon: won,
        moves,
      };
    }
  }
</script>

<main>
  <h1>Svelte Puzzle POC</h1>

  <div class="info">
    <div class="moves">
      <strong>Moves:</strong> {gameState.moves}
    </div>
    <button class="button" on:click={newGame}>
      New Game
    </button>
  </div>

  {#if gameState.isWon}
    <div class="win-message">
      🎉 Congratulations! Puzzle solved in {gameState.moves} moves!
    </div>
  {/if}

  <Grid {gameState} grid={gameState.grid} onTileClick={handleTileClick} />

  <div class="info">
    <p class="instructions">
      Click tiles adjacent to the empty space to move them
    </p>
  </div>
</main>

<style>
  main {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px;
    max-width: 500px;
    margin: 0 auto;
  }

  h1 {
    font-size: 32px;
    margin-bottom: 20px;
    color: #333;
  }

  .info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    margin-bottom: 20px;
    gap: 10px;
  }

  .moves {
    font-size: 18px;
  }

  .button {
    padding: 10px 20px;
    font-size: 16px;
    background-color: #4A90E2;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .button:hover {
    background-color: #357ABD;
  }

  .win-message {
    padding: 15px;
    background-color: #4CAF50;
    color: white;
    border-radius: 4px;
    margin-bottom: 20px;
    font-size: 18px;
    text-align: center;
  }

  .instructions {
    color: #666;
    font-size: 14px;
    margin: 10px 0;
  }
</style>
