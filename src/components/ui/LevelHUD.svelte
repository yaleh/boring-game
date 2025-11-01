<script lang="ts">
  /**
   * LevelHUD Component - Displays current level and progress
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { level, moveCount } from '@svelte-bridge/GameEngineBridge';

  export let size: 'small' | 'medium' | 'large' = 'medium';
  export let showProgress: boolean = false;
  export let maxMoves: number = 30; // Default move limit

  $: currentLevel = $level;
  $: moves = $moveCount;

  // Calculate move progress percentage
  $: moveProgress = Math.min(100, (moves / maxMoves) * 100);
  $: movesRemaining = Math.max(0, maxMoves - moves);
</script>

<div
  class="level-hud"
  class:large={size === 'large'}
  class:medium={size === 'medium'}
  class:small={size === 'small'}
  data-testid="level-hud"
>
  <div class="level-display">
    <span class="label" aria-label="Current Level">Level</span>
    <span class="value" aria-live="polite">{currentLevel}</span>
  </div>

  <div class="moves-display">
    <div class="moves-header">
      <span class="moves-label">Moves</span>
      <span class="moves-count" aria-live="polite">{moves}/{maxMoves}</span>
    </div>

    {#if showProgress}
      <div class="progress-bar" role="progressbar" aria-valuenow={moves} aria-valuemin="0" aria-valuemax={maxMoves}>
        <div
          class="progress-fill"
          style="width: {moveProgress}%"
          class:warning={moveProgress > 75}
          class:danger={moveProgress > 90}
        />
      </div>
      <span class="moves-remaining">{movesRemaining} remaining</span>
    {/if}
  </div>
</div>

<style>
  .level-hud {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    background: var(--hud-bg, rgba(255, 255, 255, 0.9));
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    min-width: 150px;
  }

  .level-hud.large {
    padding: 1.5rem 2rem;
  }

  .level-hud.small {
    padding: 0.5rem 1rem;
    min-width: 100px;
  }

  .level-display {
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

  .moves-display {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .moves-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .moves-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--hud-label-color, #666);
  }

  .moves-count {
    font-size: 0.875rem;
    font-weight: bold;
    color: var(--hud-value-color, #333);
  }

  .progress-bar {
    width: 100%;
    height: 8px;
    background: var(--progress-bg, #e0e0e0);
    border-radius: 4px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--progress-fill, #4caf50);
    transition: width 300ms ease;
  }

  .progress-fill.warning {
    background: var(--progress-warning, #ff9800);
  }

  .progress-fill.danger {
    background: var(--progress-danger, #f44336);
  }

  .moves-remaining {
    font-size: 0.625rem;
    color: var(--hud-detail-label, #888);
    text-align: center;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .level-hud {
      padding: 0.75rem 1rem;
    }

    .value {
      font-size: 1.5rem;
    }
  }

  @media (max-width: 480px) {
    .level-hud {
      min-width: 100px;
      padding: 0.5rem 0.75rem;
    }

    .value {
      font-size: 1.25rem;
    }

    .moves-remaining {
      font-size: 0.5rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .level-hud {
      border: 2px solid #000;
    }

    .progress-bar {
      border: 1px solid #000;
    }
  }
</style>
