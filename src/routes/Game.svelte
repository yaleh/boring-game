<script lang="ts">
  import { onMount } from 'svelte';
  import { GameEngine } from '@engine/core/GameEngine';
  import { Board } from '@engine/systems/Board';

  let gameEngine: GameEngine;
  let boardState: any = null;

  onMount(() => {
    gameEngine = new GameEngine();
    boardState = gameEngine.getBoard().getState();
  });

  function goBack() {
    window.dispatchEvent(new CustomEvent('navigate', { detail: { route: 'menu' } }));
  }

  function makeMove(row: number, col: number) {
    if (gameEngine) {
      gameEngine.makeMove(row, col);
      boardState = gameEngine.getBoard().getState();
    }
  }
</script>

<div class="game">
  <div class="header">
    <button on:click={goBack} class="back-btn">← Back</button>
    <h2>Game</h2>
  </div>

  <div class="board">
    {#if boardState}
      <div class="grid">
        {#each boardState.grid as row, i}
          {#each row as cell, j}
            <button
              class="cell"
              class:filled={cell !== null}
              on:click={() => makeMove(i, j)}
            >
              {cell || ''}
            </button>
          {/each}
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .game {
    padding: 2rem;
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  }

  .header {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .back-btn {
    padding: 0.5rem 1rem;
    background: rgba(255, 255, 255, 0.2);
    border: none;
    border-radius: 4px;
    color: white;
    cursor: pointer;
  }

  .back-btn:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  h2 {
    color: white;
    margin: 0;
  }

  .board {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.5rem;
    background: white;
    padding: 1rem;
    border-radius: 8px;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  }

  .cell {
    width: 100px;
    height: 100px;
    border: 2px solid #ddd;
    border-radius: 8px;
    background: white;
    font-size: 2rem;
    cursor: pointer;
    transition: all 0.2s;
  }

  .cell:hover {
    background: #f5f5f5;
    transform: scale(1.05);
  }

  .cell.filled {
    background: #007bff;
    color: white;
  }
</style>
