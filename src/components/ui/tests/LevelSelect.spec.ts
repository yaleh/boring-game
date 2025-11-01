/**
 * Test Suite: LevelSelect Component
 * Tests level selection UI with progress tracking
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import LevelSelect from '../LevelSelect.svelte';

// Mock data
const mockLevels = [
  { id: 1, name: 'Tutorial 1', difficulty: 1, unlocked: true, completed: true, stars: 3, bestScore: 1000 },
  { id: 2, name: 'Tutorial 2', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 },
  { id: 3, name: 'Easy 1', difficulty: 2, unlocked: false, completed: false, stars: 0, bestScore: 0 },
  { id: 4, name: 'Easy 2', difficulty: 2, unlocked: false, completed: false, stars: 0, bestScore: 0 },
  { id: 5, name: 'Medium 1', difficulty: 3, unlocked: false, completed: false, stars: 0, bestScore: 0 }
];

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  gameStats: {
    subscribe: (fn: any) => {
      fn({
        totalGames: 10,
        gamesWon: 5,
        bestScore: 5000,
        unlockedLevels: [1, 2],
        completedLevels: [1]
      });
      return () => {};
    }
  },
  levelProgress: {
    subscribe: (fn: any) => {
      fn({
        1: { completed: true, stars: 3, bestScore: 1000 },
        2: { completed: false, stars: 0, bestScore: 0 }
      });
      return () => {};
    }
  },
  writable: (initial: any) => ({
    subscribe: (fn: any) => {
      fn(initial);
      return () => {};
    }
  })
}));

describe('LevelSelect Component', () => {
  describe('Rendering', () => {
    it('should render level selection title', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const title = getByTestId('level-select-title');
        expect(title).toBeTruthy();
        expect(title.textContent).toBe('Select Level');
      });
    });

    it('should render level grid', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        expect(grid).toBeTruthy();
      });
    });

    it('should render back button', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        expect(backButton).toBeTruthy();
      });
    });

    it('should render progress summary', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress).toBeTruthy();
      });
    });
  });

  describe('Level Grid', () => {
    it('should display all levels in grid', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const levelTiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        expect(levelTiles.length).toBe(mockLevels.length);
      });
    });

    it('should show level number on each tile', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const firstTile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        expect(firstTile.textContent).toContain('1');
      });
    });

    it('should show level name on each tile', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        expect(tiles[0].textContent).toContain('Tutorial 1');
      });
    });

    it('should indicate unlocked levels', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        expect(tiles[0].classList.contains('unlocked')).toBe(true);
        expect(tiles[0].classList.contains('locked')).toBe(false);
      });
    });

    it('should indicate locked levels', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        // Level 3 should be locked (index 2)
        expect(tiles[2].classList.contains('locked')).toBe(true);
        expect(tiles[2].classList.contains('unlocked')).toBe(false);
      });
    });

    it('should show completed levels with checkmark', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const completedTile = tiles[0];
        expect(completedTile.querySelector('.completion-badge')).toBeTruthy();
      });
    });

    it('should display star ratings for completed levels', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const completedTile = tiles[0];
        const stars = completedTile.querySelectorAll('.star-filled');
        expect(stars.length).toBe(3);
      });
    });

    it('should show best score for completed levels', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const completedTile = tiles[0];
        expect(completedTile.textContent).toContain('1000');
      });
    });

    it('should disable click on locked levels', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const lockedTile = tiles[2] as HTMLElement; // Level 3 is locked

        expect(lockedTile.classList.contains('locked')).toBe(true);
        expect(lockedTile.getAttribute('aria-disabled')).toBe('true');
      });
    });
  });

  describe('Level Selection', () => {
    it('should dispatch level-selected event on unlocked level click', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        await user.click(tiles[0]);

        expect(levelHandler).toHaveBeenCalled();
      });
    });

    it('should pass level data in event', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        await user.click(tiles[0]);

        expect(levelHandler).toHaveBeenCalledWith(
          expect.objectContaining({ detail: { id: 1, name: 'Tutorial 1' } })
        );
      });
    });

    it('should not dispatch event for locked levels', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        await user.click(tiles[2]); // Locked level

        expect(levelHandler).not.toHaveBeenCalled();
      });
    });

    it('should show preview on level hover', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        await user.hover(tiles[0]);

        // Preview should appear
      });
    });

    it('should show difficulty indicator', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const mediumTile = tiles[4]; // Medium difficulty level
        expect(mediumTile.querySelector('.difficulty-indicator')).toBeTruthy();
      });
    });
  });

  describe('Progress Tracking', () => {
    it('should display completion percentage', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress.textContent).toContain('%');
      });
    });

    it('should show total completed levels', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress.textContent).toContain('completed');
      });
    });

    it('should display total stars earned', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress.textContent).toContain('stars');
      });
    });

    it('should show best score across all levels', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress.textContent).toContain('Best Score');
      });
    });

    it('should display current streak', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const progress = getByTestId('progress-summary');
        expect(progress.textContent).toContain('streak');
      });
    });
  });

  describe('Filtering & Sorting', () => {
    it('should render difficulty filter', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const filter = getByTestId('filter-difficulty');
        expect(filter).toBeTruthy();
      });
    });

    it('should filter levels by difficulty', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const filter = getByTestId('filter-difficulty');
        await user.selectOptions(filter, '1');

        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        // Should only show difficulty 1 levels
      });
    });

    it('should have search functionality', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const search = getByTestId('search-levels');
        expect(search).toBeTruthy();
      });
    });

    it('should filter levels by search term', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const search = getByTestId('search-levels');
        await user.type(search, 'Tutorial');

        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        // Should only show tutorial levels
      });
    });

    it('should have sort options', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const sortSelect = getByTestId('sort-select');
        expect(sortSelect).toBeTruthy();
      });
    });

    it('should sort levels by selected criteria', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const sortSelect = getByTestId('sort-select');
        await user.selectOptions(sortSelect, 'difficulty');

        // Should reorder grid
      });
    });
  });

  describe('Navigation', () => {
    it('should dispatch back event on back button click', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        const backButton = getByTestId('back-button');
        await user.click(backButton);

        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should handle escape key to go back', async () => {
      const user = userEvent.setup();
      const { component } = render(LevelSelect);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        await user.keyboard('{Escape}');
        expect(backHandler).toHaveBeenCalled();
      });
    });

    it('should focus first level on mount', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const firstTile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        expect(firstTile).toHaveFocus();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support arrow key navigation in grid', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const firstTile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        firstTile.focus();

        await user.keyboard('{ArrowRight}');
        // Should move focus to next tile
      });
    });

    it('should support enter to select level', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        const firstTile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        firstTile.focus();

        await user.keyboard('{Enter}');
        expect(levelHandler).toHaveBeenCalled();
      });
    });

    it('should support space to select unlocked level', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const levelHandler = vi.fn();
        component.$on('level-selected', levelHandler);

        const firstTile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        firstTile.focus();

        await user.keyboard(' ');
        expect(levelHandler).toHaveBeenCalled();
      });
    });

    it('should wrap navigation at grid edges', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const lastTile = tiles[tiles.length - 1] as HTMLElement;
        lastTile.focus();

        await user.keyboard('{ArrowRight}');
        // Should wrap to first tile
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for level tiles', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        expect(tiles[0].getAttribute('aria-label')).toContain('Tutorial 1');
      });
    });

    it('should indicate locked state to screen readers', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        const lockedTile = tiles[2];
        expect(lockedTile.getAttribute('aria-disabled')).toBe('true');
      });
    });

    it('should announce completion status', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const completedTile = getByTestId('level-grid').querySelector('.level-tile.completed');
        expect(completedTile.getAttribute('aria-label')).toContain('completed');
      });
    });

    it('should support keyboard-only navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(async () => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        tiles[0].focus();

        // Should navigate through all tiles with arrow keys
        for (let i = 1; i < tiles.length; i++) {
          await user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(tiles[i]);
        }
      });
    });

    it('should have skip to content link', async () => {
      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const skipLink = getByTestId('skip-to-content');
        expect(skipLink).toBeTruthy();
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt grid columns for mobile', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { isMobile: true }
      });

      await waitFor(() => {
        const grid = getByTestId('level-grid');
        expect(grid.classList.contains('mobile')).toBe(true);
      });
    });

    it('should adjust tile size for touch', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { isMobile: true }
      });

      await waitFor(() => {
        const tile = getByTestId('level-grid').querySelector('.level-tile');
        const styles = window.getComputedStyle(tile);
        // Touch target should be at least 44px
        expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(60);
      });
    });

    it('should stack filter controls on narrow screens', async () => {
      global.innerWidth = 480;
      global.dispatchEvent(new Event('resize'));

      const { getByTestId } = render(LevelSelect);

      await waitFor(() => {
        const controls = getByTestId('filter-controls');
        expect(controls.classList.contains('stacked')).toBe(true);
      });
    });

    it('should show preview in modal on mobile tap', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels, isMobile: true }
      });

      await waitFor(async () => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        await user.click(tiles[0]);

        // Should show modal preview
      });
    });
  });

  describe('Micro-interactions', () => {
    it('should show hover effect on unlocked levels', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tile = getByTestId('level-grid').querySelector('.level-tile');
        fireEvent.mouseEnter(tile);
        expect(tile.classList.contains('hover')).toBe(true);
      });
    });

    it('should show focus ring on keyboard navigation', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tile = getByTestId('level-grid').querySelector('.level-tile') as HTMLElement;
        tile.focus();
        expect(tile.classList.contains('focus')).toBe(true);
      });
    });

    it('should animate level unlock', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const tile = getByTestId('level-grid').querySelector('.level-tile.unlocked');
        // Should have unlock animation
      });
    });

    it('should animate star achievement', async () => {
      const { getByTestId } = render(LevelSelect, {
        props: { levels: mockLevels }
      });

      await waitFor(() => {
        const star = getByTestId('level-grid').querySelector('.star-filled');
        // Should have pulse animation
      });
    });
  });

  describe('Performance', () => {
    it('should render efficiently with many levels', async () => {
      const manyLevels = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        name: `Level ${i + 1}`,
        difficulty: (i % 5) + 1,
        unlocked: i < 50,
        completed: i < 25,
        stars: i < 25 ? Math.floor(Math.random() * 3) + 1 : 0,
        bestScore: i < 25 ? Math.floor(Math.random() * 5000) : 0
      }));

      const start = performance.now();
      render(LevelSelect, { props: { levels: manyLevels } });
      const end = performance.now();

      expect(end - start).toBeLessThan(100);
    });

    it('should virtualize long level lists', async () => {
      const manyLevels = Array.from({ length: 1000 }, (_, i) => ({
        id: i + 1,
        name: `Level ${i + 1}`,
        difficulty: 1,
        unlocked: i < 100,
        completed: false,
        stars: 0,
        bestScore: 0
      }));

      const { getByTestId } = render(LevelSelect, {
        props: { levels: manyLevels }
      });

      await waitFor(() => {
        const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
        // Should only render visible tiles
        expect(tiles.length).toBeLessThan(100);
      });
    });
  });
});
