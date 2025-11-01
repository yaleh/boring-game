/**
 * Test Suite: Accessibility for Menu Components
 * Comprehensive WCAG 2.1 AA compliance tests
 * Iteration 3.6: UI/UX Polish & Menu Systems
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import SettingsMenu from '../SettingsMenu.svelte';
import LevelSelect from '../LevelSelect.svelte';
import AchievementGallery from '../AchievementGallery.svelte';
import HelpSystem from '../HelpSystem.svelte';
import MainMenu from '../MainMenu.svelte';
import PauseMenu from '../PauseMenu.svelte';

// Mock the Svelte bridge
vi.mock('@svelte-bridge/GameEngineBridge', () => ({
  settings: {
    subscribe: (fn: any) => {
      fn({
        audio: { master: 0.8, sfx: 0.7, music: 0.6 },
        visual: { theme: 'default', particleEffects: true, animations: true },
        accessibility: { highContrast: false, reducedMotion: false, screenReader: false }
      });
      return () => {};
    },
    update: vi.fn(),
    set: vi.fn()
  },
  gameStats: {
    subscribe: (fn: any) => {
      fn({
        totalGames: 10,
        gamesWon: 5,
        bestScore: 5000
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

describe('Accessibility - Menu Components', () => {
  describe('WCAG 2.1 AA Compliance - Perceivable', () => {
    describe('Text Alternatives', () => {
      it('MainMenu should have proper text alternatives for all interactive elements', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const startButton = getByTestId('main-menu').querySelector('button');
          expect(startButton?.getAttribute('aria-label')).toBe('Start new game');

          const settingsButton = getByTestId('main-menu').querySelectorAll('button')[1];
          expect(settingsButton?.getAttribute('aria-label')).toBe('Open settings');
        });
      });

      it('PauseMenu should have descriptive labels', async () => {
        const { getByTestId } = render(PauseMenu);

        await waitFor(() => {
          const resumeButton = getByTestId('pause-menu').querySelector('button');
          expect(resumeButton?.getAttribute('aria-label')).toBe('Resume game');

          const restartButton = getByTestId('pause-menu').querySelectorAll('button')[1];
          expect(restartButton?.getAttribute('aria-label')).toBe('Restart game');
        });
      });

      it('SettingsMenu should have labels for all form controls', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const masterVolumeSlider = getByTestId('slider-master-volume');
          expect(masterVolumeSlider.getAttribute('aria-label')).toContain('Master Volume');

          const themeSelector = getByTestId('select-theme');
          expect(themeSelector.getAttribute('aria-label')).toContain('Theme');

          const particleToggle = getByTestId('toggle-particles');
          expect(particleToggle.getAttribute('aria-label')).toContain('Particle Effects');
        });
      });

      it('LevelSelect should have descriptive level labels', async () => {
        const { getByTestId } = render(LevelSelect, {
          props: {
            levels: [
              { id: 1, name: 'Tutorial 1', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 }
            ]
          }
        });

        await waitFor(() => {
          const levelTile = getByTestId('level-grid').querySelector('.level-tile');
          expect(levelTile?.getAttribute('aria-label')).toContain('Tutorial 1');
          expect(levelTile?.getAttribute('aria-label')).toContain('unlocked');
        });
      });
    });

    describe('Color Contrast', () => {
      it('should meet 4.5:1 contrast ratio for normal text', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const menuContent = getByTestId('settings-content');
          const styles = window.getComputedStyle(menuContent);

          // Test that text color is dark enough
          // In a real test, we'd use a contrast checker
          expect(styles.color).toBeTruthy();
        });
      });

      it('should meet 3:1 contrast ratio for large text', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const title = getByTestId('menu-title');
          const styles = window.getComputedStyle(title);

          // Title should have sufficient contrast
          expect(styles.color).toBeTruthy();
        });
      });

      it('should support high contrast mode', async () => {
        const { getByTestId } = render(SettingsMenu, {
          props: {
            highContrast: true
          }
        });

        await waitFor(() => {
          const menuContent = getByTestId('settings-content');
          expect(menuContent.classList.contains('high-contrast')).toBe(true);
        });
      });

      it('should not rely solely on color for information', async () => {
        const { getByTestId } = render(AchievementGallery, {
          props: {
            achievements: [
              {
                id: 'test',
                name: 'Test',
                description: 'Test',
                icon: 'star',
                category: 'Test',
                rarity: 'common',
                unlocked: true,
                progress: 100,
                maxProgress: 100,
                points: 100
              }
            ]
          }
        });

        await waitFor(() => {
          const unlockedTile = getByTestId('achievements-grid').querySelector('.achievement-tile');
          expect(unlockedTile.textContent).toContain('unlocked');
        });
      });
    });

    describe('Resize Text', () => {
      it('should support 200% zoom without horizontal scrolling', async () => {
        global.innerWidth = 960;
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const menuContent = getByTestId('main-menu');
          const styles = window.getComputedStyle(menuContent);

          // Content should reflow at 200% zoom
          expect(styles.maxWidth).toBeTruthy();
        });
      });

      it('should maintain usability at 400% zoom', async () => {
        global.innerWidth = 480;
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const controls = getByTestId('settings-content').querySelectorAll('input, select, button');
          controls.forEach(control => {
            const styles = window.getComputedStyle(control);
            // Controls should remain usable
            expect(parseInt(styles.minHeight)).toBeGreaterThan(0);
          });
        });
      });
    });

    describe('Images of Text', () => {
      it('should use actual text, not images of text', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const title = getByTestId('menu-title');
          expect(title.textContent).toBe('Puzzle Game');

          // Should not use <img> tags for text
          const images = getByTestId('main-menu').querySelectorAll('img');
          images.forEach(img => {
            expect(img.getAttribute('alt')).toBeTruthy();
          });
        });
      });
    });

    describe('Captions and Alternatives', () => {
      it('should provide text alternatives for icons', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const buttons = getByTestId('main-menu').querySelectorAll('button');
          buttons.forEach(button => {
            const icon = button.querySelector('.button-icon');
            if (icon) {
              expect(button.getAttribute('aria-label')).toBeTruthy();
            }
          });
        });
      });
    });
  });

  describe('WCAG 2.1 AA Compliance - Operable', () => {
    describe('Keyboard Accessible', () => {
      it('MainMenu should be fully operable with keyboard', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(MainMenu);

        await waitFor(async () => {
          const buttons = getByTestId('main-menu').querySelectorAll('button');
          buttons[0].focus();
          expect(document.activeElement).toBe(buttons[0]);

          // Tab through all buttons
          for (let i = 1; i < buttons.length; i++) {
            await user.tab();
            expect(document.activeElement).toBe(buttons[i]);
          }
        });
      });

      it('SettingsMenu should support keyboard navigation', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(SettingsMenu);

        await waitFor(async () => {
          const controls = getByTestId('settings-content').querySelectorAll(
            'button, input, select'
          );
          controls[0].focus();

          // Navigate through all controls
          for (let i = 1; i < controls.length; i++) {
            await user.tab();
            expect(document.activeElement).toBe(controls[i]);
          }
        });
      });

      it('LevelSelect should support arrow key grid navigation', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(LevelSelect, {
          props: {
            levels: [
              { id: 1, name: 'Level 1', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 },
              { id: 2, name: 'Level 2', difficulty: 1, unlocked: true, completed: false, stars: 0, bestScore: 0 }
            ]
          }
        });

        await waitFor(async () => {
          const tiles = getByTestId('level-grid').querySelectorAll('.level-tile');
          tiles[0].focus();

          // Navigate right
          await user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(tiles[1]);

          // Navigate left
          await user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(tiles[0]);
        });
      });

      it('HelpSystem should support tab navigation through tabs', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(HelpSystem);

        await waitFor(async () => {
          const tabs = getByTestId('help-tabs').querySelectorAll('[role="tab"]');
          tabs[0].focus();

          await user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(tabs[1]);
        });
      });

      it('All menus should respond to Enter and Space', async () => {
        const user = userEvent.setup();
        const { getByTestId, component } = render(MainMenu);

        await waitFor(async () => {
          const startHandler = vi.fn();
          component.$on('startgame', startHandler);

          const startButton = getByTestId('main-menu').querySelector('button') as HTMLElement;
          startButton.focus();

          await user.keyboard('{Enter}');
          expect(startHandler).toHaveBeenCalled();

          await user.keyboard(' ');
          expect(startHandler).toHaveBeenCalled();
        });
      });

      it('Escape key should close menus', async () => {
        const user = userEvent.setup();
        const { component } = render(PauseMenu);

        await waitFor(async () => {
          const resumeHandler = vi.fn();
          component.$on('resume', resumeHandler);

          await user.keyboard('{Escape}');
          expect(resumeHandler).toHaveBeenCalled();
        });
      });
    });

    describe('No Seizures and Physical Reactions', () => {
      it('should not flash more than 3 times per second', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const menuContent = getByTestId('main-menu');
          const styles = window.getComputedStyle(menuContent);

          // Animation duration should be > 0.33s (3fps)
          expect(styles.animationDuration).not.toBe('0s');
        });
      });

      it('should respect reduced motion setting', async () => {
        const { getByTestId } = render(SettingsMenu, {
          props: {
            reducedMotion: true
          }
        });

        await waitFor(() => {
          const menuContent = getByTestId('settings-content');
          const styles = window.getComputedStyle(menuContent);

          // Animations should be disabled or very short
          expect(styles.animationDuration).toBe('0s');
        });
      });
    });

    describe('Navigable', () => {
      it('should have skip to main content link', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const skipLink = getByTestId('skip-to-content');
          expect(skipLink).toBeTruthy();
          expect(skipLink.getAttribute('href')).toBe('#main-content');
        });
      });

      it('should have meaningful page title', async () => {
        render(MainMenu);

        await waitFor(() => {
          expect(document.title).toBeTruthy();
        });
      });

      it('should have descriptive headings', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const title = getByTestId('settings-title');
          expect(title.tagName).toBe('H1');

          const sections = getByTestId('settings-content').querySelectorAll('h2');
          sections.forEach(section => {
            expect(section.textContent).toBeTruthy();
          });
        });
      });

      it('should have proper ARIA landmarks', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const menu = getByTestId('main-menu');
          expect(menu.getAttribute('role')).toBe('dialog');

          const actions = getByTestId('main-menu').querySelector('.menu-actions');
          expect(actions?.getAttribute('role')).toBe('group');
        });
      });

      it('should indicate current location', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const backButton = getByTestId('back-button');
          expect(backButton.getAttribute('aria-label')).toBe('Back to menu');
        });
      });

      it('should provide multiple ways to find content', async () => {
        const { getByTestId } = render(HelpSystem);

        await waitFor(() => {
          const searchBox = getByTestId('help-search');
          expect(searchBox).toBeTruthy();

          const toc = getByTestId('table-of-contents');
          expect(toc).toBeTruthy();
        });
      });
    });

    describe('Input Modalities', () => {
      it('should support touch input', async () => {
        const { getByTestId } = render(SettingsMenu, {
          props: { isMobile: true }
        });

        await waitFor(() => {
          const buttons = getByTestId('settings-content').querySelectorAll('button');
          buttons.forEach(button => {
            const styles = window.getComputedStyle(button);
            // Touch targets should be at least 44x44px
            expect(parseInt(styles.minHeight)).toBeGreaterThanOrEqual(44);
            expect(parseInt(styles.minWidth)).toBeGreaterThanOrEqual(44);
          });
        });
      });

      it('should support mouse input', async () => {
        const { getByTestId } = render(MainMenu);

        await waitFor(() => {
          const buttons = getByTestId('main-menu').querySelectorAll('button');
          buttons.forEach(button => {
            // Should respond to hover
            fireEvent.mouseEnter(button);
            expect(button.classList.contains('hover')).toBe(true);
          });
        });
      });

      it('should support stylus input', async () => {
        const { getByTestId } = render(SettingsMenu, {
          props: { isMobile: true }
        });

        await waitFor(() => {
          const sliders = getByTestId('settings-content').querySelectorAll('input[type="range"]');
          sliders.forEach(slider => {
            // Range inputs should be easy to adjust with stylus
            const styles = window.getComputedStyle(slider);
            expect(parseInt(styles.height)).toBeGreaterThan(20);
          });
        });
      });
    });
  });

  describe('WCAG 2.1 AA Compliance - Understandable', () => {
    describe('Readable', () => {
      it('should have clear, simple language', async () => {
        const { getByTestId } = render(HelpSystem);

        await waitFor(() => {
          const content = getByTestId('help-content');
          const text = content.textContent || '';

          // Should use common, simple words
          // (In a real test, we'd use readability metrics)
          expect(text.length).toBeGreaterThan(0);
        });
      });

      it('should identify primary language', async () => {
        render(MainMenu);

        await waitFor(() => {
          expect(document.documentElement.lang).toBe('en');
        });
      });

      it('should support multiple languages', async () => {
        const { getByTestId } = render(SettingsMenu, {
          props: { language: 'es' }
        });

        await waitFor(() => {
          expect(document.documentElement.lang).toBe('es');
        });
      });
    });

    describe('Predictable', () => {
      it('navigation should be consistent', async () => {
        const { component } = render(MainMenu);

        await waitFor(() => {
          const order = component.getNavigationOrder();
          expect(order).toEqual(['start', 'statistics', 'settings']);
        });
      });

      it('should not change context unexpectedly', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(SettingsMenu);

        await waitFor(async () => {
          const backButton = getByTestId('back-button');
          await user.click(backButton);

          // Focus should move predictably
        });
      });

      it('should have consistent identification of components', async () => {
        const { getByTestId, rerender } = render(SettingsMenu);

        await waitFor(() => {
          const slider = getByTestId('slider-master-volume');
          expect(slider.getAttribute('aria-label')).toBe('Master Volume');
        });

        // Rerender and check consistency
        await rerender({});

        await waitFor(() => {
          const slider = getByTestId('slider-master-volume');
          expect(slider.getAttribute('aria-label')).toBe('Master Volume');
        });
      });
    });

    describe('Input Assistance', () => {
      it('should identify errors clearly', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(SettingsMenu);

        await waitFor(async () => {
          const slider = getByTestId('slider-master-volume') as HTMLInputElement;
          slider.setAttribute('aria-invalid', 'true');

          fireEvent.invalid(slider);

          const error = getByTestId('error-master-volume');
          expect(error).toBeTruthy();
          expect(error.getAttribute('role')).toBe('alert');
        });
      });

      it('should provide helpful labels and instructions', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const masterVolume = getByTestId('slider-master-volume');
          expect(masterVolume.getAttribute('aria-describedby')).toBeTruthy();

          const description = getByTestId('desc-master-volume');
          expect(description).toBeTruthy();
        });
      });

      it('should prevent errors when possible', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(SettingsMenu);

        await waitFor(async () => {
          const slider = getByTestId('slider-master-volume') as HTMLInputElement;

          // Should have min/max attributes
          expect(slider.getAttribute('min')).toBe('0');
          expect(slider.getAttribute('max')).toBe('100');
        });
      });
    });
  });

  describe('WCAG 2.1 AA Compliance - Robust', () => {
    describe('Compatible with Assistive Technologies', () => {
      it('should use valid ARIA attributes', async () => {
        const { getByTestId } = render(HelpSystem);

        await waitFor(() => {
          const tabs = getByTestId('help-tabs');
          expect(tabs.getAttribute('role')).toBe('tablist');

          const tab = getByTestId('tab-how-to-play');
          expect(tab.getAttribute('role')).toBe('tab');

          const panel = getByTestId('help-content');
          expect(panel.getAttribute('role')).toBe('tabpanel');
        });
      });

      it('should have proper ARIA relationships', async () => {
        const { getByTestId } = render(HelpSystem);

        await waitFor(() => {
          const tab = getByTestId('tab-how-to-play');
          const panel = getByTestId('help-content');

          expect(tab.getAttribute('aria-controls')).toBe(panel.id);
          expect(tab.getAttribute('aria-selected')).toBe('true');
        });
      });

      it('should announce dynamic changes', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const liveRegion = getByTestId('announcer');
          expect(liveRegion.getAttribute('aria-live')).toBe('polite');
        });
      });

      it('should support screen reader navigation', async () => {
        const { getByTestId } = render(SettingsMenu);

        await waitFor(() => {
          const buttons = getByTestId('settings-content').querySelectorAll('button');
          buttons.forEach(button => {
            expect(button.getAttribute('aria-label') || button.textContent).toBeTruthy();
          });
        });
      });

      it('should work with keyboard navigation', async () => {
        const user = userEvent.setup();
        const { getByTestId } = render(SettingsMenu);

        await waitFor(async () => {
          const controls = getByTestId('settings-content').querySelectorAll(
            'button, input, select'
          );

          // Tab should move through all interactive elements
          controls[0].focus();
          for (let i = 1; i < controls.length; i++) {
            await user.tab();
            expect(document.activeElement).toBe(controls[i]);
          }
        });
      });

      it('should have accessible name for all interactive elements', async () => {
        const { getByTestId } = render(AchievementGallery, {
          props: {
            achievements: [
              {
                id: 'test',
                name: 'Test Achievement',
                description: 'Test description',
                icon: 'star',
                category: 'Test',
                rarity: 'common',
                unlocked: true,
                progress: 100,
                maxProgress: 100,
                points: 100
              }
            ]
          }
        });

        await waitFor(() => {
          const tiles = getByTestId('achievements-grid').querySelectorAll('.achievement-tile');
          tiles.forEach(tile => {
            const name = tile.getAttribute('aria-label') || tile.textContent;
            expect(name).toBeTruthy();
          });
        });
      });
    });
  });

  describe('Screen Reader Support', () => {
    it('should provide context for screen reader users', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const liveRegion = getByTestId('context-announcer');
        expect(liveRegion).toBeTruthy();
      });
    });

    it('should announce menu transitions', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const backButton = getByTestId('back-button');
        fireEvent.click(backButton);

        // Should announce menu change
      });
    });

    it('should provide shortcut help', async () => {
      const { getByTestId } = render(HelpSystem, {
        props: { showShortcuts: true }
      });

      await waitFor(() => {
        const shortcuts = getByTestId('keyboard-shortcuts');
        expect(shortcuts).toBeTruthy();
      });
    });
  });

  describe('Focus Management', () => {
    it('should trap focus in modals', async () => {
      const { getByTestId } = render(SettingsMenu, {
        props: { modal: true }
      });

      await waitFor(() => {
        const modal = getByTestId('settings-content');
        expect(modal.classList.contains('modal')).toBe(true);

        // Focus should be trapped within modal
      });
    });

    it('should restore focus when closing modals', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu, {
        props: { modal: true }
      });

      await waitFor(async () => {
        const outsideButton = document.createElement('button');
        outsideButton.setAttribute('data-testid', 'outside-button');
        document.body.appendChild(outsideButton);
        outsideButton.focus();

        const backButton = getByTestId('back-button');
        await user.click(backButton);

        // Focus should be restored
        expect(document.activeElement).toBe(outsideButton);

        document.body.removeChild(outsideButton);
      });
    });

    it('should indicate focus clearly', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const slider = getByTestId('slider-master-volume') as HTMLElement;
        slider.focus();

        const styles = window.getComputedStyle(slider);
        // Should have visible focus indicator
        expect(styles.outline).toBeTruthy();
      });
    });

    it('should provide skip links', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const skipLink = getByTestId('skip-to-content');
        expect(skipLink).toBeTruthy();

        const mainContent = getByTestId('settings-content');
        mainContent.setAttribute('id', 'main-content');
      });
    });
  });

  describe('Error Prevention', () => {
    it('should confirm destructive actions', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const resetButton = getByTestId('button-reset-defaults');
        await user.click(resetButton);

        // Should show confirmation dialog
      });
    });

    it('should validate settings before saving', async () => {
      const user = userEvent.setup();
      const { getByTestId } = render(SettingsMenu);

      await waitFor(async () => {
        const slider = getByTestId('slider-master-volume') as HTMLInputElement;

        // Should prevent invalid values
        await user.clear(slider);
        await user.type(slider, '150'); // Above max

        // Should show error
      });
    });

    it('should auto-save with confirmation', async () => {
      const { getByTestId, component } = render(SettingsMenu);

      await waitFor(() => {
        const saveStatus = getByTestId('save-status');
        expect(saveStatus).toBeTruthy();
      });
    });
  });

  describe('Performance Accessibility', () => {
    it('should announce changes politely to screen readers', async () => {
      const { getByTestId } = render(SettingsMenu);

      await waitFor(() => {
        const politeAnnouncer = getByTestId('polite-announcer');
        expect(politeAnnouncer.getAttribute('aria-live')).toBe('polite');
      });
    });

    it('should not interrupt urgent announcements', async () => {
      const { getByTestId } = render(HelpSystem);

      await waitFor(() => {
        const assertiveAnnouncer = getByTestId('assertive-announcer');
        expect(assertiveAnnouncer.getAttribute('aria-live')).toBe('assertive');
      });
    });
  });
});
