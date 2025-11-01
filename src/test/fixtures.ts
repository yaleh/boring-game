/**
 * Test fixtures and factories for generating consistent test data
 * Follows the testing pyramid pattern with reusable, composable fixtures
 */

import type { Grid, Cell, GameState, GameStatus, SerializedGame } from '../engine/types';
import type { SavedGameMetadata } from '../persistence/types';

/**
 * Generate a random ID
 */
function generateId(): string {
	return `id-${Math.random().toString(36).substr(2, 9)}-${Date.now()}`;
}

/**
 * Generate a cell with specific value
 */
export function createCell(value: number, x?: number, y?: number): Cell {
	return {
		id: generateId(),
		value,
		x: x ?? Math.floor(Math.random() * 10),
		y: y ?? Math.floor(Math.random() * 10)
	};
}

/**
 * Create a grid with specified dimensions and random cells
 */
export function createGrid(
	rows: number = 4,
	cols: number = 4,
	fillWithZeros: boolean = false
): Grid {
	const grid: Grid = [];

	for (let row = 0; row < rows; row++) {
		const rowArray: Cell[] = [];
		for (let col = 0; col < cols; col++) {
			rowArray.push(
				createCell(fillWithZeros ? 0 : Math.floor(Math.random() * 4) + 1, col, row)
			);
		}
		grid.push(rowArray);
	}

	return grid;
}

/**
 * Create a grid with specific values
 */
export function createGridWithValues(values: number[][]): Grid {
	return values.map((row, y) =>
		row.map((value, x) => createCell(value, x, y))
	);
}

/**
 * Create a win condition grid
 */
export function createWinGrid(): Grid {
	// Create a 2048-style winning grid
	return createGridWithValues([
		[2, 4, 8, 16],
		[32, 64, 128, 256],
		[512, 1024, 2048, 4096],
		[8192, 16384, 32768, 65536]
	]);
}

/**
 * Create a game state
 */
export function createGameState(overrides: Partial<GameState> = {}): GameState {
	const timestamp = Date.now();

	return {
		grid: createGrid(),
		isWon: false,
		moves: 0,
		status: 'playing' as GameStatus,
		timestamp,
		...overrides
	};
}

/**
 * Create a won game state
 */
export function createWonGameState(overrides: Partial<GameState> = {}): GameState {
	return createGameState({
		...overrides,
		isWon: true,
		status: 'won'
	});
}

/**
 * Create a lost game state
 */
export function createLostGameState(overrides: Partial<GameState> = {}): GameState {
	return createGameState({
		...overrides,
		isWon: false,
		status: 'lost'
	});
}

/**
 * Create a paused game state
 */
export function createPausedGameState(overrides: Partial<GameState> = {}): GameState {
	return createGameState({
		...overrides,
		status: 'paused'
	});
}

/**
 * Create an empty game state
 */
export function createEmptyGameState(): GameState {
	return createGameState({
		grid: createGridWithValues([[]]),
		moves: 0,
		status: 'playing'
	});
}

/**
 * Create a move history entry
 */
export function createMoveHistoryEntry(
	grid: Grid,
	moveNumber: number = 0,
	timestamp: number = Date.now()
): { grid: Grid; moveNumber: number; timestamp: number } {
	return {
		grid: JSON.parse(JSON.stringify(grid)), // Deep clone
		moveNumber,
		timestamp
	};
}

/**
 * Create a complete serialized game
 */
export function createSerializedGame(overrides: Partial<SerializedGame> = {}): SerializedGame {
	const state = createGameState();
	const history = [
		createMoveHistoryEntry(state.grid, 0, state.timestamp),
		createMoveHistoryEntry(state.grid, 1, state.timestamp + 1000)
	];

	return {
		state,
		history,
		board: {
			width: 4,
			height: 4,
			cellSize: 64,
			spacing: 8
		},
		...overrides
	};
}

/**
 * Create multiple saved games for testing list functionality
 */
export function createMultipleSavedGames(count: number): SerializedGame[] {
	const games: SerializedGame[] = [];

	for (let i = 0; i < count; i++) {
		games.push(
			createSerializedGame({
				state: {
					...createGameState(),
					grid: createGridWithValues([
						[2, 2, 4, 4],
						[4, 8, 16, 32],
						[64, 128, 256, 512],
						[1024, 2048, 4096, 8192]
					]),
					moves: i * 10,
					timestamp: Date.now() - i * 10000
				}
			})
		);
	}

	return games;
}

/**
 * Create saved game metadata
 */
