/**
 * VisualGameBoard Component - Sprite-based tile rendering
 * Integrates VisualAssetSystem for beautiful tile graphics
 * Iteration 3.2: Visual Assets Integration
 */

<script lang="ts">
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import type { PuzzleGrid, PuzzleTile } from '@engine/puzzle/types';
  import type { Position } from '@engine/types';

  // Props
  export let grid: PuzzleGrid = [];
  export let tileSize: number = 64;
  export let animateTransitions: boolean = true;
  export let enableSprites: boolean = true;

  // State
  let boardElement: HTMLDivElement;
  let isAssetsLoaded = true; // Always true for inline SVG sprites
  let loadingProgress = 100;

  const dispatch = createEventDispatcher<{
    tileclick: { position: Position; tile: PuzzleTile };
  }>();

  // Reactive variables
  $: gridSize = {
    width: grid[0]?.length || 0,
    height: grid.length
  };

  /**
   * Initialize visual asset system
   */
  async function initializeVisualAssets(): Promise<void> {
    try {
      // Create AssetManager (would be injected in real app)
      const mockEventEmitter = {
        emit: () => {}
      };
      assetManager = new AssetManager(mockEventEmitter as any);

      // Create VisualAssetSystem with config
      visualAssetSystem = new VisualAssetSystem(assetManager, {
        tileSize,
        // In a real implementation, these would be actual asset paths
        // For now, we'll use SVG data URLs for lightweight sprites
        sprites: [
          { tileType: 'red', state: 'normal', atlasId: 'tiles', spriteId: 'red-normal' },
          { tileType: 'blue', state: 'normal', atlasId: 'tiles', spriteId: 'blue-normal' },
          { tileType: 'green', state: 'normal', atlasId: 'tiles', spriteId: 'green-normal' },
          { tileType: 'yellow', state: 'normal', atlasId: 'tiles', spriteId: 'yellow-normal' },
          { tileType: 'purple', state: 'normal', atlasId: 'tiles', spriteId: 'purple-normal' },
          { tileType: 'orange', state: 'normal', atlasId: 'tiles', spriteId: 'orange-normal' },
          { tileType: 'red', state: 'selected', atlasId: 'tiles', spriteId: 'red-selected' },
          { tileType: 'blue', state: 'selected', atlasId: 'tiles', spriteId: 'blue-selected' },
          { tileType: 'green', state: 'selected', atlasId: 'tiles', spriteId: 'green-selected' },
          { tileType: 'yellow', state: 'selected', atlasId: 'tiles', spriteId: 'yellow-selected' },
          { tileType: 'purple', state: 'selected', atlasId: 'tiles', spriteId: 'purple-selected' },
          { tileType: 'orange', state: 'selected', atlasId: 'tiles', spriteId: 'orange-selected' }
        ]
      });

      await visualAssetSystem.init();
      isAssetsLoaded = true;
      loadingProgress = 100;
    } catch (error) {
      console.error('Failed to initialize visual assets:', error);
      // Continue without sprites - fallback to colored tiles
      isAssetsLoaded = false;
    }
  }

  /**
   * Handle tile click
   */
  function handleTileClick(tile: PuzzleTile | null, row: number, col: number): void {
    if (!tile) return;

    const position: Position = { x: col, y: row };
    dispatch('tileclick', { position, tile });
  }

  /**
   * Get CSS background image for sprite (inline SVG for lightweight sprites)
   */
  function getSpriteStyle(tile: PuzzleTile | null): string {
    if (!tile) return '';

    // Generate SVG sprite dynamically based on tile type
    const colorMap: Record<string, string> = {
      red: '#e74c3c',
      blue: '#3498db',
      green: '#2ecc71',
      yellow: '#f1c40f',
      purple: '#9b59b6',
      orange: '#e67e22'
    };

    const color = colorMap[tile.type] || '#95a5a6';

    // Add visual effects based on state
    let effects = '';
    if (tile.state === 'selected') {
      effects = `
        <circle cx="${tileSize / 2}" cy="${tileSize / 2}" r="${tileSize / 2 - 4}"
          fill="none" stroke="#fff" stroke-width="3" opacity="0.8"/>
      `;
    } else if (tile.state === 'matched') {
      effects = `
        <circle cx="${tileSize / 2}" cy="${tileSize / 2}" r="${tileSize / 3}"
          fill="${color}22" stroke="#fff" stroke-width="2" opacity="0.6"/>
      `;
    }

    // Create SVG sprite
    const svg = `
      <svg width="${tileSize}" height="${tileSize}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${color};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${color}dd;stop-opacity:1" />
          </linearGradient>
          <filter id="shadow">
            <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.3"/>
          </filter>
        </defs>
        <rect x="2" y="2" width="${tileSize - 4}" height="${tileSize - 4}"
          rx="8" fill="url(#grad)" stroke="${color}aa" stroke-width="2" filter="url(#shadow)"/>
        <circle cx="${tileSize / 2}" cy="${tileSize / 2}" r="${tileSize / 4}"
          fill="#fff" opacity="0.2"/>
        ${effects}
      </svg>
    `;

    const encoded = encodeURIComponent(svg)
      .replace(/'/g, '%27')
      .replace(/"/g, '%22');

    return `background-image: url("data:image/svg+xml,${encoded}"); background-size: contain; background-repeat: no-repeat; background-position: center;`;
  }

  /**
   * Get tile classes based on state
   */
  function getTileClasses(tile: PuzzleTile | null): string {
    const classes = ['tile'];

    if (!tile) {
      classes.push('empty');
      return classes.join(' ');
    }

    classes.push(`tile-${tile.type}`);

    if (tile.state === 'selected') classes.push('selected');
    if (tile.state === 'matched') classes.push('matched');
    if (tile.state === 'falling') classes.push('falling');
    if (tile.state === 'exploding') classes.push('exploding');

    return classes.join(' ');
  }

  /**
   * Get fallback background color
   */
  function getFallbackColor(tile: PuzzleTile | null): string {
    if (!tile) return 'transparent';

    const colorMap: Record<string, string> = {
      red: '#e74c3c',
      blue: '#3498db',
      green: '#2ecc71',
      yellow: '#f1c40f',
      purple: '#9b59b6',
      orange: '#e67e22'
    };

    return colorMap[tile.type] || '#95a5a6';
  }

  onMount(() => {
    // Inline SVG sprites don't need async loading
  });

  onDestroy(() => {
    // Cleanup handled by Svelte automatically
  });
</script>

<div
  class="visual-game-board"
  bind:this={boardElement}
  data-testid="visual-game-board"
  style="--tile-size: {tileSize}px; --grid-width: {gridSize.width}; --grid-height: {gridSize.height};"
  role="application"
  aria-label="Puzzle game board with visual tiles"
>
  {#if !isAssetsLoaded}
    <div class="loading-overlay" data-testid="loading-overlay">
      <div class="loading-content">
        <div class="spinner"></div>
        <p class="loading-text">Loading assets... {loadingProgress}%</p>
      </div>
    </div>
  {:else}
    <div
      class="board-grid"
      data-testid="board-grid"
      role="grid"
      aria-rowcount={gridSize.height}
      aria-colcount={gridSize.width}
    >
      {#each grid as row, rowIndex}
        {#each row as tile, colIndex}
          <button
            class={getTileClasses(tile)}
            class:interactive={!!tile}
            data-testid="tile-{rowIndex}-{colIndex}"
            disabled={!tile}
            on:click={() => handleTileClick(tile, rowIndex, colIndex)}
            on:contextmenu|preventDefault
            role="gridcell"
            aria-label={`Tile at row ${rowIndex + 1}, column ${colIndex + 1}${tile ? ', Type: ' + tile.type : ', Empty'}`}
            tabindex={0}
            style="
              {getSpriteStyle(tile)}
              {!tile ? '' : `background-color: ${getFallbackColor(tile)}33;`}
            "
          >
            {#if !tile}
              <span class="tile-empty-indicator"></span>
            {/if}
          </button>
        {/each}
      {/each}
    </div>
  {/if}
</div>

<style>
  .visual-game-board {
    position: relative;
    width: 100%;
    max-width: 800px;
    margin: 0 auto;
    padding: 1rem;
    box-sizing: border-box;
  }

  .loading-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    border-radius: 8px;
  }

  .loading-content {
    text-align: center;
    color: white;
  }

  .spinner {
    width: 48px;
    height: 48px;
    border: 4px solid rgba(255, 255, 255, 0.2);
    border-top-color: white;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto 1rem;
  }

  .loading-text {
    margin: 0;
    font-size: 1rem;
    font-weight: 500;
  }

  .board-grid {
    display: grid;
    grid-template-columns: repeat(var(--grid-width), var(--tile-size));
    grid-template-rows: repeat(var(--grid-height), var(--tile-size));
    gap: 4px;
    width: 100%;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 12px;
    border-radius: 12px;
    box-shadow:
      0 4px 16px rgba(0, 0, 0, 0.2),
      inset 0 2px 4px rgba(255, 255, 255, 0.1);
  }

  .tile {
    width: var(--tile-size);
    height: var(--tile-size);
    border: none;
    border-radius: 8px;
    cursor: default;
    transition: all 150ms ease;
    position: relative;
    overflow: hidden;
    box-shadow:
      0 2px 4px rgba(0, 0, 0, 0.2),
      inset 0 1px 2px rgba(255, 255, 255, 0.2);
  }

  .tile.empty {
    background: transparent !important;
    box-shadow: none;
    cursor: default;
  }

  .tile.interactive {
    cursor: pointer;
  }

  .tile.interactive:hover {
    transform: translateY(-2px) scale(1.05);
    box-shadow:
      0 4px 12px rgba(0, 0, 0, 0.3),
      inset 0 1px 2px rgba(255, 255, 255, 0.3);
  }

  .tile.interactive:active {
    transform: translateY(0) scale(0.98);
  }

  .tile.selected {
    animation: selected-pulse 1s ease-in-out infinite;
    box-shadow:
      0 0 0 3px #fff,
      0 0 16px rgba(255, 255, 255, 0.8);
  }

  .tile.matched {
    animation: matched-pop 300ms ease forwards;
  }

  .tile.falling {
    animation: falling-in 500ms cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }

  .tile.exploding {
    animation: explode 400ms ease-out forwards;
  }

  .tile-empty-indicator {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 60%;
    height: 60%;
    border: 2px dashed rgba(255, 255, 255, 0.3);
    border-radius: 4px;
  }

  /* Animations */
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes selected-pulse {
    0%, 100% {
      filter: brightness(1);
    }
    50% {
      filter: brightness(1.3);
    }
  }

  @keyframes matched-pop {
    0% {
      transform: scale(1);
      opacity: 1;
    }
    50% {
      transform: scale(1.2);
      filter: brightness(1.5);
    }
    100% {
      transform: scale(0);
      opacity: 0;
    }
  }

  @keyframes falling-in {
    0% {
      transform: translateY(-100px) rotate(-5deg);
      opacity: 0;
    }
    100% {
      transform: translateY(0) rotate(0);
      opacity: 1;
    }
  }

  @keyframes explode {
    0% {
      transform: scale(1);
      opacity: 1;
    }
    100% {
      transform: scale(1.5);
      opacity: 0;
      filter: blur(2px);
    }
  }

  /* Responsive design */
  @media (max-width: 768px) {
    .visual-game-board {
      padding: 0.5rem;
      max-width: 100%;
    }

    .board-grid {
      gap: 2px;
      padding: 8px;
    }

    .tile {
      border-radius: 4px;
    }
  }

  @media (max-width: 480px) {
    .board-grid {
      gap: 1px;
      padding: 6px;
    }

    .tile {
      border-radius: 2px;
    }
  }

  /* High contrast mode support */
  @media (prefers-contrast: high) {
    .tile {
      border: 2px solid white;
    }
  }

  /* Reduced motion support */
  @media (prefers-reduced-motion: reduce) {
    .tile,
    .tile.interactive:hover,
    .tile.interactive:active,
    .tile.selected,
    .tile.matched,
    .tile.falling,
    .tile.exploding {
      animation: none;
      transition: none;
    }
  }
</style>
