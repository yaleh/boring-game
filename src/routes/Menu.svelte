<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();

  function startGame() {
    dispatch('navigate', { route: 'game' });
  }

  function goToSettings() {
    dispatch('navigate', { route: 'settings' });
  }

  function showLeaderboard() {
    dispatch('navigate', { route: 'leaderboard' });
  }

  function showTutorial() {
    dispatch('navigate', { route: 'tutorial' });
  }
</script>

<div class="menu">
  <h1>Puzzle Game</h1>
  <nav>
    <button on:click={startGame} class="btn-primary">Start Game</button>
    <button on:click={showTutorial} class="btn-secondary">Tutorial</button>
    <button on:click={showLeaderboard} class="btn-secondary">Leaderboard</button>
    <button on:click={goToSettings} class="btn-secondary">Settings</button>
  </nav>
</div>

<style>
  .menu {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    gap: 2rem;
  }

  h1 {
    font-size: 3rem;
    margin: 0;
    color: #333;
  }

  nav {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 300px;
  }

  button {
    padding: 1rem 2rem;
    font-size: 1.25rem;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn-primary {
    background: #007bff;
    color: white;
  }

  .btn-primary:hover {
    background: #0056b3;
    transform: translateY(-2px);
  }

  .btn-secondary {
    background: #f0f0f0;
    color: #333;
  }

  .btn-secondary:hover {
    background: #e0e0e0;
  }
</style>
