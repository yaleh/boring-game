<script lang="ts">
  /**
   * ScoreHUD Component - Displays current score
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { score, gameStats } from '@svelte-bridge/GameEngineBridge';

  export let size: 'small' | 'medium' | 'large' = 'medium';
  export let showDetails: boolean = false;

  $: currentScore = $score;
  $: stats = $gameStats;
</script>

<div
  class="score-hud"
  class:large={size === 'large'}
  class:medium={size === 'medium'}
  class:small={size === 'small'}
  data-testid="score-hud"
>
  <div class="score-display">
    <span class="label" aria-label="Current Score">Score</span>
    <span class="value" aria-live="polite">{currentScore.toLocaleString()}</span>
  </div>

  {#if showDetails}
    <div class="score-details" data-testid="score-details">
      <div class="detail-item">
        <span class="detail-label">Best</span>
        <span class="detail-value">{stats.bestScore.toLocaleString()}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Games Won</span>
        <span class="detail-value">{stats.gamesWon}/{stats.totalGames}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .score-hud {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    background: var(--hud-bg, rgba(255, 255, 255, 0.9));
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    min-width: 150px;
  }

  .score-hud.large {
    padding: 1.5rem 2rem;
  }

  .score-hud.small {
    padding: 0.5rem 1rem;
    min-width: 100px;
  }

  .score-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
  }

  .label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--hud-label-color, #666);
  }

  .large .label {
    font-size: 0.875rem;
  }

  .small .label {
    font-size: 0.625rem;
  }

  .value {
    font-size: 2rem;
    font-weight: bold;
    color: var(--hud-value-color, #333);
    line-height: 1;
  }

  .large .value {
    font-size: 2.5rem;
  }

  .small .value {
    font-size: 1.5rem;
  }

  .score-details {
    display: flex;
    gap: 1rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--hud-border, #ddd);
  }

  .detail-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
  }

  .detail-label {
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--hud-detail-label, #888);
  }

  .detail-value {
    font-size: 1rem;
    font-weight: bold;
    color: var(--hud-detail-value, #555);
  }

  /* Responsive */
  @media (max-width: 768px) {
    .score-hud {
      padding: 0.75rem 1rem;
    }

    .value {
      font-size: 1.5rem;
    }

    .score-details {
      gap: 0.75rem;
    }
  }

  @media (max-width: 480px) {
    .score-hud {
      min-width: 100px;
      padding: 0.5rem 0.75rem;
    }

    .value {
      font-size: 1.25rem;
    }

    .score-details {
      flex-direction: column;
      gap: 0.5rem;
      padding-top: 0.5rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .score-hud {
      border: 2px solid #000;
    }
  }
</style>
