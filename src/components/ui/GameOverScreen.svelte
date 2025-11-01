<script lang="ts">
  /**
   * GameOverScreen Component - Game over/win screen
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { gameState, gameStats } from '@svelte-bridge/GameEngineBridge';

  export let won: boolean = false;
  export let showStats: boolean = true;

  $: state = $gameState;
  $: stats = $gameStats;

  function dispatchNextLevel(): void {
    const event = new CustomEvent('nextlevel', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchRestart(): void {
    const event = new CustomEvent('restart', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchMainMenu(): void {
    const event = new CustomEvent('mainmenu', { bubbles: true });
    dispatchEvent(event);
  }
</script>

<div
  class="game-over-screen"
  class:won
  data-testid="game-over-screen"
  role="dialog"
  aria-modal="true"
  aria-labelledby="game-over-title"
>
  <div class="screen-content">
    <div class="result-icon" aria-hidden="true">
      {#if won}
        <svg class="icon success" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
      {:else}
        <svg class="icon failure" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z"/>
        </svg>
      {/if}
    </div>

    <h2 id="game-over-title" class="result-title" tabindex="-1">
      {won ? 'Congratulations!' : 'Game Over'}
    </h2>

    <p class="result-message">
      {won ? 'You won the game!' : 'Better luck next time!'}
    </p>

    {#if showStats && state}
      <div class="game-stats" data-testid="game-over-stats">
        <div class="stat-card">
          <span class="stat-label">Final Score</span>
          <span class="stat-value">{state.score?.toLocaleString() || 0}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Level</span>
          <span class="stat-value">{state.level || 1}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Moves</span>
          <span class="stat-value">{state.moves || 0}</span>
        </div>
        {#if state.timeElapsed}
          <div class="stat-card">
            <span class="stat-label">Time</span>
            <span class="stat-value">
              {Math.floor(state.timeElapsed / 60)}:{Math.floor(state.timeElapsed % 60).toString().padStart(2, '0')}
            </span>
          </div>
        {/if}
      </div>

      <!-- Best score achievement -->
      {#if state.score === stats.bestScore && state.score > 0}
        <div class="achievement-badge" role="status" aria-live="polite">
          <svg class="badge-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
          New Best Score!
        </div>
      {/if}
    {/if}

    <div class="screen-actions" role="group" aria-label="Game over actions">
      {#if won}
        <button
          class="action-button primary"
          on:click={dispatchNextLevel}
          aria-label="Next level"
        >
          <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/>
          </svg>
          Next Level
        </button>
      {/if}

      <button
        class="action-button secondary"
        on:click={dispatchRestart}
        aria-label="Play again"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 6V3L8 7l4 4V8c2.757 0 5 2.243 5 5 0 1.021-.309 1.974-.843 2.773l1.46 1.46A6.963 6.963 0 0 0 19 13c0-3.859-3.141-7-7-7zm-5.617 3.773A6.963 6.963 0 0 0 5 13c0 3.859 3.141 7 7 7v3l4-4-4-4v3c-2.757 0-5-2.243-5-5 0-1.021.309-1.974.843-2.773L5.147 7.56A6.963 6.963 0 0 0 7 11c0 2.757-2.243 5-5 5z"/>
        </svg>
        Play Again
      </button>

      <button
        class="action-button danger"
        on:click={dispatchMainMenu}
        aria-label="Return to main menu"
      >
        <svg class="button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
        </svg>
        Main Menu
      </button>
    </div>
  </div>
</div>

<style>
  .game-over-screen {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--screen-bg, rgba(0, 0, 0, 0.85));
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    z-index: 1000;
  }

  .screen-content {
    background: var(--content-bg, rgba(255, 255, 255, 0.98));
    border-radius: 20px;
    padding: 3rem 2.5rem;
    max-width: 550px;
    width: 100%;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
    text-align: center;
  }

  .result-icon {
    margin-bottom: 1rem;
  }

  .icon {
    width: 80px;
    height: 80px;
    margin: 0 auto;
  }

  .icon.success {
    color: var(--success-color, #4caf50);
    animation: successPulse 0.5s ease;
  }

  .icon.failure {
    color: var(--failure-color, #f44336);
    animation: failureShake 0.5s ease;
  }

  .result-title {
    margin: 0 0 0.5rem 0;
    font-size: 2.5rem;
    font-weight: 800;
    color: var(--title-color, #333);
  }

  .result-message {
    margin: 0 0 2rem 0;
    font-size: 1.125rem;
    color: var(--message-color, #666);
  }

  .game-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 1rem;
    margin-bottom: 1.5rem;
    padding: 1.5rem;
    background: var(--stats-bg, rgba(0, 0, 0, 0.05));
    border-radius: 12px;
  }

  .stat-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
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

  .achievement-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.75rem 1.5rem;
    background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
    color: #856404;
    border-radius: 50px;
    font-weight: bold;
    margin-bottom: 1.5rem;
    animation: achievementGlow 1s ease-in-out;
  }

  .badge-icon {
    width: 24px;
    height: 24px;
  }

  .screen-actions {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .action-button {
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
    min-height: 48px;
  }

  .action-button.primary {
    background: linear-gradient(135deg, var(--primary-start, #4caf50) 0%, var(--primary-end, #45a049) 100%);
    color: white;
  }

  .action-button.primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(76, 175, 80, 0.4);
  }

  .action-button.secondary {
    background: var(--secondary-bg, #f0f0f0);
    color: var(--secondary-color, #333);
  }

  .action-button.secondary:hover {
    background: var(--secondary-hover, #e0e0e0);
  }

  .action-button.danger {
    background: var(--danger-bg, #f44336);
    color: white;
  }

  .action-button.danger:hover {
    background: var(--danger-hover, #d32f2f);
  }

  .action-button:focus-visible {
    outline: 3px solid var(--focus-color, #2196f3);
    outline-offset: 2px;
  }

  .button-icon {
    width: 22px;
    height: 22px;
  }

  /* Animations */
  @keyframes successPulse {
    0% {
      transform: scale(0);
    }
    50% {
      transform: scale(1.1);
    }
    100% {
      transform: scale(1);
    }
  }

  @keyframes failureShake {
    0%, 100% {
      transform: translateX(0);
    }
    25% {
      transform: translateX(-10px);
    }
    75% {
      transform: translateX(10px);
    }
  }

  @keyframes achievementGlow {
    0%, 100% {
      box-shadow: 0 0 0 rgba(255, 215, 0, 0.5);
    }
    50% {
      box-shadow: 0 0 20px rgba(255, 215, 0, 0.8);
    }
  }

  /* Responsive */
  @media (max-width: 768px) {
    .screen-content {
      padding: 2.5rem 2rem;
    }

    .result-title {
      font-size: 2rem;
    }

    .game-stats {
      grid-template-columns: repeat(2, 1fr);
      padding: 1rem;
    }
  }

  @media (max-width: 480px) {
    .game-over-screen {
      padding: 0.5rem;
    }

    .screen-content {
      padding: 2rem 1.5rem;
    }

    .result-title {
      font-size: 1.75rem;
    }

    .result-message {
      font-size: 1rem;
    }

    .game-stats {
      grid-template-columns: 1fr;
      gap: 0.75rem;
    }

    .stat-value {
      font-size: 1.25rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .screen-content {
      border: 3px solid #000;
    }
  }
</style>
