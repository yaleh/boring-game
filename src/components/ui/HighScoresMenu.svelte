<script lang="ts">
  /**
   * HighScoresMenu Component - Displays high scores
   * TDD Implementation based on E2E test requirements
   */

  import { gameStats } from '@svelte-bridge/GameEngineBridge';

  $: stats = $gameStats;

  // Mock high scores - in a real app this would come from the game state
  const highScores = [
    { rank: 1, player: 'Player One', score: 125000, level: 5, date: '2024-01-15' },
    { rank: 2, player: 'Player Two', score: 98000, level: 4, date: '2024-01-14' },
    { rank: 3, player: 'Player Three', score: 87000, level: 4, date: '2024-01-13' },
    { rank: 4, player: 'You', score: stats.bestScore, level: 3, date: '2024-01-12' },
    { rank: 5, player: 'Player Five', score: 65000, level: 3, date: '2024-01-11' }
  ];

  function dispatchClose(): void {
    const event = new CustomEvent('close', { bubbles: true });
    dispatchEvent(event);
  }
</script>

<div
  class="high-scores-menu"
  data-testid="high-scores-modal"
  role="dialog"
  aria-modal="true"
  aria-labelledby="scores-title"
>
  <div class="menu-header">
    <h2 id="scores-title" class="menu-title">High Scores</h2>
    <button
      class="close-button"
      on:click={dispatchClose}
      aria-label="Close high scores"
      data-testid="close-modal"
    >
      ✕
    </button>
  </div>

  <div class="menu-body" data-testid="scores-list">
    <div class="scores-table">
      <div class="scores-header">
        <div class="header-cell rank">#</div>
        <div class="header-cell player">Player</div>
        <div class="header-cell score">Score</div>
        <div class="header-cell level">Level</div>
        <div class="header-cell date">Date</div>
      </div>

      {#each highScores as entry (entry.rank)}
        <div class="scores-row" class:current-player={entry.player === 'You'}>
          <div class="cell rank">
            <span class="rank-badge" class:top-three={entry.rank <= 3}>{entry.rank}</span>
          </div>
          <div class="cell player">{entry.player}</div>
          <div class="cell score">{entry.score.toLocaleString()}</div>
          <div class="cell level">{entry.level}</div>
          <div class="cell date">{entry.date}</div>
        </div>
      {/each}
    </div>

    <div class="player-stats">
      <h3 class="stats-title">Your Statistics</h3>
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-label">Total Games</div>
          <div class="stat-value">{stats.totalGames}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Games Won</div>
          <div class="stat-value">{stats.gamesWon}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Win Rate</div>
          <div class="stat-value">
            {stats.totalGames > 0 ? Math.round((stats.gamesWon / stats.totalGames) * 100) : 0}%
          </div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Best Score</div>
          <div class="stat-value">{stats.bestScore.toLocaleString()}</div>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .high-scores-menu {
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

  .scores-table {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    overflow: hidden;
    margin-bottom: 2rem;
  }

  .scores-header {
    display: grid;
    grid-template-columns: 60px 1fr 150px 100px 120px;
    gap: 1rem;
    padding: 1rem 1.5rem;
    background: rgba(0, 0, 0, 0.2);
    font-weight: bold;
    text-transform: uppercase;
    font-size: 0.875rem;
    letter-spacing: 0.05em;
  }

  .scores-row {
    display: grid;
    grid-template-columns: 60px 1fr 150px 100px 120px;
    gap: 1rem;
    padding: 1rem 1.5rem;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    transition: background 0.2s;
  }

  .scores-row:hover {
    background: rgba(255, 255, 255, 0.05);
  }

  .scores-row.current-player {
    background: rgba(255, 255, 255, 0.15);
    border-top-color: rgba(255, 255, 255, 0.3);
    border-bottom: 2px solid white;
  }

  .rank-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    font-weight: bold;
  }

  .rank-badge.top-three {
    background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
    color: #000;
  }

  .cell {
    display: flex;
    align-items: center;
  }

  .player {
    font-weight: 600;
  }

  .score {
    font-weight: bold;
    font-size: 1.125rem;
  }

  .level {
    font-weight: 600;
  }

  .date {
    opacity: 0.8;
    font-size: 0.875rem;
  }

  .player-stats {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 12px;
    padding: 1.5rem;
  }

  .stats-title {
    margin: 0 0 1rem 0;
    font-size: 1.5rem;
    font-weight: bold;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 1.5rem;
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .stat-label {
    font-size: 0.875rem;
    opacity: 0.8;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .stat-value {
    font-size: 2rem;
    font-weight: bold;
  }

  /* Responsive */
  @media (max-width: 768px) {
    .high-scores-menu {
      padding: 1rem;
    }

    .menu-title {
      font-size: 2rem;
    }

    .scores-header,
    .scores-row {
      grid-template-columns: 50px 1fr 100px 70px;
    }

    .header-cell.date,
    .cell.date {
      display: none;
    }

    .stat-value {
      font-size: 1.5rem;
    }
  }

  @media (max-width: 480px) {
    .scores-header,
    .scores-row {
      grid-template-columns: 40px 1fr 80px 60px;
      gap: 0.5rem;
      padding: 0.75rem;
      font-size: 0.875rem;
    }

    .rank-badge {
      width: 32px;
      height: 32px;
      font-size: 0.875rem;
    }
  }
</style>
