<script lang="ts">
  /**
   * AchievementsMenu Component - Displays unlocked achievements
   * TDD Implementation based on E2E test requirements
   */

  import { gameStats } from '@svelte-bridge/GameEngineBridge';

  export let showStats: boolean = true;

  $: stats = $gameStats;

  // Mock achievements data - in a real app this would come from the game state
  const achievements = [
    {
      id: 'first_win',
      name: 'First Victory',
      description: 'Win your first game',
      icon: '🏆',
      unlocked: stats.gamesWon > 0,
      progress: Math.min(stats.gamesWon, 1),
      maxProgress: 1
    },
    {
      id: 'combo_king',
      name: 'Combo King',
      description: 'Get 10 combos in a single game',
      icon: '🔥',
      unlocked: false,
      progress: 0,
      maxProgress: 10
    },
    {
      id: 'speed_demon',
      name: 'Speed Demon',
      description: 'Complete a level in under 30 seconds',
      icon: '⚡',
      unlocked: false,
      progress: 0,
      maxProgress: 1
    },
    {
      id: 'perfectionist',
      name: 'Perfectionist',
      description: 'Complete a level with no mistakes',
      icon: '💎',
      unlocked: false,
      progress: 0,
      maxProgress: 1
    }
  ];

  let filterStatus: 'all' | 'unlocked' | 'locked' = 'all';

  function dispatchClose(): void {
    const event = new CustomEvent('close', { bubbles: true });
    dispatchEvent(event);
  }

  function dispatchAchievementClick(event: CustomEvent): void {
    const achievementId = event.detail.id;
    const achievementEvent = new CustomEvent('achievementclick', {
      detail: { id: achievementId },
      bubbles: true
    });
    dispatchEvent(achievementEvent);
  }
</script>

<div
  class="achievements-menu"
  data-testid="achievements-menu"
  role="dialog"
  aria-modal="true"
  aria-labelledby="achievements-title"
>
  <div class="menu-header">
    <h2 id="achievements-title" class="menu-title">Achievements</h2>
    <button
      class="close-button"
      on:click={dispatchClose}
      aria-label="Close achievements menu"
      data-testid="close-modal"
    >
      ✕
    </button>
  </div>

  <div class="menu-body">
    <!-- Filter buttons -->
    <div class="filter-tabs" role="tablist">
      <button
        class="filter-tab"
        class:active={filterStatus === 'all'}
        on:click={() => filterStatus = 'all'}
        role="tab"
        aria-selected={filterStatus === 'all'}
        data-testid="filter-all"
      >
        All
      </button>
      <button
        class="filter-tab"
        class:active={filterStatus === 'unlocked'}
        on:click={() => filterStatus = 'unlocked'}
        role="tab"
        aria-selected={filterStatus === 'unlocked'}
        data-testid="filter-unlocked"
      >
        Unlocked
      </button>
      <button
        class="filter-tab"
        class:active={filterStatus === 'locked'}
        on:click={() => filterStatus = 'locked'}
        role="tab"
        aria-selected={filterStatus === 'locked'}
        data-testid="filter-locked"
      >
        Locked
      </button>
    </div>

    <!-- Achievements list -->
    <div class="achievements-list" data-testid="achievements-list">
      {#each achievements as achievement (achievement.id)}
        {#if filterStatus === 'all' || (filterStatus === 'unlocked' && achievement.unlocked) || (filterStatus === 'locked' && !achievement.unlocked)}
          <div
            class="achievement-card"
            class:locked={!achievement.unlocked}
            class:unlocked={achievement.unlocked}
            on:click={() => dispatchAchievementClick({ detail: { id: achievement.id } })}
            on:keydown={(e) => e.key === 'Enter' && dispatchAchievementClick({ detail: { id: achievement.id } })}
            role="button"
            tabindex="0"
            data-testid={`achievement-${achievement.id}`}
          >
            <div class="achievement-icon">{achievement.icon}</div>
            <div class="achievement-content">
              <h3 class="achievement-name">{achievement.name}</h3>
              <p class="achievement-description">{achievement.description}</p>
              <div class="achievement-progress">
                <div class="progress-bar">
                  <div
                    class="progress-fill"
                    style="width: {(achievement.progress / achievement.maxProgress) * 100}%"
                  />
                </div>
                <span class="progress-text">
                  {achievement.progress} / {achievement.maxProgress}
                </span>
              </div>
            </div>
            {#if achievement.unlocked}
              <div class="achievement-badge">✓</div>
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </div>
</div>

<style>
  .achievements-menu {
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

  .filter-tabs {
    display: flex;
    gap: 1rem;
    margin-bottom: 2rem;
    padding-bottom: 1rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  }

  .filter-tab {
    background: transparent;
    border: 2px solid rgba(255, 255, 255, 0.3);
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 1rem;
    font-weight: 600;
    transition: all 0.2s;
  }

  .filter-tab:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .filter-tab.active {
    background: white;
    color: #667eea;
    border-color: white;
  }

  .achievements-list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .achievement-card {
    display: flex;
    align-items: center;
    gap: 1.5rem;
    background: rgba(255, 255, 255, 0.1);
    padding: 1.5rem;
    border-radius: 12px;
    cursor: pointer;
    transition: transform 0.2s, background 0.2s;
    position: relative;
  }

  .achievement-card:hover {
    transform: translateY(-2px);
    background: rgba(255, 255, 255, 0.15);
  }

  .achievement-card.locked {
    opacity: 0.6;
  }

  .achievement-card.unlocked {
    background: rgba(255, 255, 255, 0.2);
  }

  .achievement-icon {
    font-size: 3rem;
    min-width: 60px;
    text-align: center;
  }

  .achievement-content {
    flex: 1;
  }

  .achievement-name {
    margin: 0 0 0.5rem 0;
    font-size: 1.5rem;
    font-weight: bold;
  }

  .achievement-description {
    margin: 0 0 1rem 0;
    opacity: 0.9;
  }

  .achievement-progress {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .progress-bar {
    flex: 1;
    height: 8px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: white;
    transition: width 0.3s;
  }

  .progress-text {
    font-size: 0.875rem;
    font-weight: 600;
    min-width: 80px;
    text-align: right;
  }

  .achievement-badge {
    position: absolute;
    top: 1rem;
    right: 1rem;
    background: #4CAF50;
    color: white;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    font-size: 1.25rem;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .achievements-menu {
      padding: 1rem;
    }

    .menu-title {
      font-size: 2rem;
    }

    .achievement-card {
      padding: 1rem;
    }

    .achievement-name {
      font-size: 1.25rem;
    }
  }
</style>
