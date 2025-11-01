<script lang="ts">
  /**
   * LevelsMenu Component - Displays available levels
   * TDD Implementation based on E2E test requirements
   */

  import { gameStats } from '@svelte-bridge/GameEngineBridge';

  $: stats = $gameStats;

  // Mock levels data - in a real app this would come from the game state
  const levels = [
    { id: 1, name: 'Tutorial', difficulty: 'Easy', stars: 0, unlocked: true },
    { id: 2, name: 'Beginner', difficulty: 'Easy', stars: 0, unlocked: true },
    { id: 3, name: 'Novice', difficulty: 'Medium', stars: 0, unlocked: true },
    { id: 4, name: 'Intermediate', difficulty: 'Medium', stars: 0, unlocked: true },
    { id: 5, name: 'Advanced', difficulty: 'Hard', stars: 0, unlocked: true },
    { id: 6, name: 'Expert', difficulty: 'Hard', stars: 0, unlocked: false },
    { id: 7, name: 'Master', difficulty: 'Hard', stars: 0, unlocked: false },
    { id: 8, name: 'Legendary', difficulty: 'Expert', stars: 0, unlocked: false }
  ];

  function dispatchClose(): void {
    const event = new CustomEvent('close', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchLevelSelect(event: CustomEvent): void {
    const levelId = event.detail.id;
    const levelEvent = new CustomEvent('levelselect', {
      detail: { id: levelId },
      bubbles: true
    });
    dispatchEvent(levelEvent);
  }
</script>

<div
  class="levels-menu"
  data-testid="levels-menu"
  role="dialog"
  aria-modal="true"
  aria-labelledby="levels-title"
>
  <div class="menu-header">
    <h2 id="levels-title" class="menu-title">Select Level</h2>
    <button
      class="close-button"
      on:click={dispatchClose}
      aria-label="Close levels menu"
      data-testid="close-modal"
    >
      ✕
    </button>
  </div>

  <div class="menu-body">
    <div class="levels-grid">
      {#each levels as level (level.id)}
        <button
          class="level-card"
          class:locked={!level.unlocked}
          class:unlocked={level.unlocked}
          on:click={() => level.unlocked && dispatchLevelSelect({ detail: { id: level.id } })}
          disabled={!level.unlocked}
          data-testid={level.unlocked ? `level-${level.id}` : `level-locked-${level.id}`}
          aria-label={`Level ${level.id}: ${level.name}`}
        >
          <div class="level-number">{level.id}</div>
          <div class="level-content">
            <h3 class="level-name">{level.name}</h3>
            <p class="level-difficulty">{level.difficulty}</p>
          </div>
          <div class="level-stars">
            {#each Array(3) as _, i}
              <span class="star" class:filled={i < level.stars}>★</span>
            {/each}
          </div>
          {#if !level.unlocked}
            <div class="lock-overlay">🔒</div>
          {/if}
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .levels-menu {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 2rem;
    color: white;
  }

  .menu-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 2rem;
  }

  .menu-title {
    margin: 0;
    font-size: 2.5rem;
    font-weight: bold;
  }

  .close-button {
    background: rgba(255, 255, 255, 0.2);
    border: none;
    color: white;
    font-size: 1.5rem;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
  }

  .close-button:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  .menu-body {
    flex: 1;
    overflow-y: auto;
  }

  .levels-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 1.5rem;
  }

  .level-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    background: rgba(255, 255, 255, 0.1);
    padding: 2rem 1rem;
    border-radius: 12px;
    cursor: pointer;
    transition: transform 0.2s, background 0.2s;
    position: relative;
    border: 2px solid transparent;
  }

  .level-card:hover:not(:disabled) {
    transform: translateY(-4px);
    background: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.3);
  }

  .level-card.unlocked {
    background: rgba(255, 255, 255, 0.1);
  }

  .level-card.locked {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .level-number {
    font-size: 3rem;
    font-weight: bold;
    width: 70px;
    height: 70px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 50%;
  }

  .level-content {
    text-align: center;
  }

  .level-name {
    margin: 0 0 0.5rem 0;
    font-size: 1.25rem;
    font-weight: bold;
  }

  .level-difficulty {
    margin: 0;
    opacity: 0.8;
    font-size: 0.875rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .level-stars {
    display: flex;
    gap: 0.25rem;
  }

  .star {
    font-size: 1.5rem;
    color: rgba(255, 255, 255, 0.3);
  }

  .star.filled {
    color: #FFD700;
    text-shadow: 0 0 8px rgba(255, 215, 0, 0.5);
  }

  .lock-overlay {
    position: absolute;
    top: 0.5rem;
    right: 0.5rem;
    font-size: 1.5rem;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .levels-menu {
      padding: 1rem;
    }

    .menu-title {
      font-size: 2rem;
    }

    .levels-grid {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 1rem;
    }

    .level-card {
      padding: 1.5rem 0.75rem;
    }
  }
</style>
