/// <reference types="svelte" />
/// <reference types="vite/client" />

import App from './App.svelte';
import { gameEngineBridge } from '@svelte-bridge/GameEngineBridge';
import { PuzzleGame } from '@engine/puzzle/demo/PuzzleGameDemo';

// Initialize the Svelte application
const app = new App({
  target: document.getElementById('app')!,
});

// Initialize the game engine
const gameInstance = new PuzzleGame();
gameEngineBridge.initialize(gameInstance);

// Remove the loading screen once the app is initialized
setTimeout(() => {
  const loadingElement = document.querySelector('.initial-loading');
  if (loadingElement) {
    loadingElement.remove();
  }
}, 100);

// Export the app instance for potential programmatic use
export default app;

// Enable HMR (Hot Module Replacement)
if (import.meta.hot) {
  import.meta.hot.accept();
  import.meta.hot.dispose(() => {
    app.$destroy();
  });
}
