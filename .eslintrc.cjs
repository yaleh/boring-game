// ============================================
// ESLint Configuration - Svelte Web Puzzle Game
// Stage 3.2: Development Standards & Conventions
// ============================================

module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
    'eslint:recommended',
    'airbnb-base',
    'plugin:@typescript-eslint/recommended',
    'plugin:svelte/recommended',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    extraFileExtensions: ['.svelte'],
  },
  plugins: ['@typescript-eslint', 'svelte'],
  settings: {
    'svelte3/typescript': () => require('typescript'),
  },
  ignorePatterns: ['dist/', 'node_modules/', '*.config.js', 'coverage/', 'build/'],
  rules: {
    // ===== Game-Specific Rules =====

    // Performance: Prevent unnecessary re-renders in game loops
    'no-loop-func': 'error',
    'no-inner-declarations': 'error',

    // Game State Management
    'no-restricted-globals': [
      'error',
      { name: 'setInterval', message: 'Use game tick system instead' },
      { name: 'setTimeout', message: 'Use animation frame or game scheduler' },
    ],

    // Prevent memory leaks in game objects
    'no-global-assign': 'error',
    'no-implicit-globals': 'error',

    // Enforce explicit return types for better game state tracking
    '@typescript-eslint/explicit-function-return-type': 'warn',

    // Enforce explicit module boundary types
    '@typescript-eslint/explicit-module-boundary-types': 'off',

    // ===== Airbnb Base Customizations =====

    // Imports - encourage game architecture patterns
    'import/first': 'error',
    'import/no-duplicates': 'error',
    'import/order': [
      'error',
      {
        groups: [
          'builtin',
          'external',
          'internal',
          'parent',
          'sibling',
          'index',
          'type',
        ],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],

    // Allow console in game development for debugging
    'no-console': process.env.NODE_ENV === 'production' ? 'warn' : 'off',

    // Consistent code style preferences
    'indent': ['error', 2],
    'quotes': ['error', 'single', { avoidEscape: true }],
    'semi': ['error', 'always'],
    'comma-dangle': ['error', 'always-multiline'],
    'object-curly-spacing': ['error', 'always'],
    'array-bracket-spacing': ['error', 'never'],

    // Prevent common mistakes
    'no-unused-vars': 'off', // Use TypeScript version
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_',
      },
    ],

    // Class design rules for game entities
    'max-classes-per-file': ['error', 3],
    'class-methods-use-this': 'off', // Not suitable for all game patterns

    // ===== TypeScript Specific =====

    // Enforce strict null checks
    '@typescript-eslint/no-non-null-assertion': 'error',

    // Prevent any types (strict mode enforcement)
    '@typescript-eslint/no-explicit-any': 'error',

    // Encourage type safety
    '@typescript-eslint/no-inferrable-types': 'error',
    '@typescript-eslint/no-unnecessary-type-constraint': 'error',

    // ===== Svelte Specific =====

    // Svelte best practices
    'svelte/valid-compile': 'error',
    'svelte/no-unused-svelte-ignore': 'error',
    'svelte/no-target-blank': 'error',
    'svelte/require-store-reactive-access': 'warn',

    // ===== Architectural Patterns =====

    // Encourage composition over inheritance for game entities
    'max-len': [
      'error',
      {
        code: 120,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreComments: true,
      },
    ],

    // Complexity limits
    'complexity': ['error', 15],

    // Encourage functional patterns where appropriate
    'prefer-const': 'error',
    'no-var': 'error',
    'prefer-arrow-callback': 'error',
    'arrow-body-style': ['error', 'as-needed'],

    // ===== Game Architecture Enforcements =====

    // Enforce dependency flow (components depend on engine, not vice versa)
    'import/no-cycle': [
      'error',
      {
        maxDepth: 10,
        ignoreExternal: false,
      },
    ],

    // Prevent tight coupling between game systems (if plugin exists)
    // 'max-dependencies': ['warn', { max: 20, ignoreTypeImports: true }],

    // ===== Error Handling =====

    // Encourage proper error handling in game systems
    // Note: These rules require eslint-plugin-promise plugin
    // 'promise/always-return': 'error',
    // 'promise/no-return-wrap': 'error',
    // 'prefer-promise-reject-errors': 'error',
  },
  overrides: [
    {
      files: ['src/**/*.test.ts', 'src/**/*.spec.ts'],
      env: {
        jest: true,
      },
      globals: {
        vi: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
      rules: {
        // Allow test-related patterns
        'no-console': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        'max-classes-per-file': 'off',
      },
    },
    {
      files: ['vite.config.ts', 'vitest.config.ts', 'svelte.config.js'],
      parser: 'typescript',
      rules: {
        // Configuration files need more flexibility
        '@typescript-eslint/no-var-requires': 'off',
        'import/no-extraneous-dependencies': 'off',
      },
    },
  ],
};
