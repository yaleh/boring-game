<script lang="ts">
  /**
   * Main App Component
   * Integrated Game Component from Stage 2.9
   */
  import { onMount } from 'svelte';
  import { Game } from './components';

  // Feature flags
  const SHOW_DEBUG = import.meta.env.DEV || false;

  onMount(() => {
    // App initialization
    console.log('Boring Game - Stage 2.9: Svelte Integration & UI Layer');
  });
</script>

<main class="app">
  <Game showDebug={SHOW_DEBUG} />
</main>

<style>
  :global(body) {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  }

  .app {
    width: 100%;
    height: 100%;
    min-height: 100vh;
    position: relative;
  }

  /* Global accessibility styles */
  :focus-visible {
    outline: 2px solid #2196f3;
    outline-offset: 2px;
  }

  /* Reduced motion preferences */
  @media (prefers-reduced-motion: reduce) {
    :global(*) {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
</style>
