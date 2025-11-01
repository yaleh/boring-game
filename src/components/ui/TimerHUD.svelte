<script lang="ts">
  /**
   * TimerHUD Component - Displays game timer
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { timer, gameStatus } from '@svelte-bridge/GameEngineBridge';

  export let size: 'small' | 'medium' | 'large' = 'medium';
  export let showLabel: boolean = true;

  $: timeInSeconds = $timer;
  $: status = $gameStatus;

  // Format time as MM:SS
  $: formattedTime = (() => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  })();

  // Calculate color based on time (warning after 5 minutes)
  $: timeWarning = timeInSeconds > 300; // 5 minutes
</script>

<div
  class="timer-hud"
  class:large={size === 'large'}
  class:medium={size === 'medium'}
  class:small={size === 'small'}
  class:warning={timeWarning}
  data-testid="timer-hud"
>
  {#if showLabel}
    <span class="label" aria-label="Elapsed Time">Time</span>
  {/if}
  <span class="value" aria-live="polite" aria-label="Current time: {formattedTime}">
    {formattedTime}
  </span>
</div>

<style>
  .timer-hud {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    background: var(--timer-bg, rgba(255, 255, 255, 0.9));
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .timer-hud.large {
    padding: 1.5rem 2rem;
  }

  .timer-hud.small {
    padding: 0.5rem 1rem;
  }

  .label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--timer-label-color, #666);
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
    color: var(--timer-value-color, #333);
    line-height: 1;
    font-family: 'Courier New', monospace;
  }

  .large .value {
    font-size: 2.5rem;
  }

  .small .value {
    font-size: 1.5rem;
  }

  .timer-hud.warning .value {
    color: var(--timer-warning-color, #ff9800);
  }

  /* Responsive */
  @media (max-width: 768px) {
    .timer-hud {
      padding: 0.75rem 1rem;
    }

    .value {
      font-size: 1.5rem;
    }
  }

  @media (max-width: 480px) {
    .timer-hud {
      padding: 0.5rem 0.75rem;
    }

    .value {
      font-size: 1.25rem;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .timer-hud {
      border: 2px solid #000;
    }
  }
</style>
