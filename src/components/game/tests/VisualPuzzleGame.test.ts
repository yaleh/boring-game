/**
 * VisualPuzzleGame Component Tests
 * TDD: Tests for the integrated visual puzzle game
 * Iteration 3.2: Visual Assets Integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import VisualPuzzleGame from '../VisualPuzzleGame.svelte';
import type { PuzzleTile } from '@engine/puzzle/types';
import type { Position } from '@engine/types';

// Mock puzzle grid
const createMockGrid = (): (PuzzleTile | null)[][] => {
  return [
    [
      { id: 1, type: 'red', value: 1, state: 'normal', position: { x: 0, y: 0 } } as PuzzleTile,
      { id: 2, type: 'blue', value: 2, state: 'normal', position: { x: 1, y: 0 } } as PuzzleTile,
      { id: 3, type: 'green', value: 3, state: 'normal', position: { x: 2, y: 0 } } as PuzzleTile
    ],
    [
      { id: 4, type: 'yellow', value: 4, state: 'normal', position: { x: 0, y: 1 } } as PuzzleTile,
      { id: 5, type: 'purple', value: 5, state: 'normal', position: { x: 1, y: 1 } } as PuzzleTile,
      { id: 6, type: 'orange', value: 6, state: 'normal', position: { x: 2, y: 1 } } as PuzzleTile
    ],
    [
      { id: 7, type: 'red', value: 1, state: 'normal', position: { x: 0, y: 2 } } as PuzzleTile,
      { id: 8, type: 'blue', value: 2, state: 'normal', position: { x: 1, y: 2 } } as PuzzleTile,
      { id: 9, type: 'green', value: 3, state: 'normal', position: { x: 2, y: 2 } } as PuzzleTile
    ]
  ];
};

// Mock game engine
const createMockGameEngine = () => ({
  initializeGame: vi.fn(),
  getGameState: vi.fn().mockReturnValue({
    grid: createMockGrid(),
    gameStatus: 'playing',
    score: 0,
    movesRemaining: 20
  }),
  getScoreInfo: vi.fn().mockReturnValue({
    score: 0,
    currentCombo: 0,
    maxCombo: 0
  }),
  getLevelInfo: vi.fn().mockReturnValue({
    currentLevel: 1,
    movesRemaining: 20
  }),
  attemptSwap: vi.fn().mockReturnValue({
    success: true,
    matches: [],
    score: { totalPoints: 0 }
  })
});

describe('VisualPuzzleGame', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render game header with score and level info', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false
        }
      });

      // Assert
      expect(container.querySelector('.game-header')).toBeInTheDocument();
      expect(container.querySelector('.game-info')).toBeInTheDocument();
    });

    it('should render game board container', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false
        }
      });

      // Assert
      expect(container.querySelector('.game-board-container')).toBeInTheDocument();
    });

    it('should display loading when no game engine', () => {
      // Arrange & Act
      render(VisualPuzzleGame, {
        props: {
          autoStart: false
        }
      });

      // Assert
      expect(screen.getByText(/loading game/i)).toBeInTheDocument();
    });

    it('should render restart button', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false
        }
      });

      // Assert - Check for restart button in header
      expect(container.querySelector('.restart-btn')).toBeInTheDocument();
      // More specific query - only the restart button, not play again
      const restartBtn = screen.getByTestId('restart-btn');
      expect(restartBtn).toBeInTheDocument();
      expect(restartBtn).toHaveTextContent(/restart/i);
    });
  });

  describe('Game State Display', () => {
    it('should display score information', () => {
      // Arrange
      const mockEngine = createMockGameEngine();
      mockEngine.getScoreInfo.mockReturnValue({
        score: 1000,
        currentCombo: 2,
        maxCombo: 5
      });

      // Act
      render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Assert
      expect(screen.getByText('1000')).toBeInTheDocument();
      expect(screen.getByText('2x')).toBeInTheDocument();
    });

    it('should display level information', () => {
      // Arrange
      const mockEngine = createMockGameEngine();
      mockEngine.getLevelInfo.mockReturnValue({
        currentLevel: 3,
        movesRemaining: 15
      });

      // Act
      render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Assert
      expect(screen.getByText('3')).toBeInTheDocument();
      expect(screen.getByText('15')).toBeInTheDocument();
    });
  });

  describe('Tile Interactions', () => {
    it('should handle tile clicks', async () => {
      // Arrange
      const user = userEvent.setup();
      const mockEngine = createMockGameEngine();

      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Act - Click first tile
      const tiles = container.querySelectorAll('.tile');
      if (tiles.length > 0) {
        await user.click(tiles[0]);
      }

      // Assert - Engine method should be called
      expect(mockEngine.attemptSwap).toHaveBeenCalled();
    });

    it('should handle tile selection', async () => {
      // Arrange
      const user = userEvent.setup();
      const mockEngine = createMockGameEngine();

      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Act - Click two adjacent tiles
      const tiles = container.querySelectorAll('.tile');
      if (tiles.length >= 2) {
        await user.click(tiles[0]);
        await user.click(tiles[1]);
      }

      // Assert
      expect(mockEngine.attemptSwap).toHaveBeenCalled();
    });
  });

  describe('Game Controls', () => {
    it('should restart game when restart button clicked', async () => {
      // Arrange
      const user = userEvent.setup();
      const mockEngine = createMockGameEngine();

      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Act
      const restartBtn = container.querySelector('.restart-btn');
      if (restartBtn) {
        await user.click(restartBtn);
      }

      // Assert
      expect(mockEngine.initializeGame).toHaveBeenCalled();
    });
  });

  describe('Game Status', () => {
    it('should show win overlay when game won', () => {
      // Arrange
      const mockEngine = createMockGameEngine();
      mockEngine.getGameState.mockReturnValue({
        grid: createMockGrid(),
        gameStatus: 'won',
        score: 1500,
        movesRemaining: 5
      });

      // Act
      render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Assert
      expect(screen.getByText(/level complete/i)).toBeInTheDocument();
      expect(screen.getByText('1500')).toBeInTheDocument();
    });

    it('should show game over overlay when game lost', () => {
      // Arrange
      const mockEngine = createMockGameEngine();
      mockEngine.getGameState.mockReturnValue({
        grid: createMockGrid(),
        gameStatus: 'lost',
        score: 500,
        movesRemaining: 0
      });

      // Act
      render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Assert
      expect(screen.getByText(/game over/i)).toBeInTheDocument();
      expect(screen.getByText('500')).toBeInTheDocument();
    });

    it('should not show status overlay when playing', () => {
      // Arrange
      const mockEngine = createMockGameEngine();

      // Act
      render(VisualPuzzleGame, {
        props: {
          gameEngine: mockEngine,
          autoStart: false
        }
      });

      // Assert
      expect(screen.queryByText(/level complete/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/game over/i)).not.toBeInTheDocument();
    });
  });

  describe('Visual Rendering', () => {
    it('should render tiles with inline SVG sprites', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false
        }
      });

      // Assert
      const tileElements = container.querySelectorAll('.tile');
      expect(tileElements.length).toBeGreaterThan(0);

      // Check that tiles have background-image style
      const firstTile = tileElements[0] as HTMLElement;
      const style = firstTile.getAttribute('style');
      expect(style).toContain('background-image');
    });

    it('should handle all 6 tile types', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false
        }
      });

      // Assert
      expect(container.querySelector('.tile-red')).toBeInTheDocument();
      expect(container.querySelector('.tile-blue')).toBeInTheDocument();
      expect(container.querySelector('.tile-green')).toBeInTheDocument();
      expect(container.querySelector('.tile-yellow')).toBeInTheDocument();
      expect(container.querySelector('.tile-purple')).toBeInTheDocument();
      expect(container.querySelector('.tile-orange')).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should adjust layout for mobile viewports', () => {
      // Arrange & Act
      const { container } = render(VisualPuzzleGame, {
        props: {
          gameEngine: createMockGameEngine(),
          autoStart: false,
          tileSize: 32
        }
      });

      // Assert
      const board = container.querySelector('.visual-puzzle-game');
      expect(board).toBeInTheDocument();
    });
  });
});
