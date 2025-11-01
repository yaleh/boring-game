<script lang="ts">
  /**
   * PauseMenu Component - Game pause menu
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { gameStats } from '@svelte-bridge/GameEngineBridge';

  export let showStats: boolean = false;

  $: stats = $gameStats;

  function dispatchResume(): void {
    const event = new CustomEvent('resume', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchRestart(): void {
    const event = new CustomEvent('restart', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowSettings(): void {
    const event = new CustomEvent('showsettings', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchMainMenu(): void {
    const event = new CustomEvent('mainmenu', { bubbles: true });
    dispatchEvent(event);
  }
</script>

<div
  class="pause-menu"
  data-testid="pause-menu"
  role="dialog"
  aria-modal="true"
  aria-labelledby="pause-title"
>
  <div class="menu-content">
    <h2 id="pause-title" class="menu-title" tabindex="-1">
      Game Paused
    </h2>

    {#if showStats}
      <div class="menu-stats" data-testid="pause-stats">
        <div class="stat-row">
          <span class="stat-label">Current Score</span>
          <span class="stat-value">{stats.bestScore.toLocaleString()}</span>
        </div>
      </div>
    {/if}

    <div class="menu-actions" role="group" aria-label="Pause menu actions">
      <button
        class="menu-button primary"
        on:click={dispatchResume}
        aria-label="Resume game"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <polygon points="8,5 19,12 8,19" />
        </svg>
        Resume
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchRestart}
        aria-label="Restart game"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 6V3L8 7l4 4V8c2.757 0 5 2.243 5 5 0 1.021-.309 1.974-.843 2.773l1.46 1.46A6.963 6.963 0 0 0 19 13c0-3.859-3.141-7-7-7zm-5.617 3.773A6.963 6.963 0 0 0 5 13c0 3.859 3.141 7 7 7v3l4-4-4-4v3c-2.757 0-5-2.243-5-5 0-1.021.309-1.974.843-2.773L5.147 7.56A6.963 6.963 0 0 0 7 11c0 2.757-2.243 5-5 5z"/>
        </svg>
        Restart
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchShowSettings}
        aria-label="Open settings"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.07-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.74,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.07,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.47-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>
        </svg>
        Settings
      </button>

      <button
        class="menu-button danger"
        on:click={dispatchMainMenu}
        aria-label="Return to main menu"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
        </svg>
        Main Menu
      </button>
    </div>
  </div>
</div>

<style>
  .pause-menu {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    z-index: 1000;
  }

  .menu-content {
    background: var(--menu-content-bg, rgba(255, 255, 255, 0.98));
    border-radius: 16px;
    padding: 2.5rem 2rem;
    max-width: 450px;
    width: 100%;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
    text-align: center;
  }

  .menu-title {
    margin: 0 0 1.5rem 0;
    font-size: 2rem;
    font-weight: 700;
    color: var(--menu-title-color, #333);
  }

  .menu-stats {
    margin-bottom: 2rem;
    padding: 1.5rem;
    background: var(--stats-bg, rgba(0, 0, 0, 0.05));
    border-radius: 12px;
  }

  .stat-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stat-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--stat-label-color, #666);
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: bold;
    color: var(--stat-value-color, #333);
  }

  .menu-actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .menu-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 0.875rem 1.25rem;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 200ms ease;
    min-height: 48px;
  }

  .menu-button.primary {
    background: linear-gradient(135deg, var(--primary-start, #4caf50) 0%, var(--primary-end, #45a049) 100%);
    color: white;
  }

  .menu-button.primary:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(76, 175, 80, 0.4);
  }

  .menu-button.secondary {
    background: var(--secondary-bg, #f0f0f0);
    color: var(--secondary-color, #333);
  }

  .menu-button.secondary:hover {
    background: var(--secondary-hover, #e0e0e0);
  }

  .menu-button.danger {
    background: var(--danger-bg, #f44336);
    color: white;
  }

  .menu-button.danger:hover {
    background: var(--danger-hover, #d32f2f);
  }

  .menu-button:focus-visible {
    outline: 3px solid var(--focus-color, #2196f3);
    outline-offset: 2px;
  }

  .button-icon {
    width: 22px;
    height: 22px;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .menu-content {
      padding: 2rem 1.5rem;
    }

    .menu-title {
      font-size: 1.75rem;
    }
  }

  @media (max-width: 480px) {
    .pause-menu {
      padding: 0.5rem;
    }

    .menu-content {
      padding: 1.5rem 1rem;
    }

    .menu-title {
      font-size: 1.5rem;
    }

    .menu-button {
      padding: 0.75rem 1rem;
      font-size: 0.875rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .menu-content {
      border: 3px solid #000;
    }
  }
</style>
