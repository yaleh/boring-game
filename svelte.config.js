import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * Svelte configuration for Vite build system
 * Enables preprocessing and compiler optimizations
 */
export default {
  // Preprocess TypeScript and CSS
  preprocess: vitePreprocess(),

  // Enable hydration
  hydratable: true,
};
