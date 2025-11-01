<script lang="ts">
  /**
   * MainMenu Component - Game main menu
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { gameStats, startGame } from '@svelte-bridge/GameEngineBridge';

  export let showStats: boolean = true;

  $: stats = $gameStats;

  // Start game function
  function handleStartGame(): void {
    startGame();
  }

  function dispatchShowSettings(): void {
    const event = new CustomEvent('showsettings', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowStats(): void {
    const event = new CustomEvent('showstats', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowAchievements(): void {
    const event = new CustomEvent('showachievements', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowLevels(): void {
    const event = new CustomEvent('showlevels', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowHighScores(): void {
    const event = new CustomEvent('showhighscores', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchShowTutorial(): void {
    const event = new CustomEvent('showtutorial', { bubbles: true });
    dispatchEvent(event);
  }
</script>

<div
  class="main-menu"
  data-testid="main-menu"
  role="dialog"
  aria-modal="true"
  aria-labelledby="menu-title"
>
  <div class="menu-content">
    <h1 id="menu-title" class="game-title" tabindex="-1">
      Puzzle Game
    </h1>

    <p class="game-subtitle">Match tiles to win!</p>

    {#if showStats}
      <div class="menu-stats" data-testid="menu-stats">
        <div class="stat-item">
          <span class="stat-label">Games Played</span>
          <span class="stat-value">{stats.totalGames}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Win Rate</span>
          <span class="stat-value">
            {stats.totalGames > 0 ? Math.round((stats.gamesWon / stats.totalGames) * 100) : 0}%
          </span>
        </div>
        <div class="stat-item">
          <span class="stat-label">Best Score</span>
          <span class="stat-value">{stats.bestScore.toLocaleString()}</span>
        </div>
      </div>
    {/if}

    <div class="menu-actions" role="group" aria-label="Menu actions">
      <button
        class="menu-button primary"
        data-testid="new-game-button"
        on:click={handleStartGame}
        aria-label="Start new game"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M8 5v14l11-7z"/>
        </svg>
        Start Game
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchShowStats}
        aria-label="View statistics"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
        </svg>
        Statistics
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
        class="menu-button secondary"
        on:click={dispatchShowAchievements}
        aria-label="View achievements"
        data-testid="achievements-button"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2M12 15.4L17.66 18.88L16.61 23.66L12 20.71L7.39 23.66L6.34 18.88L12 15.4Z"/>
        </svg>
        Achievements
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchShowLevels}
        aria-label="Select level"
        data-testid="levels-button"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M3,13H5V11H3M3,17H5V15H3M3,9H5V7H3M7,13H21V11H7M7,17H21V15H7M7,9H21V7H7V9Z"/>
        </svg>
        Levels
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchShowHighScores}
        aria-label="View high scores"
        data-testid="high-scores-button"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19,3H5C3.9,3 3,3.9 3,5V19C3,20.1 3.9,21 5,21H19C20.1,21 21,20.1 21,19V5C21,3.9 20.1,3 19,3M9,17H7V10H9M13,17H11V7H13M17,17H15V13H17"/>
        </svg>
        High Scores
      </button>

      <button
        class="menu-button secondary"
        on:click={dispatchShowTutorial}
        aria-label="How to play"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2M12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4M11,16.5L6.5,12L7.91,10.59L11,13.67L16.59,8.09L18,9.5L11,16.5Z"/>
        </svg>
        How to Play
      </button>
    </div>

    <div class="menu-footer">
      <p class="version">v1.0.0</p>
    </div>
  </div>
</div>

<style>
  .main-menu {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background: linear-gradient(135deg, var(--menu-bg-start, #667eea) 0%, var(--menu-bg-end, #764ba2) 100%);
    padding: 1rem;
  }

  .menu-content {
    background: var(--menu-content-bg, rgba(255, 255, 255, 0.98));
    border-radius: 16px;
    padding: 3rem 2.5rem;
    max-width: 500px;
    width: 100%;
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    text-align: center;
  }

  .game-title {
    margin: 0 0 0.5rem 0;
    font-size: 3rem;
    font-weight: 800;
    background: linear-gradient(135deg, var(--title-start, #667eea) 0%, var(--title-end, #764ba2) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    color: transparent;
  }

  .game-subtitle {
    margin: 0 0 2rem 0;
    font-size: 1.125rem;
    color: var(--subtitle-color, #666);
  }

  .menu-stats {
    display: flex;
    gap: 1.5rem;
    justify-content: center;
    margin-bottom: 2rem;
    padding: 1.5rem;
    background: var(--stats-bg, rgba(0, 0, 0, 0.05));
    border-radius: 12px;
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    flex: 1;
  }

  .stat-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--stat-label-color, #888);
  }

  .stat-value {
    font-size: 1.5rem;
    font-weight: bold;
    color: var(--stat-value-color, #333);
  }

  .menu-actions {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .menu-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    padding: 1rem 1.5rem;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 200ms ease;
    min-height: 52px;
  }

  .menu-button.primary {
    background: linear-gradient(135deg, var(--primary-start, #667eea) 0%, var(--primary-end, #764ba2) 100%);
    color: white;
  }

  .menu-button.primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
  }

  .menu-button.secondary {
    background: var(--secondary-bg, #f0f0f0);
    color: var(--secondary-color, #333);
  }

  .menu-button.secondary:hover {
    background: var(--secondary-hover, #e0e0e0);
  }

  .menu-button:focus-visible {
    outline: 3px solid var(--focus-color, #667eea);
    outline-offset: 2px;
  }

  .button-icon {
    width: 24px;
    height: 24px;
  }

  .menu-footer {
    padding-top: 1.5rem;
    border-top: 1px solid var(--footer-border, rgba(0, 0, 0, 0.1));
  }

  .version {
    margin: 0;
    font-size: 0.75rem;
    color: var(--version-color, #999);
  }

  /* Responsive */
  @media (max-width: 768px) {
    .menu-content {
      padding: 2rem 1.5rem;
    }

    .game-title {
      font-size: 2.5rem;
    }

    .menu-stats {
      gap: 1rem;
      padding: 1rem;
    }

    .stat-value {
      font-size: 1.25rem;
    }

    .menu-button {
      padding: 0.875rem 1.25rem;
      font-size: 0.875rem;
    }
  }

  @media (max-width: 480px) {
    .main-menu {
      padding: 0.5rem;
    }

    .menu-content {
      padding: 1.5rem 1rem;
    }

    .game-title {
      font-size: 2rem;
    }

    .game-subtitle {
      font-size: 1rem;
    }

    .menu-stats {
      flex-direction: column;
      gap: 0.75rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .menu-content {
      border: 3px solid #000;
    }

    .menu-button.primary {
      border: 2px solid #000;
    }

    .menu-button.secondary {
      border: 2px solid #000;
    }
  }
</style>
