<script lang="ts">
  /**
   * Game Component - Main game container
   * Integrates all components: GameBoard, HUD, Controls, Menus
   * Stage 2.9 - Svelte Integration & UI Layer
   */

  import { onMount, onDestroy } from 'svelte';
  import { gameState, gameStatus, renderStats, performanceMetrics } from '@svelte-bridge/GameEngineBridge';
  import GameBoard from './GameBoard.svelte';
  import ScoreHUD from '../ui/ScoreHUD.svelte';
  import TimerHUD from '../ui/TimerHUD.svelte';
  import LevelHUD from '../ui/LevelHUD.svelte';
  import GameControls from '../ui/GameControls.svelte';
  import MainMenu from '../ui/MainMenu.svelte';
  import PauseMenu from '../ui/PauseMenu.svelte';
  import GameOverScreen from '../ui/GameOverScreen.svelte';

  // Props
  export let showDebug: boolean = false;
  export let compactMode: boolean = false;

  // State
  let showMainMenu = true;
  let showPauseMenu = false;
  let showGameOver = false;
  let lastWonState: boolean = false;

  // Reactive variables
  $: game = $gameState;
  $: status = $gameStatus;
  $: stats = $renderStats;
  $: perf = $performanceMetrics;

  // Check state transitions
  $: if (status === 'idle' && game) {
    showMainMenu = false;
    showPauseMenu = false;
    showGameOver = false;
  } else if (status === 'paused') {
    showPauseMenu = true;
    showGameOver = false;
  } else if (status === 'won' || status === 'lost') {
    showPauseMenu = false;
    showGameOver = true;
    lastWonState = status === 'won';
  } else if (status === 'playing') {
    showMainMenu = false;
    showPauseMenu = false;
    showGameOver = false;
  }

  // Event handlers
  function handleStartGame(): void {
    showMainMenu = false;
    // Dispatch game:start event
    const event = new CustomEvent('game:start', { bubbles: true });
    dispatchEvent(event);
  }

  function handleResume(): void {
    showPauseMenu = false;
    const event = new CustomEvent('game:resume', { bubbles: true });
    dispatchEvent(event);
  }

  function handleRestart(): void {
    showPauseMenu = false;
    showGameOver = false;
    const event = new CustomEvent('game:restart', { bubbles: true });
    dispatchEvent(event);
  }

  function handleMainMenu(): void {
    showPauseMenu = false;
    showGameOver = false;
    showMainMenu = true;
    const event = new CustomEvent('game:mainmenu', { bubbles: true });
    dispatchEvent(event);
  }

  function handleNextLevel(): void {
    showGameOver = false;
    const event = new CustomEvent('game:nextlevel', { bubbles: true });
    dispatchEvent(event);
  }

  function handleTileClick(event: CustomEvent): void {
    // Forward tile click to parent
    const customEvent = new CustomEvent('tileclick', {
      detail: event.detail,
      bubbles: true
    });
    dispatchEvent(customEvent);
  }

  function handleShowSettings(): void {
    const event = new CustomEvent('showsettings', { bubbles: true });
    dispatchEvent(event);
  }

  function handleShowStats(): void {
    const event = new CustomEvent('showstats', { bubbles: true });
    dispatchEvent(event);
  }

  onMount(() => {
    // Focus management for accessibility
    const handleKeydown = (e: KeyboardEvent) => {
      // ESC to pause (when playing)
      if (e.key === 'Escape' && status === 'playing') {
        handleRestart();
      }

      // 'H' for hint
      if (e.key.toLowerCase() === 'h' && status === 'playing') {
        const event = new CustomEvent('game:hint', { bubbles: true });
        dispatchEvent(event);
      }

      // 'R' for restart
      if (e.key.toLowerCase() === 'r' && status === 'playing') {
        handleRestart();
      }
    };

    window.addEventListener('keydown', handleKeydown);
  });
</script>

<div
  class="game-container"
  class:compact={compactMode}
  data-testid="game-container"
