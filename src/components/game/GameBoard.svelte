<script lang="ts">
  /**
   * GameBoard Component - Main puzzle game board
   * Integrates rendering pipeline with Svelte reactive UI
   * Stage 2.9 - Svelte Integration & UI Layer
   */

  import { onMount, onDestroy } from 'svelte';
  import { gameBoard, selectedTile, matchedTiles, fallingTiles, isGameActive, gameStatus } from '@svelte-bridge/GameEngineBridge';
  import type { Position, Grid } from '@engine/types';
  import { get } from 'svelte/store';

  // Props
  export let boardWidth: number = 8;
  export let boardHeight: number = 8;
  export let tileSize: number = 64;
  export let animateTransitions: boolean = true;

  // State
  let boardElement: HTMLDivElement;
  let gridElement: HTMLDivElement;
  let currentGrid: Grid | null = null;
  let cellElements: Map<string, HTMLButtonElement> = new Map();

  // Reactive variables
  $: grid = $gameBoard;
  $: selected = $selectedTile;
  $: matches = $matchedTiles;
  $: falling = $fallingTiles;
  $: isActive = $isGameActive;
  $: status = $gameStatus;

  // Responsive tile size
  let responsiveTileSize = tileSize;

  function handleResize(): void {
    if (!boardElement) return;

    const boardWidth = boardElement.clientWidth;
    const availableWidth = boardWidth - 32; // Account for padding

    // Calculate tile size based on viewport
    const tileSizeByWidth = Math.floor(availableWidth / boardWidth);
    const maxTileSize = 80;
    const minTileSize = 40;

    responsiveTileSize = Math.max(
      minTileSize,
      Math.min(maxTileSize, tileSizeByWidth)
    );
  }

  /**
   * Handle cell click
   */
  function handleCellClick(row: number, col: number): void {
    if (!isActive || !grid) return;

    const position: Position = { x: col, y: row };

    // Dispatch click event
    const event = new CustomEvent('tileclick', {
      detail: { position, grid },
      bubbles: true
    });
    boardElement.dispatchEvent(event);
  }

  /**
   * Handle keyboard navigation
   */
  function handleKeydown(event: KeyboardEvent, row: number, col: number): void {
    if (!isActive) return;

    let newRow = row;
    let newCol = col;

    switch (event.key) {
      case 'ArrowUp':
        newRow = Math.max(0, row - 1);
        break;
      case 'ArrowDown':
        newRow = Math.min(boardHeight - 1, row + 1);
        break;
      case 'ArrowLeft':
        newCol = Math.max(0, col - 1);
        break;
      case 'ArrowRight':
        newCol = Math.min(boardWidth - 1, col + 1);
        break;
      case 'Enter':
      case ' ':
        handleCellClick(row, col);
        event.preventDefault();
        return;
      default:
        return;
    }

    event.preventDefault();

    // Focus new cell
    const key = `${newRow}-${newCol}`;
    const nextElement = cellElements.get(key);
    if (nextElement) {
      nextElement.focus();
    }
  }

  /**
   * Get cell classes based on state
   */
  function getCellClasses(row: number, col: number): string {
    const classes = ['cell'];

    const key = `${row}-${col}`;
    const isSelected = selected && selected.x === col && selected.y === row;
    const isMatched = matches.some(p => p.x === col && p.y === row);
    const isFalling = falling.some(p => p.x === col && p.y === row);

    if (isSelected) classes.push('selected');
    if (isMatched) classes.push('matched');
    if (isFalling) classes.push('falling');

    return classes.join(' ');
  }

  /**
   * Check if cell is interactive
   */
  function isCellInteractive(row: number, col: number): boolean {
    return isActive && status === 'playing';
  }

  onMount(() => {
    handleResize();
    window.addEventListener('resize', handleResize);
  });

  onDestroy(() => {
    window.removeEventListener('resize', handleResize);
  });
</script>

<svelte:window on:resize={handleResize} />

<div
  class="game-board"
  bind:this={boardElement}
  data-testid="game-board"
  style="--tile-size: {responsiveTileSize}px;"
  aria-label="Puzzle game board"
  role="application"
