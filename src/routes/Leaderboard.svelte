<script lang="ts">
  function goBack() {
    window.dispatchEvent(new CustomEvent('navigate', { detail: { route: 'menu' } }));
  }

  const scores = [
    { rank: 1, name: 'Player 1', score: 1000 },
    { rank: 2, name: 'Player 2', score: 900 },
    { rank: 3, name: 'Player 3', score: 800 },
  ];
</script>

<div class="leaderboard">
  <div class="header">
    <button on:click={goBack} class="back-btn">← Back</button>
    <h2>Leaderboard</h2>
  </div>

  <div class="scores">
    {#each scores as entry}
      <div class="score-row">
        <span class="rank">#{entry.rank}</span>
        <span class="name">{entry.name}</span>
        <span class="score">{entry.score}</span>
      </div>
    {/each}
  </div>
</div>

<style>
  .leaderboard {
    padding: 2rem;
    min-height: 100vh;
  }

  .header {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .back-btn {
    padding: 0.5rem 1rem;
    background: #f0f0f0;
    border: none;
    border-radius: 4px;
    cursor: pointer;
  }

  .back-btn:hover {
    background: #e0e0e0;
  }

  h2 {
    margin: 0;
    color: #333;
  }

  .scores {
    max-width: 600px;
    margin: 0 auto;
  }

  .score-row {
    display: flex;
    justify-content: space-between;
    padding: 1rem;
    background: white;
    margin-bottom: 0.5rem;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .rank {
    font-weight: bold;
    color: #007bff;
  }

  .name {
    flex: 1;
    text-align: center;
  }

  .score {
    font-weight: bold;
    color: #28a745;
  }
</style>