>
  <!-- Main Menu -->
  {#if showMainMenu}
    <MainMenu on:startgame={handleStartGame} on:showsettings={handleShowSettings} on:showstats={handleShowStats} />
  {:else}
    <!-- Game HUD -->
    <header class="game-hud" data-testid="game-hud">
      <div class="hud-left">
        <ScoreHUD size="medium" />
      </div>
      <div class="hud-center">
        <TimerHUD size="medium" />
      </div>
      <div class="hud-right">
        <LevelHUD size="medium" />
      </div>
    </header>

    <!-- Main Game Board -->
    <main class="game-main" data-testid="game-main">
      <GameBoard
        on:tileclick={handleTileClick}
        boardWidth={8}
        boardHeight={8}
      />
    </main>

    <!-- Game Controls -->
    <footer class="game-footer" data-testid="game-footer">
      <GameControls variant="horizontal" showLabels={true} />
    </footer>
  {/if}

  <!-- Pause Menu Overlay -->
  {#if showPauseMenu}
    <PauseMenu
      on:resume={handleResume}
      on:restart={handleRestart}
      on:showsettings={handleShowSettings}
      on:mainmenu={handleMainMenu}
    />
  {/if}

  <!-- Game Over Screen Overlay -->
  {#if showGameOver}
    <GameOverScreen
      won={lastWonState}
      on:nextlevel={handleNextLevel}
      on:restart={handleRestart}
      on:mainmenu={handleMainMenu}
    />
  {/if}

  <!-- Debug Panel -->
  {#if showDebug}
    <div class="debug-panel" data-testid="debug-panel" role="complementary" aria-label="Debug information">
      <h3 class="debug-title">Debug Info</h3>

      <div class="debug-section">
        <h4 class="debug-label">Game State</h4>
        <p class="debug-value">{status}</p>
      </div>

      <div class="debug-section">
        <h4 class="debug-label">FPS</h4>
        <p class="debug-value">{perf.fps.toFixed(0)}</p>
      </div>

      <div class="debug-section">
        <h4 class="debug-label">Frame Time</h4>
        <p class="debug-value">{perf.frameTime.toFixed(2)}ms</p>
      </div>

      <div class="debug-section">
        <h4 class="debug-label">Memory</h4>
        <p class="debug-value">{(perf.memoryUsage / 1024 / 1024).toFixed(2)}MB</p>
      </div>

      {#if stats}
        <div class="debug-section">
          <h4 class="debug-label">Sprites</h4>
          <p class="debug-value">{stats.spritesRendered}</p>
        </div>

        <div class="debug-section">
          <h4 class="debug-label">Draw Calls</h4>
          <p class="debug-value">{stats.drawCalls}</p>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .game-container {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: var(--game-bg, linear-gradient(180deg, #f5f7fa 0%, #c3cfe2 100%));
    position: relative;
  }

  .game-hud {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 1rem;
    padding: 1rem 2rem;
    background: var(--hud-container-bg, rgba(255, 255, 255, 0.95));
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    z-index: 10;
  }

  .hud-left,
  .hud-right {
    display: flex;
    justify-content: flex-start;
  }

  .hud-right {
    justify-content: flex-end;
  }

  .hud-center {
    display: flex;
    justify-content: center;
  }

  .game-main {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    overflow: auto;
  }

  .game-footer {
    padding: 1rem 2rem;
    background: var(--footer-bg, rgba(255, 255, 255, 0.95));
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
    display: flex;
    justify-content: center;
    z-index: 10;
  }

  /* Compact mode */
  .game-container.compact {
    font-size: 0.9rem;
  }

  .compact .game-hud {
    padding: 0.75rem 1rem;
  }

  .compact .game-main {
    padding: 1rem;
  }

  .compact .game-footer {
    padding: 0.75rem 1rem;
  }

  /* Debug Panel */
  .debug-panel {
    position: fixed;
    top: 1rem;
    right: 1rem;
    background: rgba(0, 0, 0, 0.85);
    color: #00ff00;
    padding: 1rem;
    border-radius: 8px;
    font-family: 'Courier New', monospace;
    font-size: 0.75rem;
    min-width: 200px;
    z-index: 1001;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }

  .debug-title {
    margin: 0 0 0.75rem 0;
    font-size: 0.875rem;
    font-weight: bold;
    color: #00ffff;
    text-transform: uppercase;
  }

  .debug-section {
    margin-bottom: 0.5rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgba(0, 255, 0, 0.2);
  }

  .debug-section:last-child {
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }

  .debug-label {
    margin: 0 0 0.25rem 0;
    font-size: 0.625rem;
    font-weight: bold;
    color: #ffff00;
    text-transform: uppercase;
  }

  .debug-value {
    margin: 0;
    font-size: 0.75rem;
    color: #00ff00;
  }

  /* Responsive Design */
  @media (max-width: 1024px) {
    .game-hud {
      grid-template-columns: 1fr;
      gap: 0.75rem;
    }

    .hud-left,
    .hud-center,
    .hud-right {
      justify-content: center;
    }
  }

  @media (max-width: 768px) {
    .game-hud {
      padding: 0.75rem 1rem;
    }

    .game-main {
      padding: 1rem;
    }

    .game-footer {
      padding: 0.75rem 1rem;
    }

    .debug-panel {
      top: 0.5rem;
      right: 0.5rem;
      left: 0.5rem;
      font-size: 0.6875rem;
      min-width: auto;
    }
  }

  @media (max-width: 480px) {
    .game-hud {
      padding: 0.5rem;
      gap: 0.5rem;
    }

    .game-main {
      padding: 0.5rem;
    }

    .game-footer {
      padding: 0.5rem;
    }

    .debug-panel {
      font-size: 0.625rem;
      padding: 0.75rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .game-hud,
    .game-footer {
      border-top: 2px solid #000;
      border-bottom: 2px solid #000;
    }
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    * {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
</style>
