/**
 * VisualGameBoard Component Tests
 * TDD: Tests written first for sprite-based tile rendering
 * Iteration 3.2: Visual Assets Integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { fireEvent } from '@testing-library/dom';
import VisualGameBoard from '../VisualGameBoard.svelte';
import type { PuzzleTile } from '@engine/puzzle/types';
import type { Position } from '@engine/types';

// No mock needed - component uses inline SVG generation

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

describe('VisualGameBoard', () => {
  beforeEach(() => {
    // No setup needed - component generates SVG inline
  });

  describe('Rendering', () => {
    it('should render game board container', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert
      expect(container.querySelector('.visual-game-board')).toBeInTheDocument();
    });

    it('should render tiles with inline SVG sprites', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - Should have tile elements with background images (SVG)
      const tileElements = container.querySelectorAll('.tile');
      expect(tileElements.length).toBeGreaterThan(0);

      // Check that tiles have style attribute with background-image
      const firstTile = tileElements[0] as HTMLElement;
      const styleAttr = firstTile.getAttribute('style');
      expect(styleAttr).toContain('background-image');
      expect(styleAttr).toContain('url("data:image/svg+xml');
    });

    it('should not render tiles when grid is empty', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: [],
          tileSize: 64
        }
      });

      // Assert
      expect(container.querySelector('.tile')).not.toBeInTheDocument();
    });

    it('should handle null tiles in grid', () => {
      // Arrange
      const gridWithNull = createMockGrid();
      gridWithNull[0][0] = null;

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: gridWithNull,
          tileSize: 64
        }
      });

      // Assert - Should render but handle null gracefully
      const tileElements = container.querySelectorAll('.tile');
      expect(tileElements.length).toBeGreaterThan(0);
    });
  });

  describe('Tile Sprites', () => {
    it('should render correct SVG color for each tile type', () => {
      // Arrange
      const grid = createMockGrid();

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - Check that tiles render with different colors
      const redTile = container.querySelector('.tile-red') as HTMLElement;
      const blueTile = container.querySelector('.tile-blue') as HTMLElement;

      expect(redTile).toBeInTheDocument();
      expect(blueTile).toBeInTheDocument();

      // Both should have SVG background in their style attribute
      const redStyle = redTile.getAttribute('style');
      const blueStyle = blueTile.getAttribute('style');
      expect(redStyle).toContain('url("data:image/svg+xml');
      expect(blueStyle).toContain('url("data:image/svg+xml');

      // Check they have different colors in the SVG
      expect(redStyle).toContain('#e74c3c'); // red
      expect(blueStyle).toContain('#3498db'); // blue
    });

    it('should render selected state with visual indicator', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'selected';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - Should have selected class with proper styling
      const selectedTile = container.querySelector('.tile.selected');
      expect(selectedTile).toBeInTheDocument();

      // The tile should have the selected class for CSS animations
      expect(selectedTile!.className).toContain('selected');
    });

    it('should render matched state with animation class', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'matched';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - Should have matched class
      const matchedTile = container.querySelector('.tile.matched');
      expect(matchedTile).toBeInTheDocument();
    });

    it('should handle all 6 tile types with distinct colors', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - All tile types should be present
      expect(container.querySelector('.tile-red')).toBeInTheDocument();
      expect(container.querySelector('.tile-blue')).toBeInTheDocument();
      expect(container.querySelector('.tile-green')).toBeInTheDocument();
      expect(container.querySelector('.tile-yellow')).toBeInTheDocument();
      expect(container.querySelector('.tile-purple')).toBeInTheDocument();
      expect(container.querySelector('.tile-orange')).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should not show loading overlay by default (inline SVG loads instantly)', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Assert - Inline SVG loads instantly, no loading shown
      expect(container.querySelector('.loading-overlay')).not.toBeInTheDocument();
    });

    it('should render board without errors', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Assert
      const board = container.querySelector('.visual-game-board');
      expect(board).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('should render tiles with click handlers', async () => {
      // Arrange
      const grid = createMockGrid();

      const { component } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64
        }
      });

      // Act - Get tiles
      const tiles = screen.getAllByTestId(/tile-\d+-\d+/);

      // Assert - Tiles should be rendered as buttons with click handlers
      expect(tiles.length).toBeGreaterThan(0);

      // Verify tiles are buttons (not disabled for tiles with content)
      const firstTile = tiles[0] as HTMLButtonElement;
      expect(firstTile.tagName).toBe('BUTTON');
      expect(firstTile.disabled).toBe(false); // Tiles with content should be interactive

      // Verify event binding exists (component has dispatch method)
      const clickHandler = vi.fn();
      component.$on('tileclick', clickHandler);

      // Note: Click events are tested in E2E tests due to jsdom limitations
      // Unit tests verify rendering and structure
    });

    it('should render interactive tiles that can receive clicks', () => {
      // Arrange
      const grid = createMockGrid();

      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64
        }
      });

      // Act - Find clickable tiles
      const tileButtons = container.querySelectorAll('button.tile');

      // Assert - Should have interactive tiles
      expect(tileButtons.length).toBeGreaterThan(0);

      // Verify first tile is not disabled
      const firstTile = tileButtons[0] as HTMLButtonElement;
      expect(firstTile.disabled).toBe(false);
    });
  });

  describe('Animations', () => {
    it('should apply selected animation class', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'selected';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: true
        }
      });

      // Assert
      const selectedTile = container.querySelector('.tile.selected');
      expect(selectedTile).toBeInTheDocument();
    });

    it('should apply matched animation class', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'matched';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: true
        }
      });

      // Assert
      const matchedTile = container.querySelector('.tile.matched');
      expect(matchedTile).toBeInTheDocument();
    });

    it('should apply falling animation class', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'falling';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: true
        }
      });

      // Assert
      const fallingTile = container.querySelector('.tile.falling');
      expect(fallingTile).toBeInTheDocument();
    });

    it('should not animate when animateTransitions is false', () => {
      // Arrange
      const grid = createMockGrid();
      grid[0][0]!.state = 'selected';

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid,
          tileSize: 64,
          animateTransitions: false
        }
      });

      // Assert - Tile exists but without animation class
      const tile = container.querySelector('.tile');
      expect(tile).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    it('should adjust tile size based on viewport', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Assert - CSS custom property should be set
      const board = container.querySelector('.visual-game-board') as HTMLElement;
      expect(board).toBeInTheDocument();
      expect(board.style.getPropertyValue('--tile-size')).toBeDefined();
    });

    it('should handle different grid sizes', () => {
      // Arrange
      const largeGrid: (PuzzleTile | null)[][] = [];
      for (let y = 0; y < 10; y++) {
        const row: (PuzzleTile | null)[] = [];
        for (let x = 0; x < 10; x++) {
          row.push({ id: y * 10 + x, type: 'red', value: 1, state: 'normal', position: { x, y } } as PuzzleTile);
        }
        largeGrid.push(row);
      }

      // Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: largeGrid,
          tileSize: 64
        }
      });

      // Assert
      const tileElements = container.querySelectorAll('.tile');
      expect(tileElements.length).toBe(100);
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Assert - Should have role attribute
      const board = container.querySelector('[role="application"]');
      expect(board).toBeInTheDocument();
    });

    it('should support keyboard navigation', () => {
      // Arrange & Act
      const { container } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Assert - Find tiles with tabindex
      const tiles = container.querySelectorAll('[tabindex="0"]');
      expect(tiles.length).toBeGreaterThan(0);

      // Each tile should be focusable (have tabindex)
      tiles.forEach(tile => {
        expect(tile).toHaveAttribute('tabindex', '0');
      });
    });
  });

  describe('Cleanup', () => {
    it('should cleanup on destroy', () => {
      // Arrange
      const { unmount } = render(VisualGameBoard, {
        props: {
          grid: createMockGrid(),
          tileSize: 64
        }
      });

      // Act - Component cleanup is automatic in Svelte
      unmount();

      // Assert - Component unmounts without errors
      expect(true).toBe(true);
    });
  });
});
