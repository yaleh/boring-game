<script lang="ts">
  /**
   * TutorialMenu Component - Game tutorial
   * TDD Implementation based on E2E test requirements
   */

  export let currentStep: number = 0;
  export let totalSteps: number = 5;

  const tutorialSteps = [
    {
      title: 'Welcome!',
      content: 'Learn how to play the puzzle game',
      icon: '👋'
    },
    {
      title: 'How to Play',
      content: 'Click on adjacent tiles to swap them and create matches of 3 or more',
      icon: '🎮'
    },
    {
      title: 'Scoring',
      content: 'Match more tiles at once to earn higher scores and combos',
      icon: '⭐'
    },
    {
      title: 'Power-ups',
      content: 'Create special tiles by matching 4 or 5 tiles in a line',
      icon: '💫'
    },
    {
      title: 'Win Condition',
      content: 'Clear all tiles or reach the target score to win the level',
      icon: '🏆'
    }
  ];

  function dispatchClose(): void {
    const event = new CustomEvent('close', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchNext(): void {
    if (currentStep < totalSteps - 1) {
      currentStep++;
    } else {
      dispatchClose();
    }
  }

  function dispatchPrevious(): void {
    if (currentStep > 0) {
      currentStep--;
    }
  }

  function dispatchStartGame(): void {
    const event = new CustomEvent('startgame', { bubbles: true });
    dispatchEvent(event);
  }
</script>

<div
  class="tutorial-menu"
  data-testid="tutorial-menu"
  role="dialog"
  aria-modal="true"
  aria-labelledby="tutorial-title"
>
  <div class="tutorial-content">
    <div class="tutorial-header">
      <h2 id="tutorial-title" class="tutorial-title">
        Tutorial {currentStep + 1} of {totalSteps}
      </h2>
      <button
        class="close-button"
        on:click={dispatchClose}
        aria-label="Skip tutorial"
      >
        ✕
      </button>
    </div>

    <div class="tutorial-body">
      <div class="tutorial-icon" aria-hidden="true">
        {tutorialSteps[currentStep].icon}
      </div>

      <h3 class="step-title">{tutorialSteps[currentStep].title}</h3>
      <p class="step-content">{tutorialSteps[currentStep].content}</p>

      <div class="tutorial-progress">
        {#each Array(totalSteps) as _, i}
          <div
            class="progress-dot"
            class:active={i === currentStep}
            class:completed={i < currentStep}
          />
        {/each}
      </div>
    </div>

    <div class="tutorial-footer">
      <button
        class="nav-button secondary"
        on:click={dispatchPrevious}
        disabled={currentStep === 0}
      >
        Previous
      </button>

      {#if currentStep === totalSteps - 1}
        <button
          class="nav-button primary"
          on:click={dispatchStartGame}
        >
          Start Game
        </button>
      {:else}
        <button
          class="nav-button primary"
          on:click={dispatchNext}
        >
          Next
        </button>
      {/if}
    </div>
  </div>
</div>

<style>
  .tutorial-menu {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 2rem;
  }

  .tutorial-content {
    background: white;
    border-radius: 16px;
    max-width: 600px;
    width: 100%;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    max-height: 90vh;
    overflow: hidden;
  }

  .tutorial-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.5rem 2rem;
    border-bottom: 1px solid #e0e0e0;
  }

  .tutorial-title {
    margin: 0;
    font-size: 1.5rem;
    font-weight: bold;
    color: #333;
  }

  .close-button {
    background: transparent;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: #999;
    padding: 0.5rem;
    border-radius: 50%;
    transition: all 0.2s;
  }

  .close-button:hover {
    background: #f0f0f0;
    color: #666;
  }

  .tutorial-body {
    flex: 1;
    padding: 3rem 2rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .tutorial-icon {
    font-size: 5rem;
    margin-bottom: 2rem;
  }

  .step-title {
    margin: 0 0 1rem 0;
    font-size: 2rem;
    font-weight: bold;
    color: #333;
  }

  .step-content {
    margin: 0 0 2rem 0;
    font-size: 1.125rem;
    color: #666;
    line-height: 1.6;
    max-width: 400px;
  }

  .tutorial-progress {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 2rem;
  }

  .progress-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #e0e0e0;
    transition: all 0.3s;
  }

  .progress-dot.active {
    background: #667eea;
    width: 32px;
    border-radius: 6px;
  }

  .progress-dot.completed {
    background: #4CAF50;
  }

  .tutorial-footer {
    display: flex;
    justify-content: space-between;
    padding: 1.5rem 2rem;
    border-top: 1px solid #e0e0e0;
    gap: 1rem;
  }

  .nav-button {
    flex: 1;
    padding: 1rem 2rem;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .nav-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .nav-button.secondary {
    background: #f0f0f0;
    color: #666;
  }

  .nav-button.secondary:hover:not(:disabled) {
    background: #e0e0e0;
  }

  .nav-button.primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
  }

  .nav-button.primary:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  }

  /* Responsive */
  @media (max-width: 768px) {
    .tutorial-menu {
      padding: 1rem;
    }

    .tutorial-body {
      padding: 2rem 1.5rem;
    }

    .tutorial-icon {
      font-size: 4rem;
    }

    .step-title {
      font-size: 1.5rem;
    }

    .step-content {
      font-size: 1rem;
    }
  }
</style>