>
  <div
    class="board-grid"
    bind:this={gridElement}
    data-testid="game-grid"
    role="grid"
    aria-rowcount={boardHeight}
    aria-colcount={boardWidth}
    style="grid-template-columns: repeat({boardWidth}, var(--tile-size)); grid-template-rows: repeat({boardHeight}, var(--tile-size));"
  >
    {#if grid}
      {#each grid as row, rowIndex}
        {#each row as cell, colIndex}
          <button
            class={getCellClasses(rowIndex, colIndex)}
            class:interactive={isCellInteractive(rowIndex, colIndex)}
            data-testid="cell-{rowIndex}-{colIndex}"
            data-row={rowIndex}
            data-col={colIndex}
            data-value={cell?.value || 0}
            disabled={!isCellInteractive(rowIndex, colIndex)}
            on:click={() => handleCellClick(rowIndex, colIndex)}
            on:keydown={(e) => handleKeydown(e, rowIndex, colIndex)}
            on:contextmenu|preventDefault
            role="gridcell"
            aria-selected={selected && selected.x === colIndex && selected.y === rowIndex}
            aria-label={`Row {rowIndex + 1}, Column {colIndex + 1}{cell?.value ? ', Value: ' + cell.value : ''}`}
            tabindex={0}
          >
            {#if cell}
              <span class="cell-value">{cell.value}</span>
            {/if}
          </button>
        {/each}
      {/each}
    {:else}
      <!-- Loading state -->
      {#each Array(boardHeight) as _, rowIndex}
        {#each Array(boardWidth) as __, colIndex}
          <div
            class="cell loading"
            data-testid="cell-{rowIndex}-{colIndex}"
            aria-hidden="true"
          />
        {/each}
      {/each}
    {/if}
  </div>

  <!-- Board overlay for game over state -->
  {#if status === 'won' || status === 'lost'}
    <div class="board-overlay" data-testid="board-overlay" role="dialog" aria-modal="true">
      <div class="overlay-content">
        <h2>{status === 'won' ? 'Congratulations!' : 'Game Over'}</h2>
        <p>{status === 'won' ? 'You won the game!' : 'Try again!'}</p>
      </div>
    </div>
  {/if}
</div>

<style>
  .game-board {
    position: relative;
    width: 100%;
    max-width: 640px;
    margin: 0 auto;
    padding: 1rem;
    box-sizing: border-box;
  }

  .board-grid {
    display: grid;
    gap: 4px;
    width: 100%;
    background: var(--board-bg, #f0f0f0);
    padding: 8px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .cell {
    width: var(--tile-size);
    height: var(--tile-size);
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--cell-bg, #fff);
    border: 2px solid var(--cell-border, #ddd);
    border-radius: 8px;
    cursor: pointer;
    transition: all 150ms ease;
    position: relative;
    overflow: hidden;
  }

  .cell.loading {
    background: var(--cell-loading, #e0e0e0);
    animation: pulse 1.5s ease-in-out infinite;
  }

  .cell.interactive:hover {
    background: var(--cell-hover, #f5f5f5);
    border-color: var(--cell-border-hover, #ccc);
    transform: translateY(-2px);
  }

  .cell.interactive:active {
    transform: translateY(0);
  }

  .cell.selected {
    background: var(--cell-selected-bg, #e3f2fd);
    border-color: var(--cell-selected-border, #2196f3);
    box-shadow: 0 0 0 2px rgba(33, 150, 243, 0.3);
  }

  .cell.matched {
    animation: matched 300ms ease;
    background: var(--cell-matched-bg, #4caf50);
    border-color: var(--cell-matched-border, #4caf50);
  }

  .cell.falling {
    animation: falling 500ms ease-in;
  }

  .cell-value {
    font-size: calc(var(--tile-size) * 0.4);
    font-weight: bold;
    color: var(--cell-value-color, #333);
    user-select: none;
    pointer-events: none;
  }

  .cell:focus {
    outline: 2px solid var(--focus-color, #2196f3);
    outline-offset: 2px;
  }

  .cell:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }

  .board-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    z-index: 100;
  }

  .overlay-content {
    background: white;
    padding: 2rem;
    border-radius: 12px;
    text-align: center;
    max-width: 400px;
    width: 90%;
  }

  .overlay-content h2 {
    margin: 0 0 1rem 0;
    font-size: 2rem;
    color: #333;
  }

  .overlay-content p {
    margin: 0;
    font-size: 1.2rem;
    color: #666;
  }

  /* Animations */
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }

  @keyframes matched {
    0% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.1);
    }
    100% {
      transform: scale(1);
    }
  }

  @keyframes falling {
    0% {
      transform: translateY(-20px);
      opacity: 0;
    }
    100% {
      transform: translateY(0);
      opacity: 1;
    }
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .game-board {
      padding: 0.5rem;
      max-width: 100%;
    }

    .cell {
      border-width: 1px;
    }

    .cell-value {
      font-size: calc(var(--tile-size) * 0.35);
    }
  }

  @media (max-width: 480px) {
    .board-grid {
      gap: 2px;
      padding: 4px;
    }

    .cell {
      border-radius: 4px;
    }

    .overlay-content {
      padding: 1.5rem;
    }

    .overlay-content h2 {
      font-size: 1.5rem;
    }

    .overlay-content p {
      font-size: 1rem;
    }
  }

  /* High contrast mode support */
  @media (prefers-contrast: high) {
    .cell {
      border-width: 3px;
    }

    .cell.selected {
      border-width: 4px;
      box-shadow: none;
    }
  }

  /* Reduced motion support */
  @media (prefers-reduced-motion: reduce) {
    .cell,
    .cell.interactive:hover,
    .cell.interactive:active {
      transition: none;
    }

    .cell.matched {
      animation: none;
    }

    .cell.falling {
      animation: none;
    }
  }
</style>
