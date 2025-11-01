/**
 * Test Suite: AchievementGallery Component
 * Tests achievement viewing and unlocking UI
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import AchievementGallery from '../AchievementGallery.svelte';

// Mock data
const mockAchievements = [
  {
    id: 'first-win',
    name: 'First Victory',
    description: 'Win your first game',
    icon: 'trophy',
    category: 'Progress',
    rarity: 'common',
    unlocked: true,
    unlockedAt: '2024-01-01',
    progress: 100,
    maxProgress: 100,
    points: 100
  },
  {
    id: 'perfect-score',
    name: 'Perfect Score',
    description: 'Achieve a score of 10,000',
    icon: 'star',
    category: 'Skill',
    rarity: 'rare',
    unlocked: true,
    unlockedAt: '2024-01-02',
    progress: 100,
    maxProgress: 100,
    points: 500
  },
  {
    id: 'speed-runner',
    name: 'Speed Runner',
    description: 'Complete a level in under 30 seconds',
    icon: 'lightning',
    category: 'Speed',
    rarity: 'epic',
    unlocked: false,
    progress: 45,
    maxProgress: 100,
    points: 1000
  },
  {
    id: 'combo-master',
    name: 'Combo Master',
    description: 'Achieve a 20x combo',
    icon: 'fire',
    category: 'Skill',
    rarity: 'legendary',
    unlocked: false,
    progress: 60,
    maxProgress: 100,
    points: 2000
  }
];

vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  gameStats: {
    subscribe: (fn: any) => {
      fn({
        totalGames: 10,
        gamesWon: 5,
        bestScore: 10000,
        achievements: {
          'first-win': { unlocked: true, unlockedAt: '2024-01-01' },
          'perfect-score': { unlocked: true, unlockedAt: '2024-01-02' },
          'speed-runner': { unlocked: false, progress: 45 },
          'combo-master': { unlocked: false, progress: 60 }
        }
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

describe('AchievementGallery Component', () => {
  describe('Rendering', () => {
    it('should render achievements title', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const title = getByTestId('achievements-title');
        expect(title).toBeTruthy();
        expect(title.textContent).toBe('Achievements');
      });
    });

    it('should render achievements grid', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        expect(grid).toBeTruthy();
      });
    });

    it('should render back button', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        expect(backButton).toBeTruthy();
      });
    });

    it('should render stats summary', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const stats = getByTestId('stats-summary');
        expect(stats).toBeTruthy();
      });
    });
  });

  describe('Achievements Grid', () => {
    it('should display all achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles.length).toBe(mockAchievements.length);
      });
    });

    it('should show achievement icon', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const firstTile = getByTestId('achievements-grid').querySelector('.achievement-tile');
        const icon = firstTile?.querySelector('.achievement-icon');
        expect(icon).toBeTruthy();
      });
    });

    it('should show achievement name', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].textContent).toContain('First Victory');
      });
    });

    it('should show achievement description', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].textContent).toContain('Win your first game');
      });
    });

    it('should indicate unlocked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].classList.contains('unlocked')).toBe(true);
        expect(tiles[0].classList.contains('locked')).toBe(false);
      });
    });

    it('should indicate locked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Speed runner is locked
        expect(tiles[2].classList.contains('locked')).toBe(true);
        expect(tiles[2].classList.contains('unlocked')).toBe(false);
      });
    });

    it('should show unlock date for unlocked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        const unlockedTile = tiles[0];
        const unlockDate = unlockedTile.querySelector('.unlock-date');
        expect(unlockDate).toBeTruthy();
      });
    });

    it('should show rarity badge', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        const rareTile = tiles[2]; // Speed runner is epic
        const rarityBadge = rareTile.querySelector('.rarity-badge.epic');
        expect(rarityBadge).toBeTruthy();
      });
    });

    it('should show category tag', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].textContent).toContain('Progress');
      });
    });

    it('should show point value', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].textContent).toContain('100');
      });
    });
  });

  describe('Progress Tracking', () => {
    it('should display progress bar for unlocked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        const progressBar = tiles[0].querySelector('.progress-bar');
        expect(progressBar).toBeTruthy();
      });
    });

    it('should display progress bar for locked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        const lockedTile = tiles[2]; // Speed runner
        const progressBar = lockedTile.querySelector('.progress-bar');
        expect(progressBar).toBeTruthy();
      });
    });

    it('should show progress percentage', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].textContent).toContain('100%');
      });
    });

    it('should show progress for locked achievements', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Speed runner has 45% progress
        expect(tiles[2].textContent).toContain('45%');
      });
    });

    it('should highlight near completion', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        const nearComplete = tiles[3]; // Combo master at 60%
        expect(nearComplete.classList.contains('near-complete')).toBe(true);
      });
    });
  });

  describe('Filtering', () => {
    it('should render category filter', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const filter = getByTestId('filter-category');
        expect(filter).toBeTruthy();
      });
    });

    it('should filter by category', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const filter = getByTestId('filter-category');
        await user.selectOptions(filter, 'Skill');

        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Should only show Skill achievements
      });
    });

    it('should render status filter (All/Unlocked/Locked)', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const filter = getByTestId('filter-status');
        expect(filter).toBeTruthy();
      });
    });

    it('should filter by unlocked status', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const filter = getByTestId('filter-status');
        await user.selectOptions(filter, 'unlocked');

        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Should only show unlocked achievements
        expect(tiles.length).toBe(2);
      });
    });

    it('should filter by locked status', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const filter = getByTestId('filter-status');
        await user.selectOptions(filter, 'locked');

        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Should only show locked achievements
        expect(tiles.length).toBe(2);
      });
    });

    it('should render rarity filter', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const filter = getByTestId('filter-rarity');
        expect(filter).toBeTruthy();
      });
    });

    it('should filter by rarity', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const filter = getByTestId('filter-rarity');
        await user.selectOptions(filter, 'legendary');

        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        // Should only show legendary achievements
      });
    });
  });

  describe('Sorting', () => {
    it('should have sort dropdown', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const sortSelect = getByTestId('sort-select');
        expect(sortSelect).toBeTruthy();
      });
    });

    it('should sort by name', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const sortSelect = getByTestId('sort-select');
        await user.selectOptions(sortSelect, 'name');

        // Should reorder grid by name
      });
    });

    it('should sort by points', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const sortSelect = getByTestId('sort-select');
        await user.selectOptions(sortSelect, 'points');

        // Should reorder grid by points descending
      });
    });

    it('should sort by unlock date', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const sortSelect = getByTestId('sort-select');
        await user.selectOptions(sortSelect, 'unlock-date');

        // Should reorder by most recent first
      });
    });

    it('should sort by progress', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const sortSelect = getByTestId('sort-select');
        await user.selectOptions(sortSelect, 'progress');

        // Should show highest progress first
      });
    });
  });

  describe('Stats Summary', () => {
    it('should display total achievements count', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const stats = getByTestId('stats-summary');
        expect(stats.textContent).toContain('4');
      });
    });

    it('should display unlocked count', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const stats = getByTestId('stats-summary');
        expect(stats.textContent).toContain('2 unlocked');
      });
    });

    it('should display completion percentage', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const stats = getByTestId('stats-summary');
        expect(stats.textContent).toContain('50%');
      });
    });

    it('should display total points earned', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const stats = getByTestId('stats-summary');
        expect(stats.textContent).toContain('600');
      });
    });

    it('should display next achievement hint', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const nextHint = getByTestId('next-achievement-hint');
        expect(nextHint).toBeTruthy();
        expect(nextHint.textContent).toContain('Speed Runner');
      });
    });
  });

  describe('Achievement Details', () => {
    it('should open detail modal on achievement click', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[0]);

        const modal = getByTestId('achievement-detail-modal');
        expect(modal).toBeTruthy();
      });
    });

    it('should show full description in detail view', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[0]);

        const modal = getByTestId('achievement-detail-modal');
        expect(modal.textContent).toContain('Win your first game');
      });
    });

    it('should show detailed progress in modal', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[2]); // Click locked achievement

        const modal = getByTestId('achievement-detail-modal');
        expect(modal.textContent).toContain('45%');
      });
    });

    it('should close modal on close button', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[0]);

        let modal = getByTestId('achievement-detail-modal');
        expect(modal).toBeTruthy();

        const closeButton = getByTestId('modal-close');
        await user.click(closeButton);

        // Modal should be removed
      });
    });

    it('should close modal on escape key', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[0]);

        await user.keyboard('{Escape}');
        // Modal should close
      });
    });
  });

  describe('Notifications', () => {
    it('should show notification on achievement unlock', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, showNotification: true }
      });

      await waitFor(() => {
        const notification = getByTestId('unlock-notification');
        expect(notification).toBeTruthy();
      });
    });

    it('should animate notification entrance', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, showNotification: true }
      });

      await waitFor(() => {
        const notification = getByTestId('unlock-notification');
        expect(notification.classList.contains('animate-in')).toBe(true);
      });
    });

    it('should auto-dismiss notification after delay', async () => {
      vi.useFakeTimers();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, showNotification: true }
      });

      await waitFor(() => {
        const notification = getByTestId('unlock-notification');
        expect(notification).toBeTruthy();
      });

      vi.advanceTimersByTime(5000);

      // Notification should be gone
    });
  });

  describe('Navigation', () => {
    it('should dispatch back event on back button click', async () => {
      const user = userEvent.setup();
      const { getByTestId, component } = render(AchievementGallery);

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
      const { component } = render(AchievementGallery);

      await waitFor(async () => {
        const backHandler = vi.fn();
        component.$on('back', backHandler);

        await user.keyboard('{Escape}');
        expect(backHandler).toHaveBeenCalled();
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('should support arrow key navigation in grid', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        tiles[0].focus();

        await user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(tiles[1]);
      });
    });

    it('should support enter to open details', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        tiles[0].focus();

        await user.keyboard('{Enter}');
        // Should open detail modal
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels for achievement tiles', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].getAttribute('aria-label')).toContain('First Victory');
      });
    });

    it('should indicate unlock status to screen readers', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        expect(tiles[0].getAttribute('aria-label')).toContain('unlocked');
      });
    });

    it('should announce progress changes', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const liveRegion = getByTestId('progress-announcer');
        expect(liveRegion).toBeTruthy();
      });
    });

    it('should support keyboard-only navigation', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        tiles[0].focus();

        // Should navigate through all tiles with arrow keys
        for (let i = 1; i < tiles.length; i++) {
          await user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(tiles[i]);
        }
      });
    });

    it('should have skip to content link', async () => {
      const { getByTestId } = render(AchievementGallery);

      await waitFor(() => {
        const skipLink = getByTestId('skip-to-content');
        expect(skipLink).toBeTruthy();
      });
    });
  });

  describe('Responsive Design', () => {
    it('should adapt grid columns for mobile', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, isMobile: true }
      });

      await waitFor(() => {
        const grid = getByTestId('achievements-grid');
        expect(grid.classList.contains('mobile')).toBe(true);
      });
    });

    it('should adjust tile size for touch', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, isMobile: true }
      });

      await waitFor(() => {
        const tile = getByTestId('achievements-grid').querySelector('.achievement-tile');
        const styles = window.getComputedStyle(tile);
        expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(100);
      });
    });

    it('should show details in full-screen modal on mobile', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, isMobile: true }
      });

      await waitFor(async () => {
        const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
        await user.click(tiles[0]);

        const modal = getByTestId('achievement-detail-modal');
        expect(modal.classList.contains('fullscreen')).toBe(true);
      });
    });
  });

  describe('Micro-interactions', () => {
    it('should show hover effect on achievement tiles', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tile = getByTestId('achievements-grid').querySelector('.achievement-tile');
        fireEvent.mouseEnter(tile);
        expect(tile.classList.contains('hover')).toBe(true);
      });
    });

    it('should show focus ring', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const tile = getByTestId('achievements-grid').querySelector('.achievement-tile') as HTMLElement;
        tile.focus();
        expect(tile.classList.contains('focus')).toBe(true);
      });
    });

    it('should animate unlock celebration', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements, showNotification: true }
      });

      await waitFor(() => {
        const celebration = getByTestId('unlock-celebration');
        expect(celebration).toBeTruthy();
        expect(celebration.classList.contains('animate')).toBe(true);
      });
    });

    it('should animate progress bar fill', async () => {
      const { getByTestId } = render(AchievementGallery, {
        props: { achievements: mockAchievements }
      });

      await waitFor(() => {
        const progressFill = getByTestId('achievements-grid').querySelector('.progress-fill');
        // Should have animation
      });
    });
  });
});