export function createSavedGameMetadata(overrides: Partial<SavedGameMetadata> = {}): SavedGameMetadata {
	return {
		id: generateId(),
		name: `Test Game ${Math.floor(Math.random() * 1000)}`,
		size: Math.floor(Math.random() * 10000) + 1000,
		lastModified: Date.now(),
		storageType: 'localStorage',
		...overrides
	};
}

/**
 * Create multiple saved game metadata entries
 */
export function createMultipleSavedGameMetadata(count: number): SavedGameMetadata[] {
	const metadata: SavedGameMetadata[] = [];

	for (let i = 0; i < count; i++) {
		metadata.push(
			createSavedGameMetadata({
				name: `Test Game ${i + 1}`,
				size: (i + 1) * 1024,
				lastModified: Date.now() - i * 5000,
				storageType: i % 2 === 0 ? 'localStorage' : 'indexedDB'
			})
		);
	}

	return metadata;
}

/**
 * Create animation frame data
 */
export function createAnimationFrame(
	duration: number = 300,
	easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' = 'ease-in-out'
): {
	duration: number;
	easing: string;
	delay: number;
	iterations: number;
	direction: 'normal' | 'reverse' | 'alternate';
	fillMode: 'none' | 'forwards' | 'backwards' | 'both';
} {
	return {
		duration,
		easing,
		delay: 0,
		iterations: 1,
		direction: 'normal',
		fillMode: 'forwards'
	};
}

/**
 * Create performance metrics
 */
export function createPerformanceMetrics(
	overrides: Partial<{
		fps: number;
		renderTime: number;
		updateTime: number;
		memoryUsage: number;
		timestamp: number;
	}> = {}
): {
	fps: number;
	renderTime: number;
	updateTime: number;
	memoryUsage: number;
	timestamp: number;
} {
	return {
		fps: 60,
		renderTime: 16,
		updateTime: 8,
		memoryUsage: 50 * 1024 * 1024, // 50MB
		timestamp: Date.now(),
		...overrides
	};
}

/**
 * Create a user event payload
 */
export function createUserEvent(
	type: 'click' | 'drag' | 'swipe' | 'tap',
	data: Record<string, any> = {}
): {
	type: string;
	timestamp: number;
	x: number;
	y: number;
	...data;
} {
	return {
		type,
		timestamp: Date.now(),
		x: Math.random() * 400,
		y: Math.random() * 600,
		...data
	};
}

/**
 * Create a component event
 */
export function createComponentEvent(
	name: string,
	detail: Record<string, any> = {}
): CustomEvent {
	return new CustomEvent(name, {
		detail,
		bubbles: true,
		composed: true
	});
}

/**
 * Create test configurations for different scenarios
 */
export const TestScenarios = {
	/** Empty game state for initial render tests */
	EMPTY_GAME: createEmptyGameState(),

	/** Active game with several moves */
	ACTIVE_GAME: createGameState({
		grid: createGridWithValues([
			[2, 4, 8, 16],
			[32, 64, 128, 256],
			[512, 1024, 2048, 4096],
			[8192, 16384, 32768, 65536]
		]),
		moves: 25
	}),

	/** Won game state */
	WON_GAME: createWonGameState({
		grid: createWinGrid(),
		moves: 42
	}),

	/** Lost game state */
	LOST_GAME: createLostGameState({
		grid: createGridWithValues([
			[2, 4, 8, 16],
			[32, 64, 128, 256],
			[512, 1024, 2048, 4096],
			[8192, 16384, 32768, 65536]
		]),
		moves: 100
	}),

	/** Paused game state */
	PAUSED_GAME: createPausedGameState({
		grid: createGridWithValues([
			[2, 0, 4, 0],
			[0, 8, 0, 16],
			[32, 0, 64, 0],
			[0, 128, 0, 256]
		]),
		moves: 15
	}),

	/** Large game state for performance testing */
	LARGE_GAME: createGameState({
		grid: createGrid(8, 8),
		moves: 500
	}),

	/** Game with maximum moves (edge case) */
	MAX_MOVES_GAME: createGameState({
		grid: createGridWithValues([
			[2, 2, 2, 2],
			[2, 2, 2, 2],
			[2, 2, 2, 2],
			[2, 2, 2, 2]
		]),
		moves: 9999
	})
};

/**
 * Export all fixtures for easy importing
 */
export const Fixtures = {
	createCell,
	createGrid,
	createGridWithValues,
	createWinGrid,
	createGameState,
	createWonGameState,
	createLostGameState,
	createPausedGameState,
	createEmptyGameState,
	createMoveHistoryEntry,
	createSerializedGame,
	createMultipleSavedGames,
	createSavedGameMetadata,
	createMultipleSavedGameMetadata,
	createAnimationFrame,
	createPerformanceMetrics,
	createUserEvent,
	createComponentEvent,
	TestScenarios
};
