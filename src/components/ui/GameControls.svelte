<script lang="ts">
  /**
   * GameControls Component - Game action buttons (pause, restart, hints)
   * Part of Stage 2.9 - Svelte Integration & UI Layer
   */

  import { gameStatus, settings } from '@svelte-bridge/GameEngineBridge';
  import { startGame, pauseGame, resumeGame, restartGame, getHint } from '@svelte-bridge/GameEngineBridge';

  export let variant: 'horizontal' | 'vertical' | 'compact' = 'horizontal';
  export let showLabels: boolean = true;
  export let disabled: boolean = false;

  $: status = $gameStatus;
  $: gameSettings = $settings;

  // Button states
  $: canPause = status === 'playing';
  $: canResume = status === 'paused';
  $: canRestart = status === 'playing' || status === 'paused';
  $: canHint = status === 'playing';

  function handlePause(): void {
    if (canPause) {
      pauseGame();
    }
  }

  function handleResume(): void {
    if (canResume) {
      resumeGame();
    }
  }

  function handleRestart(): void {
    if (canRestart) {
      restartGame();
    }
  }

  function handleHint(): void {
    if (canHint) {
      getHint();
    }
  }
</script>

<div
  class="game-controls"
  class:horizontal={variant === 'horizontal'}
  class:vertical={variant === 'vertical'}
  class:compact={variant === 'compact'}
  data-testid="game-controls"
  role="toolbar"
  aria-label="Game controls"
>
  <!-- Pause/Resume Button -->
  {#if status === 'playing'}
    <button
      class="control-button pause"
      on:click={handlePause}
      disabled={disabled || !canPause}
      aria-label="Pause game"
      title="Pause"
    >
      <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="6" y="4" width="4" height="16" />
        <rect x="14" y="4" width="4" height="16" />
      </svg>
      {#if showLabels && variant !== 'compact'}
        <span class="button-label">Pause</span>
      {/if}
    </button>
  {:else if status === 'paused'}
    <button
      class="control-button resume"
      on:click={handleResume}
      disabled={disabled || !canResume}
      aria-label="Resume game"
      title="Resume"
    >
      <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <polygon points="8,5 19,12 8,19" />
      </svg>
      {#if showLabels && variant !== 'compact'}
        <span class="button-label">Resume</span>
      {/if}
    </button>
  {/if}

  <!-- Restart Button -->
  <button
    class="control-button restart"
    on:click={handleRestart}
    disabled={disabled || !canRestart}
    aria-label="Restart game"
    title="Restart"
  >
    <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 6V3L8 7l4 4V8c2.757 0 5 2.243 5 5 0 1.021-.309 1.974-.843 2.773l1.46 1.46A6.963 6.963 0 0 0 19 13c0-3.859-3.141-7-7-7zm-5.617 3.773A6.963 6.963 0 0 0 5 13c0 3.859 3.141 7 7 7v3l4-4-4-4v3c-2.757 0-5-2.243-5-5 0-1.021.309-1.974.843-2.773L5.147 7.56A6.963 6.963 0 0 0 7 11c0 2.757-2.243 5-5 5z"/>
    </svg>
    {#if showLabels && variant !== 'compact'}
      <span class="button-label">Restart</span>
    {/if}
  </button>

  <!-- Hint Button -->
  <button
    class="control-button hint"
    on:click={handleHint}
    disabled={disabled || !canHint}
    aria-label="Get hint"
    title="Hint"
  >
    <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z"/>
    </svg>
    {#if showLabels && variant !== 'compact'}
      <span class="button-label">Hint</span>
    {/if}
  </button>
</div>

<style>
  .game-controls {
    display: flex;
    gap: 0.5rem;
    background: var(--controls-bg, rgba(255, 255, 255, 0.9));
    padding: 0.75rem;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .game-controls.horizontal {
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  .game-controls.vertical {
    flex-direction: column;
  }

  .game-controls.compact {
    gap: 0.25rem;
    padding: 0.5rem;
  }

  .control-button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem 1rem;
    border: none;
    border-radius: 6px;
    background: var(--button-bg, #f0f0f0);
    color: var(--button-color, #333);
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 150ms ease;
    min-height: 44px; /* Accessibility: minimum touch target */
  }

  .game-controls.compact .control-button {
    padding: 0.5rem;
    min-height: 40px;
    min-width: 40px;
  }

  .control-button:hover:not(:disabled) {
    background: var(--button-hover, #e0e0e0);
    transform: translateY(-1px);
  }

  .control-button:active:not(:disabled) {
    transform: translateY(0);
  }

  .control-button:focus-visible {
    outline: 2px solid var(--focus-color, #2196f3);
    outline-offset: 2px;
  }

  .control-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .control-button.pause:hover:not(:disabled) {
    background: var(--button-pause-hover, #ffeb3b);
  }

  .control-button.resume:hover:not(:disabled) {
    background: var(--button-resume-hover, #4caf50);
  }

  .control-button.restart:hover:not(:disabled) {
    background: var(--button-restart-hover, #2196f3);
    color: white;
  }

  .control-button.hint:hover:not(:disabled) {
    background: var(--button-hint-hover, #9c27b0);
    color: white;
  }

  .icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
  }

  .game-controls.compact .icon {
    width: 18px;
    height: 18px;
  }

  .button-label {
    white-space: nowrap;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .control-button {
      padding: 0.625rem 0.75rem;
      font-size: 0.75rem;
      min-height: 40px;
    }

    .icon {
      width: 18px;
      height: 18px;
    }
  }

  @media (max-width: 480px) {
    .game-controls.horizontal {
      flex-wrap: wrap;
    }

    .control-button {
      flex: 1 1 calc(50% - 0.25rem);
      min-height: 36px;
    }
  }

  /* High contrast mode */
  @media (prefers-contrast: high) {
    .control-button {
      border: 2px solid #000;
    }

    .control-button:focus-visible {
      outline: 3px solid #000;
    }
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .control-button {
      transition: none;
    }

    .control-button:hover:not(:disabled) {
      transform: none;
    }
  }
</style>
