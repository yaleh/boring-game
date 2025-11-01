import { defineConfig, loadEnv } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import analyzer from 'rollup-plugin-analyzer';
import compression from 'vite-plugin-compression';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  const isAnalyze = mode === 'analyze';
  const isDevelopment = mode === 'development';
  const isProduction = mode === 'production';

  return {
    plugins: [
      // Svelte plugin with HMR optimization
      svelte({
        hot: isDevelopment,
        configFile: 'svelte.config.js',
        compilerOptions: {
          dev: isDevelopment,
        },
        // Emit CSS in JS for better performance
        emitCss: true,
      }),
      // Compression for production
      ...(isProduction && !isAnalyze
        ? [
            compression({
              algorithm: 'gzip',
              ext: '.gz',
            }),
            compression({
              algorithm: 'brotliCompress',
              ext: '.br',
            }),
          ]
        : []),
      // Bundle analyzer for analyze mode
      ...(isAnalyze
        ? [
            analyzer({
              summaryOnly: true,
              removeAnalyzeImports: true,
            }),
          ]
        : []),
    ],

    // Build configuration
    build: {
      // Target modern browsers for better optimization
      target: 'es2020',
      // Output directory
      outDir: 'dist',
      // Assets directory
      assetsDir: 'assets',
      // Source maps
      sourcemap: isDevelopment || isAnalyze,
      // Minification
      minify: isProduction ? 'terser' : false,
      // Terser options for production
      terserOptions: isProduction
        ? {
            compress: {
              drop_console: true,
              drop_debugger: true,
              pure_funcs: ['console.log', 'console.info'],
              pure_getters: true,
              passes: 3,
            },
            mangle: {
              safari10: true,
            },
            format: {
              comments: false,
            },
          }
        : undefined,

      // Rollup options for advanced optimization
      rollupOptions: {
        // External dependencies that shouldn't be bundled
        external: [],

        output: {
          // Manual chunks for better code splitting
          manualChunks: (id) => {
            // Node modules in separate chunks
            if (id.includes('node_modules')) {
              // Core libraries
              if (
                id.includes('svelte') ||
                id.includes('@sveltejs')
              ) {
                return 'svelte-vendor';
              }
              // Third-party libraries
              return 'vendor';
            }
            return undefined;
          },

          // Chunk file names
          chunkFileNames: (chunkInfo) => {
            const facadeModuleId = chunkInfo.facadeModuleId
              ? chunkInfo.facadeModuleId.split('/').pop()
              : 'chunk';
            return `assets/${facadeModuleId}-[hash].js`;
          },

          // Asset file names
          assetFileNames: 'assets/[name]-[hash].[ext]',

          // Entry point file names
          entryFileNames: 'assets/[name]-[hash].js',
        },

        treeshake: {
          moduleSideEffects: false,
          propertyReadSideEffects: false,
          tryCatchDeoptimization: false,
          // Enable aggressive tree shaking in production
          ...(isProduction && {
            preset: 'recommended',
            propertyReadSideEffects: false,
          }),
        },
      },

      // Chunk size warnings
      chunkSizeWarningLimit: 1000,
      // Enable CSS code splitting
      cssCodeSplit: true,
      // CSS minification
      cssMinify: isProduction,
    },

    // Server configuration for HMR
    server: {
      // Hot Module Replacement
      hmr: {
        port: 24678,
        overlay: true,
      },
      // Fast refresh for Svelte
      open: false,
      port: 5173,
      // Enable CORS for development
      cors: true,
    },

    // Preview server configuration
    preview: {
      port: 4173,
      strictPort: true,
    },

    // Resolve configuration
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
        '@engine': resolve(__dirname, 'src/engine'),
        '@animation': resolve(__dirname, 'src/animation'),
        '@persistence': resolve(__dirname, 'src/persistence'),
        '@svelte-bridge': resolve(__dirname, 'src/lib/svelte-bridge'),
      },
      // File extensions in order
      extensions: ['.mjs', '.js', '.ts', '.svelte', '.json'],
    },

    // Optimize dependencies
    optimizeDeps: {
      include: ['svelte'],
      exclude: [],
    },

    // Environment variables
    define: {
      __DEV__: isDevelopment,
      __PROD__: isProduction,
      __ANALYZE__: isAnalyze,
    },

    // ESBuild configuration
    esbuild: {
      // Drop console in production
      ...(isProduction && {
        drop: ['console', 'debugger'],
      }),
    },

    // Test configuration
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
    },
  };
});
