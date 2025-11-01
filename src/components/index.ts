/**
 * Components - Main exports
 * Stage 2.9 - Svelte Integration & UI Layer
 */

// Game Components
export { default as Game } from './game/Game.svelte';
export { default as GameBoard } from './game/GameBoard.svelte';
export { default as PuzzleGame } from './game/PuzzleGame.svelte';
export { default as VisualGameBoard } from './game/VisualGameBoard.svelte';
export { default as VisualPuzzleGame } from './game/VisualPuzzleGame.svelte';

// UI Components
export { default as ScoreHUD } from './ui/ScoreHUD.svelte';
export { default as TimerHUD } from './ui/TimerHUD.svelte';
export { default as LevelHUD } from './ui/LevelHUD.svelte';
export { default as GameControls } from './ui/GameControls.svelte';
export { default as MainMenu } from './ui/MainMenu.svelte';
export { default as PauseMenu } from './ui/PauseMenu.svelte';
export { default as GameOverScreen } from './ui/GameOverScreen.svelte';
export { default as AchievementsMenu } from './ui/AchievementsMenu.svelte';
export { default as LevelsMenu } from './ui/LevelsMenu.svelte';
export { default as HighScoresMenu } from './ui/HighScoresMenu.svelte';
export { default as TutorialMenu } from './ui/TutorialMenu.svelte';
export { default as SettingsMenu } from './ui/SettingsMenu.svelte';
