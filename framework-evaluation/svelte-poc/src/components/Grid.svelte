<script lang="ts">
  import type { Grid as GridType, Tile } from '../types';

  export let grid: GridType;
  export let onTileClick: (row: number, col: number) => void;

  function handleClick(row: number, col: number, tile: Tile) {
    if (tile.value !== 0) {
      onTileClick(row, col);
    }
  }
</script>

<div class="grid">
  {#each grid as row, rowIndex}
    {#each row as tile, colIndex}
      <div
        class="cell {tile.value === 0 ? 'empty' : 'tile'}"
        class:cursor-pointer={tile.value !== 0}
        on:click={() => handleClick(rowIndex, colIndex, tile)}
      >
        {#if tile.value !== 0}
          <span>{tile.value}</span>
        {/if}
      </div>
    {/each}
  {/each}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(3, 100px);
    grid-template-rows: repeat(3, 100px);
    gap: 4px;
    background-color: #ccc;
    padding: 8px;
    border-radius: 8px;
  }

  .cell {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    user-select: none;
    transition: transform 0.1s;
  }

  .tile {
    background-color: #4A90E2;
    color: white;
    font-size: 32px;
    font-weight: bold;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }

  .tile:hover {
    transform: scale(1.05);
  }

  .cursor-pointer {
    cursor: pointer;
  }

  .empty {
    background-color: transparent;
  }

  span {
    pointer-events: none;
  }
</style>
